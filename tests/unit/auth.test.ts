import { describe, it, expect, beforeAll } from 'vitest';
import { app } from '../../worker/src/index';
import { hashPassword } from '../../worker/src/security/password';
import { hashSessionToken } from '../../worker/src/security/session-token';
import dotenv from 'dotenv';
import fs from 'fs';

// Load local dev vars for testing against the real DB
const testEnv: any = {};
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  Object.assign(testEnv, devVars);
}
testEnv.MYSQL_DATABASE = 'mija_test';
// Add required Cloudflare Worker mock bindings
testEnv.PRIVATE_BUCKET = {};
testEnv.AI_JOBS_QUEUE = {};

describe('Authentication API Integration Tests', () => {
  let loginCookie = '';
  
  it('should fail login with incorrect credentials', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'school_admin@mija.edu.vn',
        password: 'wrong_password',
      }),
    }, testEnv);

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error.message).toContain('không chính xác');
  });

  it('should login successfully with valid credentials and return httpOnly cookie', async () => {
    const res = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'school_admin@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.email).toBe('school_admin@mija.edu.vn');

    const cookieHeader = res.headers.get('Set-Cookie');
    expect(cookieHeader).toContain('mija_session=');
    expect(cookieHeader).toContain('HttpOnly');
    
    // Save cookie for subsequent tests
    loginCookie = cookieHeader!.split(';')[0];
  });

  it('should fetch profile with a valid session', async () => {
    expect(loginCookie).not.toBe('');

    const res = await app.request('/api/v1/auth/me', {
      method: 'GET',
      headers: new Headers({ 'Cookie': loginCookie }),
    }, testEnv);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.email).toBe('school_admin@mija.edu.vn');
  });

  it('should fail profile retrieval with an invalid session signature', async () => {
    const res = await app.request('/api/v1/auth/me', {
      method: 'GET',
      headers: new Headers({ 'Cookie': 'mija_session=invalid-signature-jwt-token' }),
    }, testEnv);

    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
  });

  it('should logout successfully and clear cookie', async () => {
    expect(loginCookie).not.toBe('');

    const res = await app.request('/api/v1/auth/logout', {
      method: 'POST',
      headers: new Headers({ 'Cookie': loginCookie }),
    }, testEnv);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);

    const cookieHeader = res.headers.get('Set-Cookie');
    expect(cookieHeader).toContain('mija_session=;');
  });

  it('should deny profile retrieval after logout (session revoked/deleted)', async () => {
    expect(loginCookie).not.toBe('');

    const res = await app.request('/api/v1/auth/me', {
      method: 'GET',
      headers: new Headers({ 'Cookie': loginCookie }),
    }, testEnv);

    expect(res.status).toBe(401);
  });
});
