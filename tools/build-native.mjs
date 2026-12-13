// Buduje moduł GameInput (gitary Xbox One w aplikacji na komputer, autor 2026-12-13).
// Tylko Windows z Visual Studio Build Tools (C++) i Windows SDK; gdzie indziej pomija.
// SPDX-License-Identifier: GPL-3.0-or-later
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') {
  console.log('build-native: nie Windows, pomijam moduł GameInput.');
  process.exit(0);
}
const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'native', 'gameinput', 'build.cmd');
const r = spawnSync(join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe'), ['/d', '/c', script], { stdio: 'inherit' });
process.exit(r.status ?? 1);
