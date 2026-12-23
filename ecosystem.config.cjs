module.exports = { apps: [
  { name: 'ap-web', cwd: './apps/web', script: 'node_modules/next/dist/bin/next', args: 'start', interpreter: 'node' },
  { name: 'ap-api', cwd: './apps/api', script: 'dist/main.js' },
  { name: 'ap-worker', cwd: './apps/worker', script: 'dist/main.js' },
] };
