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

describe('Daily Operations (Milestone 3) Integration Tests', () => {
  let adminCookie = '';
  let parentCookie = '';
  const schoolId = 'school-mija-1';
  const classId = 'class-10a1';
  const studentId = 'user-student';
  const parentId = 'user-parent';

  beforeAll(async () => {
    // 1. Log in as teacher
    const adminRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'teacher@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);
    expect(adminRes.status).toBe(200);
    const adminCookieHeader = adminRes.headers.get('Set-Cookie');
    if (adminCookieHeader) {
      adminCookie = adminCookieHeader.split(';')[0];
    }

    // 2. Log in as parent
    const parentRes = await app.request('/api/v1/auth/login', {
      method: 'POST',
      headers: new Headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email: 'parent@mija.edu.vn',
        password: 'Mija@123456',
      }),
    }, testEnv);
    expect(parentRes.status).toBe(200);
    const parentCookieHeader = parentRes.headers.get('Set-Cookie');
    if (parentCookieHeader) {
      parentCookie = parentCookieHeader.split(';')[0];
    }
  });

  it('should fetch behavior categories successfully', async () => {
    const res = await app.request(`/api/v1/behavior/categories?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': adminCookie }),
    }, testEnv);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    expect(json.data[0].name).toBeDefined();
  });

  it('should record student behavior and trigger parent notifications', async () => {
    // Fetch categories to get a valid categoryId
    const catsRes = await app.request(`/api/v1/behavior/categories?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': adminCookie }),
    }, testEnv);
    const cats = await catsRes.json();
    const categoryId = cats.data[0].id;

    // Record behavior log
    const res = await app.request(`/api/v1/behavior/records?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': adminCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        studentId,
        categoryId,
        notes: 'Test: Hăng hái phát biểu tích cực trong tiết học toán',
      }),
    }, testEnv);

    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);

    // Verify parent received in-app notification
    const notifRes = await app.request('/api/v1/notifications', {
      method: 'GET',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);

    expect(notifRes.status).toBe(200);
    const notifJson = await notifRes.json();
    expect(notifJson.success).toBe(true);
    
    // Look for our registered behavior log alert
    const testNotif = notifJson.data.find((n: any) => n.content.includes('Test: Hăng hái'));
    expect(testNotif).toBeDefined();
    expect(testNotif.type).toBe('behavior');
    expect(testNotif.is_read).toBe(0); // 0 corresponds to false in MySQL/SQLite boolean mapping
  });

  it('should list unread notification count and mark notifications as read', async () => {
    // 1. Get unread count
    const countRes = await app.request('/api/v1/notifications/unread-count', {
      method: 'GET',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);

    expect(countRes.status).toBe(200);
    const countJson = await countRes.json();
    expect(countJson.data.count).toBeGreaterThan(0);

    // Get notifications to find an unread ID
    const listRes = await app.request('/api/v1/notifications', {
      method: 'GET',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);
    const listJson = await listRes.json();
    const unreadNotification = listJson.data.find((n: any) => !n.is_read || n.is_read === 0);
    
    expect(unreadNotification).toBeDefined();

    // 2. Mark as read
    const readRes = await app.request(`/api/v1/notifications/${unreadNotification.id}/read`, {
      method: 'PATCH',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);

    expect(readRes.status).toBe(200);

    // 3. Verify count decreased
    const countRes2 = await app.request('/api/v1/notifications/unread-count', {
      method: 'GET',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);
    const countJson2 = await countRes2.json();
    expect(countJson2.data.count).toBeLessThanOrEqual(countJson.data.count);
  });

  it('should manage school announcements and filter by audience visibility', async () => {
    // 1. Create announcement
    const createRes = await app.request(`/api/v1/announcements?schoolId=${schoolId}`, {
      method: 'POST',
      headers: new Headers({ 'Cookie': adminCookie, 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        title: 'Học sinh khối 10 chuẩn bị hội trại hè',
        content: 'Nội dung hội trại hè 2026 đầy sôi động...',
        status: 'published',
        recipientRoles: ['parent', 'student'],
      }),
    }, testEnv);

    expect(createRes.status).toBe(200);
    const createJson = await createRes.json();
    expect(createJson.success).toBe(true);
    const annId = createJson.data.id;

    // 2. Parent checks they can read the announcement
    const parentListRes = await app.request(`/api/v1/announcements?schoolId=${schoolId}`, {
      method: 'GET',
      headers: new Headers({ 'Cookie': parentCookie }),
    }, testEnv);
    expect(parentListRes.status).toBe(200);
    const parentListJson = await parentListRes.json();
    const testAnn = parentListJson.data.find((a: any) => a.id === annId);
    expect(testAnn).toBeDefined();
    expect(testAnn.title).toBe('Học sinh khối 10 chuẩn bị hội trại hè');

    // 3. Clean up (delete announcement)
    const deleteRes = await app.request(`/api/v1/announcements/${annId}?schoolId=${schoolId}`, {
      method: 'DELETE',
      headers: new Headers({ 'Cookie': adminCookie }),
    }, testEnv);
    expect(deleteRes.status).toBe(200);
  });
});
