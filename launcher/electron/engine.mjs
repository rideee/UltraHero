// Silnik, na którym launcher uruchamia grę: Electron 45, moduł gitar GameInput, tryb `--game`.
// +1, gdy paczka gry zacznie potrzebować czegoś, czego starszy launcher nie ma (nowszy Electron, moduł, argument).
// Paczka zapisuje tę liczbę w opisie (tools/game-package.mjs), a starszy launcher jej wtedy nie proponuje.
// SPDX-License-Identifier: GPL-3.0-or-later
export const ENGINE = 1;
