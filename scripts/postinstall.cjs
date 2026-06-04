const { spawnSync } = require('node:child_process');

const command = process.platform === 'win32' ? 'fullstack-cli.cmd' : 'fullstack-cli';
const result = spawnSync(command, ['action-plugin', 'init'], {
  stdio: 'inherit',
  shell: false,
});

if (result.error) {
  console.log('[postinstall] fullstack-cli not found, skipped local plugin initialization.');
  process.exit(0);
}

process.exit(result.status ?? 0);
