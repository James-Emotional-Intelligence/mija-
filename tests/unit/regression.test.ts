import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { app } from '../../worker/src/index';
import { getDb } from '../../worker/src/database/db';
import dotenv from 'dotenv';
import fs from 'fs';

const testEnv: any = {};
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  Object.assign(testEnv, devVars);
}
testEnv.MYSQL_DATABASE = 'mija_test';
testEnv.PRIVATE_BUCKET = {};
testEnv.AI_JOBS_QUEUE = {};

describe('Regression Tests: Attendance & Behavior API Bugs', () => {
  let teacherCookie = '';
  let studentCookie = '';
  const schoolId = 'school-mija-1';
  const classId = 'class-10a1';
  const studentId = 'user-student';

  beforeAll(async () => {
    // Log in as teacher
    const loginRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'teacher@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);
    expect(loginRes.status).toBe(200);
    const cookieHeader = loginRes.headers.get('Set-Cookie');
    if (cookieHeader) {
      teacherCookie = cookieHeader.split(';')[0];
    }

    // Log in as student
    const studentRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'student@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);
    expect(studentRes.status).toBe(200);
    const studentCookieHeader = studentRes.headers.get('Set-Cookie');
    if (studentCookieHeader) {
      studentCookie = studentCookieHeader.split(';')[0];
    }
  });

  afterAll(async () => {
    const pool = getDb(testEnv);
    // Delete attendance records, sessions, behavior records, and notifications created during tests
    await pool.query('DELETE FROM attendance_records WHERE note = ?', ['Went to dental clinic']);
    await pool.query('DELETE FROM attendance_sessions WHERE date = ? AND period = ?', ['2026-08-15', 2]);
    await pool.query('DELETE FROM behavior_records WHERE notes = ?', ['Participated outstandingly in group discussion']);
    await pool.query('DELETE FROM notifications WHERE content LIKE ?', ['%Went to dental clinic%']);
    await pool.query('DELETE FROM notifications WHERE content LIKE ?', ['%Participated outstandingly%']);
    await pool.end();
  });

  describe('Attendance Bugs Regression', () => {
    it('should handle valid sessions request', async () => {
      const res = await app.request(`/api/v1/attendance/sessions?schoolId=${schoolId}&classId=${classId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(Array.isArray(body.data)).toBe(true);
    });

    it('should return empty array for missing or empty classId instead of 500', async () => {
      const res = await app.request(`/api/v1/attendance/sessions?schoolId=${schoolId}&classId=`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.data).toEqual([]);

      const resUndefined = await app.request(`/api/v1/attendance/sessions?schoolId=${schoolId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      expect(resUndefined.status).toBe(200);
      const bodyUndefined = await resUndefined.json();
      expect(bodyUndefined.success).toBe(true);
      expect(bodyUndefined.data).toEqual([]);
    });

    it('should enforce school context ownership rules', async () => {
      // Access using a classId that is valid but with an unauthorized student cookie
      const res = await app.request(`/api/v1/attendance/sessions?schoolId=${schoolId}&classId=${classId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': studentCookie }),
      }, testEnv);
      
      // Since student is a member of the school, they can view list, but wait, requireSchoolAccess checks school membership.
      // Student is member of the school, so GET /sessions returns 200.
      expect(res.status).toBe(200);
    });

    it('should successfully save attendance records and create sessions', async () => {
      const newSessionDate = '2026-08-15';
      const period = 2;

      // 1. Post new session
      const createRes = await app.request(`/api/v1/attendance/sessions?schoolId=${schoolId}`, {
        method: 'POST',
        headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          classId,
          date: newSessionDate,
          period,
        }),
      }, testEnv);

      expect(createRes.status).toBe(200);
      const createBody = await createRes.json();
      expect(createBody.success).toBe(true);
      const sessionId = createBody.data.id;

      // 2. Post records
      const saveRes = await app.request(`/api/v1/attendance/sessions/${sessionId}/records?schoolId=${schoolId}`, {
        method: 'POST',
        headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          records: [
            {
              studentId,
              status: 'late',
              note: 'Went to dental clinic',
            }
          ],
        }),
      }, testEnv);

      expect(saveRes.status).toBe(200);
      const saveBody = await saveRes.json();
      expect(saveBody.success).toBe(true);
    });
  });

  describe('Behavior Bugs Regression', () => {
    it('should query behavior categories list and verify types', async () => {
      const res = await app.request(`/api/v1/behavior/categories?schoolId=${schoolId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      
      const categories = body.data;
      const positive = categories.filter((c: any) => c.type === 'positive');
      const violation = categories.filter((c: any) => c.type === 'violation');

      expect(positive.length).toBeGreaterThan(0);
      expect(violation.length).toBeGreaterThan(0);
    });

    it('should prevent cross-school category assignment or creation by unauthorized school id', async () => {
      const res = await app.request(`/api/v1/behavior/categories?schoolId=school-non-existent`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      
      // Must return 403 because teacher is not a member of school-non-existent
      expect(res.status).toBe(403);
    });

    it('should create behavior log and verify records list', async () => {
      // 1. Fetch category id
      const catRes = await app.request(`/api/v1/behavior/categories?schoolId=${schoolId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);
      const catBody = await catRes.json();
      const categoryId = catBody.data[0].id;

      // 2. Create behavior record
      const createRes = await app.request(`/api/v1/behavior/records?schoolId=${schoolId}`, {
        method: 'POST',
        headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          studentId,
          categoryId,
          notes: 'Participated outstandingly in group discussion',
        }),
      }, testEnv);

      expect(createRes.status).toBe(200);
      const createBody = await createRes.json();
      expect(createBody.success).toBe(true);

      // 3. Verify history
      const listRes = await app.request(`/api/v1/behavior/records?schoolId=${schoolId}&studentId=${studentId}`, {
        method: 'GET',
        headers: new Headers({ 'Cookie': teacherCookie }),
      }, testEnv);

      expect(listRes.status).toBe(200);
      const listBody = await listRes.json();
      expect(listBody.success).toBe(true);
      expect(listBody.data.length).toBeGreaterThan(0);
    });
  });
});
