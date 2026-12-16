import * as THREE from 'three';
import { computeViewport, type Viewport } from './viewport';

/**
 * Renderuje grę w niskiej rozdzielczości (piksele sztuki) do bufora, a potem powiększa go
 * na ekran filtrem „sharp pixel”: przy skali całkowitej to czyste powiększenie piksel w piksel,
 * przy ułamkowej tylko krawędzie pikseli dostają jednopikselowe wygładzenie, bez rozmycia obrazu.
 */
export class PixelRenderer {
  readonly gl: THREE.WebGLRenderer;
  viewport: Viewport;

  private target: THREE.WebGLRenderTarget;
  private blitScene = new THREE.Scene();
  private blitCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private blitMaterial: THREE.ShaderMaterial;
  private canvasW = 1;
  private canvasH = 1;
  /**
   * Bufor „gładkiej” warstwy (tor gry): rozdzielczość sztuki × `hiScale` (do 3), z wygładzaniem
   * krawędzi (MSAA), nakładany na pikselową scenę. Łączy styl pikselowy z czystymi liniami jak ramki menu.
   */
  private hiTarget: THREE.WebGLRenderTarget;
  private hiScale = 1;
  /** Ile pikseli gładkiej warstwy przypada na piksel sztuki. */
  get smoothScale(): number {
    return this.hiScale;
  }
  private hiScene = new THREE.Scene();
  private hiMaterial: THREE.ShaderMaterial;

  constructor(private canvas: HTMLCanvasElement) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.gl.setPixelRatio(1);
    this.gl.autoClear = false;

    this.viewport = computeViewport(1, 1);
    this.target = new THREE.WebGLRenderTarget(this.viewport.renderW, this.viewport.renderH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      generateMipmaps: false,
    });

    this.blitMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tSrc: { value: this.target.texture },
        texSize: { value: new THREE.Vector2(1, 1) },
        scale: { value: 1 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        uniform vec2 texSize;
        uniform float scale;
        varying vec2 vUv;
        void main() {
          vec2 texel = vUv * texSize;
          vec2 base = floor(texel);
          vec2 centerDist = fract(texel) - 0.5;
          float region = 0.5 - 0.5 / max(scale, 1.0);
          vec2 f = (centerDist - clamp(centerDist, -region, region)) * max(scale, 1.0) + 0.5;
          gl_FragColor = texture2D(tSrc, (base + f) / texSize);
          #include <colorspace_fragment>
        }`,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    this.blitScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blitMaterial));

    this.hiTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      generateMipmaps: false,
      samples: 4,
    });
    this.hiMaterial = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: this.hiTarget.texture } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      // Bufor ma kolor przemnożony przez alfę (rysowany na przezroczystym czarnym tle).
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        varying vec2 vUv;
        void main() {
          vec4 s = texture2D(tSrc, vUv);
          vec3 c = s.a > 0.0 ? s.rgb / s.a : vec3(0.0);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * s.a, s.a);
        }`,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.hiScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.hiMaterial));
    this.resize();
  }

  /** Dopasowuje się do aktualnego rozmiaru okna. Zwraca true, gdy zmienił się viewport. */
  resize(): boolean {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (w === this.canvasW && h === this.canvasH) return false;
    this.canvasW = w;
    this.canvasH = h;
    this.gl.setSize(w, h, false);

    this.viewport = computeViewport(w, h);
    const { renderW, renderH, scale } = this.viewport;
    this.target.setSize(renderW, renderH);
    this.blitMaterial.uniforms.texSize.value.set(renderW, renderH);
    this.blitMaterial.uniforms.scale.value = scale;
    this.hiScale = Math.max(1, Math.min(3, scale));
    this.hiTarget.setSize(Math.round(renderW * this.hiScale), Math.round(renderH * this.hiScale));
    return true;
  }

  /**
   * Rysuje jedną klatkę: `draw` renderuje sceny w pikselach sztuki, potem powiększenie na ekran;
   * `drawSmooth` (opcjonalnie) rysuje warstwę gładką w wyższej rozdzielczości na wierzchu.
   * `drawBackdrop` (opcjonalnie, scena KLUB) rysuje tło prosto na ekran w pełnej rozdzielczości,
   * pod warstwą pikselową (która wtedy jest przezroczysta tam, gdzie nic nie narysowano).
   */
  render(
    draw: (gl: THREE.WebGLRenderer) => void,
    drawSmooth?: (gl: THREE.WebGLRenderer) => void,
    drawBackdrop?: (gl: THREE.WebGLRenderer) => void,
  ): void {
    const gl = this.gl;
    gl.setRenderTarget(this.target);
    gl.setClearColor(0x000000, drawBackdrop ? 0 : 1);
    gl.clear();
    draw(gl);

    gl.setRenderTarget(null);
    gl.setViewport(0, 0, this.canvasW, this.canvasH);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    const { offsetX, offsetY, displayW, displayH } = this.viewport;
    gl.setViewport(offsetX, this.canvasH - offsetY - displayH, displayW, displayH);
    if (drawBackdrop) {
      drawBackdrop(gl);
      gl.setViewport(offsetX, this.canvasH - offsetY - displayH, displayW, displayH);
    }
    gl.render(this.blitScene, this.blitCamera);

    if (!drawSmooth) return;
    gl.setRenderTarget(this.hiTarget);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    drawSmooth(gl);
    gl.setRenderTarget(null);
    gl.setViewport(offsetX, this.canvasH - offsetY - displayH, displayW, displayH);
    gl.render(this.hiScene, this.blitCamera);
  }
}
