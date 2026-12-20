import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';

// Accept both Next.js (-H, -p, --hostname, --port) and Vite-style (--host) flags
// so runners passing `--port=3000 --host=0.0.0.0` never crash `next dev`.
let host = '0.0.0.0';
let port = process.env.PORT || '3000';
const args = process.argv.slice(2);

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--host' || arg === '-H' || arg === '--hostname') {
    if (args[i + 1]) {
      host = args[++i];
    }
  } else if (arg.startsWith('--host=')) {
    host = arg.slice('--host='.length) || host;
  } else if (arg.startsWith('--hostname=')) {
    host = arg.slice('--hostname='.length) || host;
  } else if (arg === '--port' || arg === '-p') {
    if (args[i + 1]) {
      port = args[++i];
    }
  } else if (arg.startsWith('--port=')) {
    port = arg.slice('--port='.length) || port;
  }
}

const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
if (!fs.existsSync(nextBin)) {
  console.error('Next.js binary not found at:', nextBin);
  process.exit(1);
}

const child = spawn(process.execPath, [nextBin, 'dev', '-H', host, '-p', String(port)], {
  stdio: 'inherit',
  env: { ...process.env },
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
