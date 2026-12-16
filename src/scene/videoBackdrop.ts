import * as THREE from 'three';
import type { SongPackage } from '../formats/songPackage';

/**
 * Teledysk utworu w tle (autor 2026-12-16, 0.3.47): plik `video.*` z folderu albo .sng, bez dźwięku,
 * zgrany z czasem utworu (`video_start_time` z song.ini). Rysowany gładko jak scena KLUB, pod torem;
 * na ekranach szerszych niż film boki zostają dla sceny pod spodem.
 */
export class VideoBackdrop {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-320, 320, 180, -180, -10, 10);
  private video: HTMLVideoElement | null = null;
  private texture: THREE.VideoTexture | null = null;
  private url: string | null = null;
  private pkg: SongPackage | null = null;
  private failed = false;
  private readonly mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.78, 0.78, 0.78), depthTest: false, depthWrite: false });
  private readonly mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);

  constructor() {
    this.mesh.visible = false;
    this.scene.add(this.mesh);
  }

  /** Czy teledysk jest teraz widoczny (gra wtedy nie rysuje sceny pikselowej). */
  get showing(): boolean {
    return this.mesh.visible;
  }

  /** Film z paczki utworu albo null (brak, wyłączony, poza grą). */
  setSource(pkg: SongPackage | null): void {
    const next = pkg?.video ? pkg : null;
    if (next === this.pkg) return;
    this.clear();
    this.pkg = next;
    if (!next?.video) return;
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.addEventListener('error', () => (this.failed = true));
    this.url = URL.createObjectURL(new Blob([next.video.data.slice()], { type: next.video.mime }));
    v.src = this.url;
    this.video = v;
    this.texture = new THREE.VideoTexture(v);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.mat.map = this.texture;
    this.mat.needsUpdate = true;
  }

  private clear(): void {
    if (this.video) {
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
    }
    this.texture?.dispose();
    if (this.url) URL.revokeObjectURL(this.url);
    this.video = null;
    this.texture = null;
    this.url = null;
    this.pkg = null;
    this.failed = false;
    this.mat.map = null;
    this.mesh.visible = false;
  }

  /**
   * Co klatkę: czas utworu (s), czy muzyka gra, tempo (ćwiczenia), rozmiar obrazu w jednostkach sztuki.
   * Film goni czas utworu: przy rozjeździe ponad 0,15 s przeskakuje, w pauzie stoi.
   */
  update(songTime: number, playing: boolean, rate: number, renderW: number, renderH: number): void {
    const v = this.video;
    if (!v || !this.pkg || this.failed) {
      this.mesh.visible = false;
      return;
    }
    Object.assign(this.camera, { left: -renderW / 2, right: renderW / 2, top: renderH / 2, bottom: -renderH / 2 });
    this.camera.updateProjectionMatrix();
    const target = songTime - this.pkg.meta.videoStartMs / 1000;
    const ready = v.readyState >= 2 && v.videoWidth > 0;
    // Przed początkiem filmu i do pierwszej klatki widać scenę.
    this.mesh.visible = ready && target >= 0;
    if (ready) {
      const aspect = v.videoWidth / v.videoHeight;
      const w = Math.min(renderW, renderH * aspect);
      this.mesh.scale.set(w, w / aspect, 1);
    }
    const t = Math.max(0, target);
    const end = Number.isFinite(v.duration) ? v.duration : Infinity;
    if (playing && target >= 0 && t < end) {
      if (v.playbackRate !== rate) v.playbackRate = rate;
      if (v.paused) void v.play().catch(() => {});
      if (!v.seeking && Math.abs(v.currentTime - t) > 0.15) v.currentTime = t;
    } else {
      if (!v.paused) v.pause();
      if (!v.seeking && t < end && Math.abs(v.currentTime - t) > 0.05) v.currentTime = t;
    }
  }
}
