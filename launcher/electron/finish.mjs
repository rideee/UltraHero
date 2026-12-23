// Drugi krok aktualizacji launchera, uruchamiany z `update/new` (selfupdate.mjs).
// SPDX-License-Identifier: GPL-3.0-or-later
import { app } from 'electron';
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { dataArgs } from './places.mjs';
import { gone, swapPatiently } from './selfupdate.mjs';

export async function finish(target, pid) {
  process.noAsar = true;
  let result = '--updated';
  try {
    if (!(await gone(Number(pid)))) throw new Error('stary launcher nadal działa');
    await swapPatiently(dirname(process.execPath), dirname(target));
  } catch {
    result = '--update-failed';
  }
  spawn(target, [result, ...dataArgs], { detached: true, stdio: 'ignore' }).unref();
  app.exit(0);
}
