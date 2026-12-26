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
  /**
   * Bufor sceny (0.5.70): w pełnej rozdzielczości ekranu, z wygładzaniem krawędzi, ale scena może zająć tylko
   * jego część (`sceneScale`), gdy karcie brakuje czasu. Bufor zostaje ten sam, więc zmiana nie zatrzymuje gry.
   */
  private backTarget: THREE.WebGLRenderTarget;
  private backScene = new THREE.Scene();
  private backMaterial: THREE.ShaderMaterial;
  /** Ostrość sceny 0,5–1 (`SceneScale`). */
  sceneScale = 1;
  /** Ta klatka pokazuje poprzedni obraz sceny (0.6.24): nuty odświeżają się dalej. */
  keepScene = false;
  /**
   * Scena na raty (0.6.25): kolejne pionowe pasy w kolejnych klatkach, a na ekranie zostaje poprzedni cały obraz.
   * Bez tego rzadsza scena i tak co jakiś czas zabierała jednej klatce cały swój czas i nuty szarpały.
   * null = cała naraz. Między pierwszą a ostatnią ratą scena musi stać w miejscu.
   */
  slice: { part: number; of: number } | null = null;
  /** Pas bieżącej raty w pikselach sceny: x, szerokość, cała szerokość i wysokość. */
  strip: readonly [number, number, number, number] | null = null;
  private shown: THREE.WebGLRenderTarget | null = null;
  private next: { w: number; h: number; lens?: readonly number[] } | null = null;
  private lensNow: readonly number[] | undefined;
  /** Wyostrzanie sceny, gdy ma mniej pikseli niż ekran. */
  sharpen = true;
  private clock: { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }; running: WebGLQuery[] } | null;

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

    this.backTarget = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      generateMipmaps: false,
      samples: 4,
    });
    // Kolory jak przy rysowaniu prosto na ekran (sRGB także przy dodawaniu świateł): three robi tak tylko z buforem XR.
    this.backTarget.texture.colorSpace = THREE.SRGBColorSpace;
    // Jeden format obrazu i wygładzania: inaczej karta odrzuca przeniesienie i scena jest czarna.
    this.backTarget.texture.internalFormat = 'RGBA8';
    (this.backTarget as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    this.backMaterial = new THREE.ShaderMaterial({
      uniforms: { tSrc: { value: this.backTarget.texture }, part: { value: new THREE.Vector2(1, 1) }, edge: { value: new THREE.Vector2(1, 1) }, texel: { value: new THREE.Vector2(1, 1) }, sharp: { value: 0 }, bend: { value: 0 }, lens: { value: new THREE.Vector4(1, 0, 1, 0) } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tSrc;
        uniform vec2 part;
        uniform vec2 edge;
        uniform vec2 texel;
        uniform float sharp;
        uniform float bend;
        uniform vec4 lens;
        varying vec2 vUv;
        void main() {
          vec2 at = vUv;
          // Szeroki ekran: brzegi sceny ściśnięte z powrotem do naturalnych kształtów (bendFor w viewport.ts).
          if (bend > 0.0) at.x = (sinh(bend * (at.x * 2.0 - 1.0 + lens.y) / lens.x) / bend * lens.z - lens.w) * 0.5 + 0.5;
          vec2 p = min(at * part, edge);
          vec3 c = texture2D(tSrc, p).rgb;
          // Powiększony obraz jest miękki: wyostrzenie z AMD FSR 1 (RCAS), ograniczone tak, żeby nie robiło obwódek.
          if (sharp > 0.0) {
            vec3 n = texture2D(tSrc, p + vec2(0.0, texel.y)).rgb, s = texture2D(tSrc, max(p - vec2(0.0, texel.y), 0.0)).rgb;
            vec3 e = texture2D(tSrc, min(p + vec2(texel.x, 0.0), edge)).rgb, w = texture2D(tSrc, max(p - vec2(texel.x, 0.0), 0.0)).rgb;
            vec3 lo = min(min(n, s), min(e, w)), hi = max(max(n, s), max(e, w));
            vec3 a = min(lo, c) / (4.0 * hi + 1e-4), b = (1.0 - max(hi, c)) / (4.0 * lo - 4.0 - 1e-4);
            vec3 l3 = max(-a, b);
            float l = clamp(max(l3.r, max(l3.g, l3.b)), -0.1875, 0.0) * sharp;
            c = clamp((l * (n + s + e + w) + c) / (4.0 * l + 1.0), 0.0, 1.0);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
    this.backScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.backMaterial));
    const ext = this.gl.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
    this.clock = ext ? { ext, running: [] } : null;
    this.resize();
  }

  /** Zagięcie obrazu sceny (`ConcertDirector.lens`); bez wartości obraz jest płaski. */
  set lens(l: readonly number[] | undefined) {
    this.lensNow = l;
    this.backMaterial.uniforms.bend.value = l?.[0] ?? 0;
    if (l) this.backMaterial.uniforms.lens.value.set(l[1], l[2], l[3], l[4]);
  }

  /** Wygładzanie krawędzi sceny (0, 2 albo 4 próbki); tor i nuty zostają przy 4. */
  set smoothing(samples: number) {
    if (this.backTarget.samples === samples) return;
    this.backTarget.samples = samples;
    this.backTarget.dispose();
  }

  /** Dopasowuje się do aktualnego rozmiaru okna. Zwraca true, gdy zmienił się viewport. */
  resize(): boolean {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (w === this.canvasW && h === this.canvasH) return false;
    this.canvasW = w;
    this.canvasH = h;
    this.slice = null;
    this.gl.setSize(w, h, false);

    this.viewport = computeViewport(w, h);
    const { renderW, renderH, scale } = this.viewport;
    this.target.setSize(renderW, renderH);
    this.blitMaterial.uniforms.texSize.value.set(renderW, renderH);
    this.blitMaterial.uniforms.scale.value = scale;
    this.hiScale = Math.max(1, Math.min(3, scale));
    this.hiTarget.setSize(Math.round(renderW * this.hiScale), Math.round(renderH * this.hiScale));
    this.backTarget.setSize(Math.max(1, Math.round(this.viewport.displayW)), Math.max(1, Math.round(this.viewport.displayH)));
    return true;
  }

  /** Gotowy obraz sceny do osobnej tekstury, żeby w buforze mogły powstawać następne pasy. */
  /** Tekstura na gotowy obraz powstaje pod kurtyną, a nie w pierwszej klatce utworu. */
  prepareSlices(): void {
    this.keepShown();
  }

  private keepShown(): void {
    const { width, height, texture } = this.backTarget;
    if (!this.shown || this.shown.width !== width || this.shown.height !== height) {
      this.shown?.dispose();
      this.shown = new THREE.WebGLRenderTarget(width, height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false });
      this.shown.texture.colorSpace = THREE.SRGBColorSpace;
      this.shown.texture.internalFormat = 'RGBA8';
      this.gl.initRenderTarget(this.shown);
    }
    this.gl.copyTextureToTexture(texture, this.shown.texture);
    this.backMaterial.uniforms.tSrc.value = this.shown.texture;
  }

  /** Czas karty (ms) na jedną z ostatnich klatek; null, gdy nie ma nowego pomiaru albo przeglądarka go nie daje. */
  gpuTime(): number | null {
    this.lastGpu = this.readClock();
    return this.lastGpu;
  }
  /** Ostatnio odebrany pomiar (kilka klatek wstecz) albo null, gdy w tej klatce nic nie przyszło. */
  lastGpu: number | null = null;

  private readClock(): number | null {
    if (!this.clock) return null;
    const gl = this.gl.getContext() as WebGL2RenderingContext;
    const { ext, running } = this.clock;
    let ms: number | null = null;
    while (running.length && gl.getQueryParameter(running[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = running.shift()!;
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q);
    }
    return ms;
  }

  /** Rysuje klatkę i mierzy jej czas na karcie. */
  render(...layers: Parameters<PixelRenderer['draw']>): void {
    const gl = this.gl.getContext() as WebGL2RenderingContext;
    const query = this.clock && this.clock.running.length < 6 ? gl.createQuery() : null;
    if (query) gl.beginQuery(this.clock!.ext.TIME_ELAPSED_EXT, query);
    try {
      this.draw(...layers);
    } finally {
      if (query) {
        gl.endQuery(this.clock!.ext.TIME_ELAPSED_EXT);
        this.clock!.running.push(query);
      }
    }
  }

  /**
   * Rysuje jedną klatkę: `draw` renderuje sceny w pikselach sztuki, potem powiększenie na ekran;
   * `drawSmooth` (opcjonalnie) rysuje warstwę gładką w wyższej rozdzielczości na wierzchu.
   * `drawBackdrop` (opcjonalnie, sceny 3D) rysuje tło w rozdzielczości ekranu × `sceneScale`,
   * pod warstwą pikselową (która wtedy jest przezroczysta tam, gdzie nic nie narysowano).
   * Bez `draw` warstwy pikselowej nie ma wcale.
   */
  private draw(
    draw: ((gl: THREE.WebGLRenderer) => void) | undefined,
    drawSmooth?: (gl: THREE.WebGLRenderer) => void,
    drawBackdrop?: (gl: THREE.WebGLRenderer) => void,
  ): void {
    const gl = this.gl;
    if (draw) {
      gl.setRenderTarget(this.target);
      gl.setClearColor(0x000000, drawBackdrop ? 0 : 1);
      gl.clear();
      draw(gl);
    }
    if (drawBackdrop && !this.keepScene) {
      const t = this.backTarget, { slice } = this;
      const src = this.backMaterial.uniforms.tSrc;
      if (!slice || slice.part === 0) this.next = { w: Math.max(1, Math.round(t.width * this.sceneScale)), h: Math.max(1, Math.round(t.height * this.sceneScale)) };
      const { w, h } = this.next!;
      const x = slice ? Math.round((w * slice.part) / slice.of) : 0, wide = slice ? Math.round((w * (slice.part + 1)) / slice.of) - x : w;
      if (slice && src.value === t.texture) this.keepShown();
      t.viewport.set(x, 0, wide, h);
      t.scissor.set(x, 0, wide, h);
      t.scissorTest = true;
      gl.setRenderTarget(t);
      gl.setClearColor(0x000000, 1);
      gl.clear();
      this.strip = slice ? [x, wide, w, h] : null;
      const before = this.lensNow;
      this.lens = undefined;
      drawBackdrop(gl);
      const done = !slice || slice.part === slice.of - 1;
      if (!done) this.lens = before;
      else {
        if (slice) this.keepShown();
        else src.value = t.texture;
        this.backMaterial.uniforms.part.value.set(w / t.width, h / t.height);
        this.backMaterial.uniforms.texel.value.set(1 / t.width, 1 / t.height);
        this.backMaterial.uniforms.sharp.value = this.sharpen && w < t.width * 0.99 ? 0.6 : 0;
        this.backMaterial.uniforms.edge.value.set((w - 0.5) / t.width, (h - 0.5) / t.height);
      }
    }

    gl.setRenderTarget(null);
    gl.setViewport(0, 0, this.canvasW, this.canvasH);
    gl.setClearColor(0x000000, 1);
    gl.clear();
    const { offsetX, offsetY, displayW, displayH } = this.viewport;
    gl.setViewport(offsetX, this.canvasH - offsetY - displayH, displayW, displayH);
    if (drawBackdrop) gl.render(this.backScene, this.blitCamera);
    if (draw) gl.render(this.blitScene, this.blitCamera);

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
