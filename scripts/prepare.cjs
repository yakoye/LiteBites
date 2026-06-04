const { existsSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');

if (!existsSync(join(process.cwd(), '.git'))) {
  process.exit(0);
}

if (existsSync(join(process.cwd(), '.githooks'))) {
  spawnSync('git', ['config', 'core.hooksPath', '.githooks'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}
