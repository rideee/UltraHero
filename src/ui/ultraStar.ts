import white from '../../assets/ui/star-white.webp';

/**
 * Gwiazdka w kolorze Ultra (komplet gwiazdek przy randze S). Barwimy ją raz, przed utworem, i dalej jest zwykłym
 * obrazkiem jak złota. Wcześniej robił to CSS (mnożenie koloru i maska), a jasna gwiazdka pobierała się dopiero przy
 * pierwszej zmianie, w środku utworu: na MacBooku autora gra spadała wtedy z 60 do 43 klatek (0.5.75).
 */
const source = typeof Image === 'undefined' ? null : new Image();
const ready = source ? ((source.src = white), source.decode().then(() => true, () => false)) : Promise.resolve(false);
/** Kolor → gotowy obrazek; trzymamy go, żeby przeglądarka nie musiała dekodować go drugi raz. */
const made = new Map<string, HTMLImageElement>();

function paint(color: string): string {
  const old = made.get(color);
  if (old) return old.src;
  const c = document.createElement('canvas');
  c.width = source!.naturalWidth;
  c.height = source!.naturalHeight;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(source!, 0, 0);
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  // Mnożenie zamalowało też przezroczyste tło: zostaje tylko kształt gwiazdki.
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(source!, 0, 0);
  const img = new Image();
  img.src = c.toDataURL();
  void img.decode().catch(() => {});
  made.set(color, img);
  return img.src;
}

/** Ustawia kolor Ultra (`--ultra`) i gwiazdkę w tym kolorze (`--ultra-star`); bez obrazka zostaje złota. */
export function setUltraColor(els: HTMLElement[], color: string): void {
  for (const el of els) el.style.setProperty('--ultra', color);
  const put = () => {
    for (const el of els) if (el.style.getPropertyValue('--ultra') === color) el.style.setProperty('--ultra-star', `url(${paint(color)})`);
  };
  if (source?.complete && source.naturalWidth) put();
  else void ready.then((ok) => ok && put());
}

/** To samo jako styl w HTML-u (wiersz wyników wspólnej gry). */
export function ultraStyle(color: string): string {
  return `--ultra:${color}` + (source?.complete && source.naturalWidth ? `;--ultra-star:url(${paint(color)})` : '');
}
