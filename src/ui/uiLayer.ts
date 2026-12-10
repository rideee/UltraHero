import { SAFE_H, SAFE_W, type Viewport } from '../render/viewport';

/**
 * Warstwa interfejsu (HTML) przyklejona do obszaru gry.
 * Wewnątrz pracujemy w pikselach sztuki: szerokość zawsze 640, wysokość 360 na 16:9 i szerszych
 * (ultrawide: interfejs zostaje w środkowym 16:9), a na wyższych ekranach (16:10, 4:3) rośnie do
 * wysokości obrazu, najwyżej 480 (autor 2026-12-10: interfejs korzysta z dodatkowej wysokości).
 */
export class UiLayer {
  readonly root: HTMLDivElement;

  constructor(parent: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'ui-layer';
    this.root.style.width = `${SAFE_W}px`;
    this.root.style.height = `${SAFE_H}px`;
    parent.appendChild(this.root);
  }

  /** Wysokość warstwy w pikselach sztuki (360…480). */
  height = SAFE_H;

  setViewport(v: Viewport): void {
    const dpr = window.devicePixelRatio || 1;
    this.height = SAFE_H + 2 * v.safeY;
    this.root.style.height = `${this.height}px`;
    // Połowa dodatkowej wysokości: o tyle schodzi środkowa zawartość ekranów (logo, menu, pauza), żeby była
    // na środku ekranu, a nie przy górnej krawędzi (autor 2026-12-10). Podpowiedzi i rogi zostają przy brzegach.
    this.root.style.setProperty('--ui-extra', `${v.safeY}px`);
    const left = (v.offsetX + v.safeX * v.scale) / dpr;
    const top = v.offsetY / dpr;
    this.root.style.transform = `translate(${left}px, ${top}px) scale(${v.scale / dpr})`;
  }
}
