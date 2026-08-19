import { app } from '../worker/src/index';
import dotenv from 'dotenv';
import fs from 'fs';

const testEnv: any = {};
if (fs.existsSync('.dev.vars')) {
  const devVars = dotenv.parse(fs.readFileSync('.dev.vars'));
  Object.assign(testEnv, devVars);
}
testEnv.PRIVATE_BUCKET = {
  list: async () => []
}; // Mock R2 bucket
testEnv.AI_JOBS_QUEUE = {};

async function check() {
  console.log('Checking /api/v1/health...');
  try {
    const res = await app.request('/api/v1/health', {}, testEnv);
    console.log('Status Code:', res.status);
    const json = await res.json();
    console.log('Response JSON:', JSON.stringify(json, null, 2));
  } catch (err: any) {
    console.error('Failed to query health check:', err.message);
  }
}

check();
