import { describe, it, expect, beforeAll } from 'vitest';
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

describe('Learning Core (Milestone 4) Integration Tests', () => {
  let teacherCookie = '';
  let studentCookie = '';
  const schoolId = 'school-mija-1';
  const classId = 'class-10a1';
  const subjectId = 'subj-math';
  const studentId = 'user-student';

  beforeAll(async () => {
    // 1. Log in as teacher
    const teacherRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'teacher@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);
    expect(teacherRes.status).toBe(200);
    const teacherCookieHeader = teacherRes.headers.get('Set-Cookie');
    if (teacherCookieHeader) {
      teacherCookie = teacherCookieHeader.split(';')[0];
    }

    // 2. Log in as student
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

  it('should manage question banks and questions', async () => {
    // 1. Create a question bank
    const bankRes = await app.request(`/api/v1/questions/banks?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        name: 'Ngân hàng Toán học 10 kì 1',
        subjectId,
      }),
    }, testEnv);

    expect(bankRes.status).toBe(200);
    const bankJson = await bankRes.json();
    expect(bankJson.success).toBe(true);
    const bankId = bankJson.data.id;

    // 2. Create a question in this bank
    const questionRes = await app.request(`/api/v1/questions?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        questionBankId: bankId,
        type: 'mcq_single',
        content: 'Một tam giác có bao nhiêu cạnh?',
        difficulty: 'easy',
        topic: 'Hình học phẳng',
        options: [
          { content: '3 cạnh', isCorrect: true, displayOrder: 0 },
          { content: '4 cạnh', isCorrect: false, displayOrder: 1 },
        ],
      }),
    }, testEnv);

    expect(questionRes.status).toBe(200);
    const qJson = await questionRes.json();
    expect(qJson.success).toBe(true);
    const questionId = qJson.data.id;

    // 3. Query questions and options
    const listRes = await app.request(`/api/v1/questions?schoolId=${schoolId}&questionBankId=${bankId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie }),
    }, testEnv);
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.data.length).toBeGreaterThan(0);
    expect(listJson.data[0].id).toBe(questionId);
    expect(listJson.data[0].options[0].content).toBe('3 cạnh');

    // 4. Delete bank
    const deleteBankRes = await app.request(`/api/v1/questions/banks/${bankId}?schoolId=${schoolId}`, {
      method: 'DELETE',
      headers: new Headers({ 'Cookie': teacherCookie }),
    }, testEnv);
    expect(deleteBankRes.status).toBe(200);
  });

  it('should run assignment workflows: create, submit, and grade', async () => {
    // 1. Teacher creates assignment
    const assignRes = await app.request(`/api/v1/assignments?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        classId,
        subjectId,
        title: 'Bài tập Đại số tuyến tính tuần 1',
        description: 'Giải các hệ phương trình tuyến tính sau đây...',
        dueDate: new Date(Date.now() + 86400000).toISOString(),
        status: 'published',
      }),
    }, testEnv);

    expect(assignRes.status).toBe(200);
    const assignJson = await assignRes.json();
    const assignmentId = assignJson.data.id;

    // 2. Student submits assignment
    const submitRes = await app.request(`/api/v1/assignments/${assignmentId}/submit?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': studentCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        submissionText: 'Lời giải: x=1, y=2, z=3.',
      }),
    }, testEnv);

    expect(submitRes.status).toBe(200);
    const submitJson = await submitRes.json();
    const submissionId = submitJson.data.id;

    // 3. Teacher grades the submission
    const gradeRes = await app.request(`/api/v1/assignments/submissions/${submissionId}/grade?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': teacherCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        score: 9.5,
        feedback: 'Bài làm rất tốt, cách trình bày mạch lạc rõ ràng!',
      }),
    }, testEnv);

    expect(gradeRes.status).toBe(200);
    const gradeJson = await gradeRes.json();
    expect(gradeJson.success).toBe(true);
    expect(gradeJson.data.score).toBe(9.5);
  });
});
