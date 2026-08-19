import { spawn } from 'child_process';
import http from 'http';

const BASE_URL = 'http://127.0.0.1:8787';

async function runMatrixTests() {
  console.log('🧪 Starting MIJA Auth & Refresh Stability Matrix Test Suite...\n');

  // 1. Preflight test
  console.log('[Test 1] Testing /api/v1/health/live and /api/v1/health/ready...');
  const liveRes = await fetch(`${BASE_URL}/api/v1/health/live`);
  const liveJson = await liveRes.json();
  if (liveRes.status !== 200 || !liveJson.success) {
    throw new Error(`Live check failed: status ${liveRes.status}`);
  }

  const readyRes = await fetch(`${BASE_URL}/api/v1/health/ready`);
  const readyJson = await readyRes.json();
  if (readyRes.status !== 200 || !readyJson.success) {
    throw new Error(`Ready check failed: status ${readyRes.status}`);
  }
  console.log('✅ Health endpoints OK.');

  // 2. Login test
  console.log('\n[Test 2] Testing login...');
  const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'school_admin@mija.edu.vn', password: 'Mija@123456' }),
  });
  if (loginRes.status !== 200) {
    const errText = await loginRes.text();
    throw new Error(`Login failed with status ${loginRes.status}: ${errText}`);
  }
  const cookieHeader = loginRes.headers.get('set-cookie');
  if (!cookieHeader) {
    throw new Error('No cookie set on login!');
  }
  const sessionCookie = cookieHeader.split(';')[0];
  console.log('✅ Login OK.');

  // 3. F5 x 100 Refresh test
  console.log('\n[Test 3] Simulating F5 x 100 session restores...');
  let f5Fail500Count = 0;
  let f5SuccessCount = 0;

  for (let i = 1; i <= 100; i++) {
    const res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
      headers: { cookie: sessionCookie },
    });
    if (res.status === 500) {
      f5Fail500Count++;
    } else if (res.status === 200) {
      f5SuccessCount++;
    }
  }
  console.log(`Results: ${f5SuccessCount}/100 200 OK, ${f5Fail500Count} 500 Internal Server Errors.`);
  if (f5Fail500Count > 0) {
    throw new Error(`F5 test produced ${f5Fail500Count} 500 errors!`);
  }
  console.log('✅ F5 x100 test PASSED with 0 500 errors!');

  // 4. Malformed Cookie Test
  console.log('\n[Test 4] Testing malformed cookie handling...');
  const malformedRes = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { cookie: 'mija_session=malformed_jwt_token_payload_xyz' },
  });
  console.log(`Status: ${malformedRes.status}`);
  if (malformedRes.status !== 401) {
    throw new Error(`Expected 401 for malformed cookie, got ${malformedRes.status}`);
  }
  console.log('✅ Malformed cookie test PASSED (401).');

  // 5. Expired / Invalid session token Test
  console.log('\n[Test 5] Testing invalid token hash...');
  const invalidRes = await fetch(`${BASE_URL}/api/v1/auth/me`, {
    headers: { cookie: 'mija_session=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJmYWtlIiwianRpIjoiZmFrZSJ9.fake' },
  });
  console.log(`Status: ${invalidRes.status}`);
  if (invalidRes.status !== 401) {
    throw new Error(`Expected 401 for invalid token signature, got ${invalidRes.status}`);
  }
  console.log('✅ Invalid token test PASSED (401).');

  // 6. Login / Logout x 20 Loop
  console.log('\n[Test 6] Testing Login/Logout x 20 loop...');
  let loop500Count = 0;
  for (let i = 1; i <= 20; i++) {
    const lRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'school_admin@mija.edu.vn', password: 'Mija@123456' }),
    });
    if (lRes.status === 500) loop500Count++;

    const cHeader = lRes.headers.get('set-cookie') || '';
    const cookie = cHeader.split(';')[0];

    const meRes = await fetch(`${BASE_URL}/api/v1/auth/me`, {
      headers: { cookie },
    });
    if (meRes.status === 500) loop500Count++;

    const logoutRes = await fetch(`${BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { cookie },
    });
    if (logoutRes.status === 500) loop500Count++;

    const afterLogoutRes = await fetch(`${BASE_URL}/api/v1/auth/me`, {
      headers: { cookie },
    });
    if (afterLogoutRes.status === 500) loop500Count++;
    if (afterLogoutRes.status !== 401) {
      throw new Error(`Expected 401 after logout, got ${afterLogoutRes.status}`);
    }
  }
  if (loop500Count > 0) {
    throw new Error(`Login/Logout loop produced ${loop500Count} 500 errors!`);
  }
  console.log('✅ Login/Logout x20 loop PASSED with 0 500 errors!');

  console.log('\n============================================================');
  console.log('🎉 ALL AUTH STABILITY MATRIX TESTS PASSED PERFECTLY!');
  console.log('============================================================\n');
}

runMatrixTests().catch((err) => {
  console.error('❌ Test Matrix failed:', err);
  process.exit(1);
});
