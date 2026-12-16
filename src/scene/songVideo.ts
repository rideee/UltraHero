import * as THREE from 'three';
import type { SongPackage } from '../formats/songPackage';

/**
 * Teledysk utworu (autor 2026-12-16): plik `video.*` z folderu albo .sng, bez dźwięku, zgrany z czasem
 * utworu (`video_start_time` z song.ini). Od 0.3.48 leci na ekranie LED sceny KLUB (`ClubStage.setVideo`),
 * nie na całym tle (autor: „wkomponowany w ekran na scenie”).
 */
export class SongVideo {
  private video: HTMLVideoElement | null = null;
  private tex: THREE.VideoTexture | null = null;
  private url: string | null = null;
  private pkg: SongPackage | null = null;
  private failed = false;
  /** Czy film jest teraz do pokazania (wczytany i po swoim początku). */
  showing = false;

  /** Tekstura filmu (null bez filmu). */
  get texture(): THREE.VideoTexture | null {
    return this.tex;
  }

  /** Proporcje filmu (szerokość / wysokość), 16:9 do czasu wczytania. */
  get aspect(): number {
    const v = this.video;
    return v && v.videoWidth > 0 ? v.videoWidth / v.videoHeight : 16 / 9;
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
    this.tex = new THREE.VideoTexture(v);
    this.tex.colorSpace = THREE.SRGBColorSpace;
  }

  private clear(): void {
    if (this.video) {
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
    }
    this.tex?.dispose();
    if (this.url) URL.revokeObjectURL(this.url);
    this.video = null;
    this.tex = null;
    this.url = null;
    this.pkg = null;
    this.failed = false;
    this.showing = false;
  }

  /**
   * Co klatkę: czas utworu (s), czy muzyka gra, tempo (ćwiczenia).
   * Film goni czas utworu: przy rozjeździe ponad 0,15 s przeskakuje, w pauzie stoi.
   */
  update(songTime: number, playing: boolean, rate: number): void {
    const v = this.video;
    if (!v || !this.pkg || this.failed) {
      this.showing = false;
      return;
    }
    const target = songTime - this.pkg.meta.videoStartMs / 1000;
    const ready = v.readyState >= 2 && v.videoWidth > 0;
    // Przed początkiem filmu i do pierwszej klatki ekran sceny gra swoje.
    this.showing = ready && target >= 0;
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
