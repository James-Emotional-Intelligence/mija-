import { describe, it, expect, beforeAll, vi } from 'vitest';
import worker, { app } from '../../worker/src/index';
import { getDb, dbQuery } from '../../worker/src/database/db';
import dotenv from 'dotenv';
import fs from 'fs';

// Mock the Gemini module to avoid real API calls in tests
vi.mock('../../worker/src/ai/gemini', () => {
  return {
    callGemini: async (env: any, prompt: string, sysInstruction?: string, jsonMode?: boolean) => {
      if (prompt.includes('Hãy soạn bộ câu hỏi học tập')) {
        return JSON.stringify([
          {
            content: 'Câu hỏi thử nghiệm 1?',
            difficulty: 'medium',
            explanation: 'Giải thích 1',
            options: [
              { content: 'Lựa chọn A', isCorrect: true },
              { content: 'Lựa chọn B', isCorrect: false }
            ]
          }
        ]);
      }
      return JSON.stringify({ status: 'ok', mock: true });
    }
  };
});

const testEnv: any = {};
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  Object.assign(testEnv, devVars);
}
testEnv.MYSQL_DATABASE = 'mija_test';
testEnv.PRIVATE_BUCKET = {};
testEnv.AI_JOBS_QUEUE = {
  async send(msg: any) {
    console.log('AI_JOBS_QUEUE.send triggered with payload:', JSON.stringify(msg));
    // Run the consumer asynchronously to mimic real Cloudflare Queues
    setTimeout(async () => {
      console.log('Timeout fired. Executing app.queue now.');
      const batch = {
        messages: [
          {
            id: 'test-msg-id',
            body: msg,
            ack() {
              console.log('Message ack() called in test queue.');
            }
          }
        ]
      };
      try {
        await worker.queue(batch as any, testEnv, {} as any);
        console.log('worker.queue successfully completed in test queue mock.');
      } catch (err) {
        console.error('Test queue error:', err);
      }
    }, 10);
  }
};

describe('AI Foundation (Milestone 7) Integration Tests', () => {
  let teacherCookie = '';
  const schoolId = 'school-mija-1';

  beforeAll(async () => {
    // Login as teacher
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
  });

  it('should queue AI question generation, execute via consumer, and fetch result', async () => {
    const res = await app.request(`/api/v1/ai/generate-questions?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({
        'Cookie': teacherCookie,
        'Content-Type': 'application/json'
      }),
      body: JSON.stringify({
        subject: 'Toán học',
        topic: 'Đạo hàm',
        difficulty: 'medium',
        quantity: 2,
        type: 'mcq_single'
      })
    }, testEnv);

    expect(res.status).toBe(202);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.jobId).toBeDefined();
    expect(body.data.status).toBe('processing');

    const jobId = body.data.jobId;

    // Wait for the async queue execution to process
    await new Promise(resolve => setTimeout(resolve, 50));

    // Fetch job status
    const getRes = await app.request(`/api/v1/ai/jobs/${jobId}?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie })
    }, testEnv);

    expect(getRes.status).toBe(200);
    const getBody = await getRes.json();
    expect(getBody.success).toBe(true);
    expect(getBody.data.status).toBe('completed');
    expect(getBody.data.result).toBeDefined();
  });

  it('should reject fetching AI job details if user is not the owner', async () => {
    // Create a job manually in DB with owner = user-parent
    const jobId = crypto.randomUUID();
    const pool = getDb(testEnv);
    await dbQuery(
      pool,
      'INSERT INTO ai_jobs (id, school_id, user_id, type, status, payload) VALUES (?, ?, "user-parent", "question_generation", "processing", "{}")',
      [jobId, schoolId]
    );

    // Fetch as teacher (who is not the owner)
    const getRes = await app.request(`/api/v1/ai/jobs/${jobId}?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie })
    }, testEnv);

    expect(getRes.status).toBe(404); // Job not found / not owned
  });

  it('should allow user to cancel a processing/queued AI job', async () => {
    // Create a job manually in DB with owner = user-teacher and status = processing
    const jobId = crypto.randomUUID();
    const pool = getDb(testEnv);
    await dbQuery(
      pool,
      'INSERT INTO ai_jobs (id, school_id, user_id, type, status, payload) VALUES (?, ?, "user-teacher", "question_generation", "processing", "{}")',
      [jobId, schoolId]
    );

    // Cancel job
    const cancelRes = await app.request(`/api/v1/ai/jobs/${jobId}/cancel?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': teacherCookie })
    }, testEnv);

    expect(cancelRes.status).toBe(200);

    const getRes = await app.request(`/api/v1/ai/jobs/${jobId}?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': teacherCookie })
    }, testEnv);

    const getBody = await getRes.json();
    expect(getBody.data.status).toBe('failed');
    expect(getBody.data.error_message).toBe('Cancelled by user');
  });
});
