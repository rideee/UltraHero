// Ultra Hero Launcher (docs/plan-launcher.md): jeden program, dwa tryby. Bez argumentów pokazuje launcher,
// a z `--game <paczka.asar>` uruchamia grę z pobranej paczki na silniku launchera.
// SPDX-License-Identifier: GPL-3.0-or-later
const at = process.argv.indexOf('--game');
if (at > 0) await (await import('./play.mjs')).play(process.argv[at + 1]);
else await import('./launcher.mjs');
