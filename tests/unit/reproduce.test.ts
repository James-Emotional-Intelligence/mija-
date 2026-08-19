import { describe, it, expect } from 'vitest';
import { app } from '../../worker/src/index';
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

describe('Verify fixed bugs', () => {
  it('should verify attendance sessions endpoint does not throw 500 when classId is missing', async () => {
    // 1. Log in as teacher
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
    const teacherCookie = cookieHeader ? cookieHeader.split(';')[0] : '';

    // 2. Fetch sessions with missing/empty classId
    const res = await app.request('/api/v1/attendance/sessions?schoolId=school-mija-1&classId=', {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie }),
    }, testEnv);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data).toEqual([]);

    // 3. Fetch sessions with undefined classId
    const res2 = await app.request('/api/v1/attendance/sessions?schoolId=school-mija-1', {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie }),
    }, testEnv);

    expect(res2.status).toBe(200);
    const body2 = await res2.json();
    expect(body2.success).toBe(true);
    expect(body2.data).toEqual([]);
  });
});
