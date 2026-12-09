import { SAFE_H, SAFE_W, type Viewport } from '../render/viewport';

/**
 * Warstwa interfejsu (HTML) przyklejona do obszaru gry 16:9.
 * Wewnątrz pracujemy w stałych współrzędnych 640×360 pikseli sztuki;
 * warstwa sama skaluje się do ekranu, więc interfejs nigdy nie wychodzi poza 16:9.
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

  setViewport(v: Viewport): void {
    const dpr = window.devicePixelRatio || 1;
    const left = (v.offsetX + v.safeX * v.scale) / dpr;
    const top = (v.offsetY + v.safeY * v.scale) / dpr;
    this.root.style.transform = `translate(${left}px, ${top}px) scale(${v.scale / dpr})`;
  }
}
