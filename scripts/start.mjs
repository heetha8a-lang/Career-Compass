import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

// Production starter safe for Cloud Run and local hosting:
// Honors process.env.PORT (Cloud Run typically sets 8080) and defaults to 3000.
const port = process.env.PORT && /^\d+$/.test(process.env.PORT.trim())
  ? process.env.PORT.trim()
  : '3000';
const host = process.env.HOSTNAME && process.env.HOSTNAME.trim()
  ? process.env.HOSTNAME.trim()
  : '0.0.0.0';

const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
if (!fs.existsSync(nextBin)) {
  console.error('Next.js binary not found at:', nextBin);
  process.exit(1);
}

const child = spawn(process.execPath, [nextBin, 'start', '-H', host, '-p', port], {
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production' },
});

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on('SIGINT', () => forwardSignal('SIGINT'));
process.on('SIGTERM', () => forwardSignal('SIGTERM'));

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
