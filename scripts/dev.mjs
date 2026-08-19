import { spawn, execSync } from 'child_process';
import http from 'http';

const WORKER_HEALTH_URL = 'http://127.0.0.1:8787/api/v1/health/ready';
const POLL_INTERVAL_MS = 300;
const POLL_TIMEOUT_MS = 20000;

function runPreflight() {
  console.log('🚀 Step 1: Running Startup Preflight Check...');
  try {
    execSync('node scripts/dev-preflight.mjs', { stdio: 'inherit' });
  } catch (err) {
    console.error('\n❌ Preflight failed. Refusing to start development servers.\n');
    process.exit(1);
  }
}

function pollWorkerReady() {
  return new Promise((resolve) => {
    const startTime = Date.now();

    const check = () => {
      const req = http.get(WORKER_HEALTH_URL, (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else if (Date.now() - startTime > POLL_TIMEOUT_MS) {
          resolve(false);
        } else {
          setTimeout(check, POLL_INTERVAL_MS);
        }
      });

      req.on('error', () => {
        if (Date.now() - startTime > POLL_TIMEOUT_MS) {
          resolve(false);
        } else {
          setTimeout(check, POLL_INTERVAL_MS);
        }
      });

      req.end();
    };

    check();
  });
}

async function startOrchestrator() {
  // 1. Run preflight
  runPreflight();

  console.log('⚡ Step 2: Spawning Cloudflare Worker backend (wrangler dev)...');
  const isWindows = process.platform === 'win32';
  const npmCmd = isWindows ? 'npm.cmd' : 'npm';

  const workerProcess = spawn(npmCmd, ['run', 'dev:worker'], {
    stdio: 'inherit',
    shell: true,
  });

  let viteProcess = null;
  let isShuttingDown = false;

  const cleanup = () => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log('\n🛑 Shutting down MIJA dev environment cleanly...');

    if (viteProcess) {
      viteProcess.kill('SIGTERM');
    }
    if (workerProcess) {
      workerProcess.kill('SIGTERM');
    }
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  workerProcess.on('exit', (code) => {
    if (!isShuttingDown) {
      console.error(`\n💥 Worker backend exited unexpectedly with code ${code}. Stopping Vite...`);
      if (viteProcess) viteProcess.kill('SIGTERM');
      process.exit(code || 1);
    }
  });

  // 2. Poll for Worker readiness
  console.log('⏳ Step 3: Waiting for Worker backend to become READY at http://127.0.0.1:8787...');
  const isReady = await pollWorkerReady();

  if (!isReady) {
    console.error('\n❌ Worker backend failed to report READY status within timeout.');
    cleanup();
    process.exit(1);
  }

  console.log('✅ Worker backend is READY!');
  console.log('🌐 Step 4: Spawning Vite frontend (http://localhost:5173)...\n');

  viteProcess = spawn(npmCmd, ['run', 'dev:fe'], {
    stdio: 'inherit',
    shell: true,
  });

  viteProcess.on('exit', (code) => {
    if (!isShuttingDown) {
      console.error(`\n💥 Vite frontend exited with code ${code}.`);
      cleanup();
    }
  });
}

startOrchestrator().catch((err) => {
  console.error('❌ Orchestrator error:', err);
  process.exit(1);
});
