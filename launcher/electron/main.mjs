// Ultra Hero Launcher (docs/plan-launcher.md): jeden program, dwa tryby. Bez argumentów pokazuje launcher,
// a z `--game <paczka.asar>` uruchamia grę z pobranej paczki na silniku launchera. Trzeci, `--finish-update`, kończy
// aktualizację samego launchera.
// SPDX-License-Identifier: GPL-3.0-or-later
const at = process.argv.indexOf('--game'), end = process.argv.indexOf('--finish-update');
if (at > 0) await (await import('./play.mjs')).play(process.argv[at + 1]);
else if (end > 0) await (await import('./finish.mjs')).finish(process.argv[end + 1], process.argv[end + 2]);
else await import('./launcher.mjs');
