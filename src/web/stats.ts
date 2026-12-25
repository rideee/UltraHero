// Strona /stats (autor 2026-12-10): publiczne statystyki serwera, najlepsze wyniki, gracze i wykresy.
// Nie ma tu niczego, czego nie widać w grze (bez sesji, ustawień, nieudanych logowań).
// SPDX-License-Identifier: GPL-3.0-or-later

import { BAND_COLORS, bandSvg } from '../bandLogo';
import { busSvg, busTier } from '../ui/busArt';
import { plainMods } from '../game/ruleset';
import { medal, tierOf } from '../achIcons';
import { bannerHtml, framed, nickTitle, pageLook, paintNickOf, setNickLooks } from '../nickLook';
import { DIFF, INSTR, MODE, VERSION, ago, api, date, dateTime, esc, header, lang, num, pct, setLang, stars, tile, tr, playIconsWeb, modsWeb, tableWeb } from './common';
import { ACHIEVEMENTS, goalOf } from '../../server/progress.mjs';
import { setLanguage, t as tGame, type TKey } from '../i18n';
import { bindShop, loadShop, mountShop, shopHtml, stopShop, takeShopReturn, openShopKind } from './shop';
import { avatarHtml, bindMe, loadMe, loggedIn, me, meHtml } from './myProfile';
import { ucIcon } from '../ui/icons';
import { tourIcon } from '../ui/playIcons';
import { tourVenue } from '../game/campaignStory';
import { CALIB_MIN_HITS, CALIB_MIN_SHIFT } from '../game/analysis';
import { SERIES, bindTips, columns, hbars } from './charts';
import { dayBars, type Player, type PublicCampaign, type PublicCampaignDetail, type UltcoinRank, type PlayerPage, type PlayerScore, type Score, type ScoreTour, type Stats } from './stats-shared';

const root = document.getElementById('root')!;
let data: Stats | null = null;
let sortKey: keyof Player = 'total';
let sortAsc = false;
let boardKey: string | null = null;
let boardQuery = '';
/** Rozwinięte sekcje wyniku w tabeli najlepszych wyników (klucz partii + data). */
let openSecs: string | null = null;

/** Nazwa sekcji albo „część n” (utwory bez sekcji: kawałki ~20 s). */
const secName = (s: { name: string | null }, i: number): string => (s.name ? s.name.charAt(0).toUpperCase() + s.name.slice(1) : tr(`Część ${i + 1}`, `Part ${i + 1}`));
const secPct = (s: { hit: number; total: number }): number => (s.total ? Math.floor((s.hit / s.total) * 100) : 100);

/** Pasek sekcji: komórka na sekcję, jasność rośnie z procentem trafień (jeden odcień), podpowiedź z liczbami. */
function secStrip(list: NonNullable<Score['sections']>): string {
  return `<span class="sec-strip">${list
    .map((s, i) => {
      const p = secPct(s);
      return `<i class="hit" style="--p:${p / 100}" data-tip="${esc(`${secName(s, i)}: ${p}% (${s.hit}/${s.total})`)}"></i>`;
    })
    .join('')}</span>`;
}

/** Szczegóły sekcji pod wierszem: nazwa, pasek, procent, pudła; najsłabsza wyróżniona. */
function secDetail(list: NonNullable<Score['sections']>): string {
  let weak = -1;
  list.forEach((s, i) => {
    if (s.total && s.hit < s.total && (weak < 0 || s.hit / s.total < list[weak]!.hit / list[weak]!.total)) weak = i;
  });
  return `<div class="sec-detail">${list
    .map((s, i) => {
      const p = secPct(s);
      const miss = s.total - s.hit;
      return `<div class="sec-row${i === weak ? ' weak' : ''}"><span class="sec-name">${esc(secName(s, i))}${i === weak ? ` <em>${tr('najsłabsza', 'weakest')}</em>` : ''}</span>
        <span class="sec-bar"><i style="width:${p}%"></i></span><span class="n">${p}%</span><span class="n muted">${s.hit}/${s.total}</span>
        <span class="n miss">${miss ? tr(`${miss} pudeł`, `${miss} misses`) : ''}</span></div>`;
    })
    .join('')}</div>`;
}
let live = false;

/**
 * Szczegóły wyniku (autor 2026-12-17, 0.4.23, jak okno pod Enterem w najlepszych wynikach w grze): klik w wiersz
 * Wyników albo Najlepszych wyników otwiera okno ze wszystkim, co zapisujemy przy wyniku.
 */
interface DetailData {
  score: number;
  stars: number;
  rank: string;
  accuracy?: number | null;
  maxCombo?: number | null;
  date: number;
  device?: 'keyboard' | 'gamepad' | 'guitar';
  strum?: boolean;
  mods?: string;
  nick: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  sections?: Score['sections'];
  analysis?: Score['analysis'];
  /** Miejsce w tabeli partii (tylko z Najlepszych wyników). */
  place?: number;
  tour?: ScoreTour;
}
/** Dane wierszy z bieżącego widoku (klucz = `data-detail`). */
const details = new Map<string, DetailData>();
let detailSeq = 0;
function detailAttr(d: DetailData): string {
  const id = String(++detailSeq);
  details.set(id, d);
  return ` data-detail="${id}"`;
}

function deviceName(d?: string): string {
  return d === 'guitar' ? tr('Gitara', 'Guitar') : d === 'gamepad' ? tr('Pad', 'Gamepad') : tr('Klawiatura', 'Keyboard');
}

const AN_TYPES: [keyof NonNullable<Score['analysis']>['types'], string, string][] = [
  ['single', 'Pojedyncze', 'Single'],
  ['chord', 'Akordy', 'Chords'],
  ['open', 'Open', 'Open'],
  ['strum', 'Strum', 'Strum'],
  ['hopo', 'HOPO', 'HOPO'],
  ['tap', 'Tapy', 'Taps'],
  ['sustain', 'Sustainy', 'Sustains'],
];
const LANE_NAMES: [string, string][] = [
  ['Zielony', 'Green'],
  ['Czerwony', 'Red'],
  ['Żółty', 'Yellow'],
  ['Niebieski', 'Blue'],
  ['Pomarańczowy', 'Orange'],
  ['Open', 'Open'],
];
const pctOf = (hit: number, total: number) => (total ? Math.floor((hit / total) * 100) : 100);
const barCls = (p: number) => (p === 100 ? 'full' : p >= 90 ? 'great' : p >= 70 ? 'good' : 'low');
const msTxt = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v))} ms`;

/** Karta z informacją o kalibracji (autor 2026-12-17, 0.4.26): czy gracz stale trafia za wcześnie / za późno. */
function calibCard(a: NonNullable<Score['analysis']>): string {
  if (a.hits < CALIB_MIN_HITS)
    return `<div class="dt-calib info"><b>${tr('Kalibracja', 'Calibration')}</b><span>${tr(
      `Za mało trafień (${a.hits}), żeby ocenić kalibrację.`,
      `Too few hits (${a.hits}) to judge the calibration.`,
    )}</span></div>`;
  if (Math.abs(a.median) < CALIB_MIN_SHIFT)
    return `<div class="dt-calib ok"><b>${tr('Kalibracja w porządku', 'Calibration is fine')}</b><span>${tr(
      `Mediana trafień ${msTxt(a.median)}. Między utworami różnice do ±${CALIB_MIN_SHIFT} ms są normalne.`,
      `Median hit ${msTxt(a.median)}. Differences of up to ±${CALIB_MIN_SHIFT} ms between songs are normal.`,
    )}</span></div>`;
  const early = a.median < 0;
  return `<div class="dt-calib warn"><b>${tr('Warto poprawić kalibrację', 'Calibration may need a change')}</b><span>${tr(
    `Gracz trafia średnio ${Math.abs(Math.round(a.median))} ms ${early ? 'za wcześnie' : 'za późno'}. Jeśli powtarza się to w kilku utworach, zmień KALIBRACJĘ DŹWIĘKU o <b>${msTxt(a.median)}</b> (w grze: ekran wyników → zakładka ANALIZA → Ustaw kalibrację, albo Ustawienia → Kalibracja dźwięku).`,
    `The player hits ${Math.abs(Math.round(a.median))} ms too ${early ? 'early' : 'late'} on average. If this repeats in several songs, change the AUDIO CALIBRATION by <b>${msTxt(a.median)}</b> (in the game: results screen → ANALYSIS tab → Set calibration, or Settings → Audio calibration).`,
  )}</span></div>`;
}

/** Wyczucie czasu: liczby i histogram. */
function timingCard(a: NonNullable<Score['analysis']>): string {
  const side = Math.abs(a.median) < CALIB_MIN_SHIFT ? ['on', tr('w punkt', 'on time')] : a.median > 0 ? ['l', tr('za późno', 'too late')] : ['e', tr('za wcześnie', 'too early')];
  const peak = Math.max(1, ...a.hist);
  const mid = a.hist.length / 2;
  const hist = a.hist
    .map((n, i) => {
      const from = -150 + i * 10;
      return `<i class="${i < mid ? 'e' : 'l'}${Math.abs(i - mid + 0.5) < 1.6 ? ' c' : ''}" style="height:${n ? Math.max(3, Math.round((n / peak) * 100)) : 0}%" title="${esc(`${from}…${from + 10} ms: ${n}`)}"></i>`;
    })
    .join('');
  const onTime = a.hits - a.early - a.late;
  const share = (n: number) => `${a.hits ? Math.round((n / a.hits) * 100) : 0}%`;
  return `<section class="dt-card"><h4>${tr('Wyczucie czasu', 'Timing')}<span class="dt-side ${side[0]}">${esc(side[1]!)}</span></h4>
    <div class="dt-timing">
      <div class="dt-big e"><span>${tr('za wcześnie', 'early')}</span><b>${num(a.early)}</b><em>${share(a.early)}</em></div>
      <div class="dt-big c"><span>${tr('w punkt', 'on time')}</span><b>${num(onTime)}</b><em>${share(onTime)}</em></div>
      <div class="dt-big l"><span>${tr('za późno', 'late')}</span><b>${num(a.late)}</b><em>${share(a.late)}</em></div>
      <div class="dt-big"><span>${tr('mediana', 'median')}</span><b>${esc(msTxt(a.median))}</b><em>${tr('średnio', 'mean')} ${esc(msTxt(a.mean))}</em></div>
    </div>
    <div class="an-hist">${hist}</div><div class="an-axis"><span>−150 ms · ${tr('za wcześnie', 'early')}</span><span>0</span><span>${tr('za późno', 'late')} · +150 ms</span></div></section>`;
}

/** Progi i rodzaje nut. */
function notesCard(a: NonNullable<Score['analysis']>): string {
  const lanes = a.lanes.hit
    .map((hit, l) => ({ hit, miss: a.lanes.miss[l] ?? 0, l }))
    .filter((x) => x.l < 5 || x.hit + x.miss > 0)
    .map((x) => {
      const total = x.hit + x.miss;
      const p = pctOf(x.hit, total);
      return `<div class="dt-lane l${x.l}${total ? '' : ' none'}"><span class="dt-lname">${esc(tr(...LANE_NAMES[x.l]!))}</span><b class="${x.miss ? 'miss' : ''}">${num(x.miss)}</b><em>${tr('pudeł', 'misses')} · ${num(total)} ${tr('nut', 'notes')}</em><span class="dt-lbar"><i style="width:${p}%"></i></span></div>`;
    })
    .join('');
  const types = AN_TYPES.filter(([k]) => a.types[k])
    .map(([k, pl, en]) => {
      const [hit, total] = a.types[k]!;
      const p = pctOf(hit, total);
      return `<div class="dt-type"><span>${esc(tr(pl, en))}</span><span class="dt-tbar ${barCls(p)}"><i style="width:${p}%"></i></span><b>${p}%</b><em>${hit}/${total}</em><em class="miss">${total - hit ? tr(`${total - hit} pudeł`, `${total - hit} missed`) : ''}</em></div>`;
    })
    .join('');
  return `<section class="dt-card"><h4>${tr('Pudła na progach', 'Misses per fret')}<span class="dt-over">overstrum <b>${num(a.overstrum)}</b></span></h4><div class="dt-lanes">${lanes}</div>
    <h4 class="dt-h2">${tr('Rodzaje nut', 'Note types')}</h4><div class="dt-types">${types}</div></section>`;
}

/** „Etap 3 z 8” albo nazwa występu między etapami. */
function tourStage(c: ScoreTour): string {
  if (c.songStage == null) return '';
  if (c.gig) {
    setLanguage(lang);
    const name = tGame(`gig.k.${c.gig}` as TKey);
    return c.gig === 'finale' ? name : `${name} (${tr(`po etapie ${c.songStage + 1}`, `after stage ${c.songStage + 1}`)})`;
  }
  return tr(`Etap ${c.songStage + 1} z ${c.stages}`, `Stage ${c.songStage + 1} of ${c.stages}`);
}

/** Bus przy wyniku z trasy koncertowej (autor 2026-12-18, 0.4.64); nazwa i etap w podpowiedzi. */
function tourMark(c?: ScoreTour): string {
  if (!c) return '';
  const tip = c.deleted ? tr('Trasa koncertowa (usunięta)', 'Concert tour (deleted)') : [`${tr('Trasa koncertowa', 'Concert tour')}: ${c.name}`, tourStage(c)].filter(Boolean).join(' · ');
  return ` <span class="play-icons tour-mark" role="img" aria-label="${esc(tip)}" title="${esc(tip)}">${tourIcon()}</span>`;
}

/** Trasa w szczegółach wyniku: nazwa, etap, miejsce i stan całej kampanii na teraz. */
function tourCard(c: ScoreTour): string {
  const head = (name: string, state: string) =>
    `<header><span class="play-icons">${tourIcon()}</span><div><span>${tr('Trasa koncertowa', 'Concert tour')}</span><b>${name}</b></div>${state}</header>`;
  if (c.deleted) return `<section class="dt-card dt-tour">${head(tr('Trasa usunięta', 'Deleted tour'), '')}<p class="faint">${tr('Gracz usunął tę kampanię, został sam wynik.', 'The player deleted this campaign; only the score is left.')}</p></section>`;
  const uc = (n: number) => `<span class="uc-w">${ucIcon}${num(n)}</span>`;
  const cell = (label: string, value: string, sub = '') => `<div><span>${esc(label)}</span><b>${value}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
  const state = c.finished
    ? `<span class="tour-state done">${tr('ukończona', 'finished')} ${esc(date(c.finished))}</span>`
    : `<span class="tour-state">${tr(`w trasie, etap ${c.stage! + 1} z ${c.stages}`, `on tour, stage ${c.stage! + 1} of ${c.stages}`)}</span>`;
  return `<section class="dt-card dt-tour">${head(esc(c.name ?? ''), state)}<div class="tour-cells">
    ${c.songStage != null ? cell(tr('Ten utwór', 'This song'), esc(tourStage(c)), c.gig ? '' : esc(tourVenue({ seed: c.seed!, stages: c.stages! }, c.songStage, lang))) + cell(tr('Zarobek z tego utworu', 'Earned on this song'), uc(c.songPaid ?? 0)) : cell(tr('Ten utwór', 'This song'), tr('wymieniony na inny', 'swapped for another'))}
    ${cell(tr('Zarobek całej trasy', 'Earned on the tour'), uc(c.ultcoins ?? 0))}
    ${cell(tr('Gwiazdki trasy', 'Tour stars'), `${num(c.stars ?? 0)}<small> / ${num((c.songs ?? 0) * 5)}</small>`)}
    ${cell(tr('Zaliczone utwory', 'Songs cleared'), `${num(c.passed ?? 0)}<small> / ${num(c.songs ?? 0)}</small>`)}
    ${cell(tr('Podejścia', 'Attempts'), num(c.plays ?? 0), `${tr('przegrane', 'failed')}: ${num(c.fails ?? 0)}`)}
    ${cell(tr('Partia trasy', 'Tour part'), `${esc(INSTR(c.instrument ?? ''))} · ${esc(DIFF(c.difficulty ?? ''))}`)}
    ${cell(tr('Początek trasy', 'Tour started'), esc(date(c.created ?? 0)))}
  </div></section>`;
}

function openDetail(d: DetailData): void {
  const secs = d.sections?.length ? d.sections : null;
  const notes = secs ? secs.reduce((a, s) => a + s.total, 0) : null;
  const hit = secs ? secs.reduce((a, s) => a + s.hit, 0) : null;
  const a = d.analysis;
  const chip = (label: string, value: string, cls = '') => `<div class="dt-chip ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`;
  const chips =
    chip(tr('Kiedy', 'When'), esc(dateTime(d.date))) +
    chip(tr('Gracz', 'Player'), nickLink(d.nick), 'nick') +
    chip(tr('Partia', 'Part'), `${esc(INSTR(d.instrument))} · ${esc(DIFF(d.difficulty))}`) +
    chip(tr('Czym', 'Played on'), `${playIconsWeb(d.device, d.strum)} ${esc(deviceName(d.device))}`) +
    chip(tr('Tryb', 'Mode'), esc(d.strum ? tr('Ze strumem', 'Strum') : tr('Bez strumu', 'No strum'))) +
    chip(tr('Modyfikatory', 'Modifiers'), plainMods(d.mods) ? esc(modsWeb(d.mods!)) : `<span class="faint">${tr('brak', 'none')}</span>`, plainMods(d.mods) ? 'mods' : '') +
    chip(tr('Tabela', 'Table'), esc(tableWeb(d.strum, d.mods)) + (d.place ? ` · <span class="gold">#${d.place}</span>` : ''));
  const tile = (label: string, value: string, cls = '') => `<div class="dt-tile ${cls}"><span>${esc(label)}</span><b>${value}</b></div>`;
  const tiles =
    tile(tr('Celność', 'Accuracy'), pct(d.accuracy ?? null), 'acc') +
    tile(tr('Najdłuższe combo', 'Best combo'), d.maxCombo != null ? num(d.maxCombo) : '–') +
    tile(tr('Trafione nuty', 'Notes hit'), hit != null && notes ? `${num(hit)}<small> / ${num(notes)}</small>` : '–') +
    tile(tr('Pudła', 'Misses'), hit != null && notes != null ? num(notes - hit) : '–', hit != null && notes != null && notes - hit > 0 ? 'bad' : '') +
    (a ? tile('Overstrum', num(a.overstrum), a.overstrum ? 'bad' : '') : '');
  const secHtml = secs
    ? `<section class="dt-card dt-secs"><h4>${tr('Sekcje', 'Sections')}<span class="dt-over">${secs.length}</span></h4>${secDetail(secs)}</section>`
    : `<section class="dt-card dt-secs"><h4>${tr('Sekcje', 'Sections')}</h4><p class="faint">${tr('Brak danych o sekcjach (wyniki sprzed wersji 0.3.7).', 'No section data (scores from before version 0.3.7).')}</p></section>`;
  const dlg = document.createElement('dialog');
  dlg.className = 'score-detail';
  dlg.innerHTML =
    `<header class="dt-head"><div class="dt-title"><h3>${esc(d.title)}</h3><div class="dt-artist">${esc(d.artist)}</div></div>` +
    `<div class="dt-score"><span class="dt-rank rank-${esc(d.rank)}">${esc(d.rank)}</span><div><b>${num(d.score)}</b>${stars(Math.min(5, d.stars), 5)}</div></div>` +
    `<button class="dt-x" value="close" title="${tr('Zamknij', 'Close')}">✕</button></header>` +
    `<div class="dt-chips">${chips}</div><div class="dt-tiles">${tiles}</div>` +
    (d.tour ? tourCard(d.tour) : '') +
    (a
      ? calibCard(a) + `<div class="dt-grid">${timingCard(a)}${notesCard(a)}</div>`
      : `<div class="dt-calib info"><b>${tr('Analiza', 'Analysis')}</b><span>${tr('Brak analizy (wyniki sprzed wersji 0.4.24).', 'No analysis (scores from before version 0.4.24).')}</span></div>`) +
    secHtml +
    `<div class="actions"><button class="btn primary" value="close">${tr('Zamknij', 'Close')}</button></div>`;
  document.body.appendChild(dlg);
  const shut = () => {
    if (dlg.open) dlg.close();
    dlg.remove();
  };
  // Esc, klik w tło albo przycisk zamyka (okno znika ze strony).
  dlg.addEventListener('close', shut);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as HTMLElement).closest('button[value="close"]')) shut();
  });
  dlg.showModal();
}

/**
 * Nick jako link do strony gracza (autor 2026-12-18): wszędzie na /stats, gdzie widać nazwę gracza. Tylko profile,
 * które istnieją (lista graczy z `/api/stats`); goście i usunięte profile zostają zwykłym tekstem.
 */
function nickLink(nick: string | null | undefined, plain = (n: string) => esc(n)): string {
  if (!nick) return '';
  const known = data?.players.some((p) => p.nick.toLowerCase() === nick.toLowerCase());
  return known ? `<a class="nick-link" href="#player=${encodeURIComponent(nick)}">${paintNickOf(nick, esc(nick))}</a>` : plain(nick);
}

/** Nick z grafiką profilu, do tabel (autor 2026-12-18, 0.4.67); własna grafika od razu po zmianie. */
function nickCell(nick: string | null | undefined): string {
  if (!nick) return nickLink(nick);
  const mine = loggedIn() && me.look && me.nick.toLowerCase() === nick.toLowerCase();
  const v = mine ? me.look!.avatar : data?.players.find((p) => p.nick === nick)?.avatar;
  return `<span class="nick-cell">${avatarHtml(nick, v, 'tiny')}<span>${nickLink(nick)}</span></span>`;
}

/** Szukanie gracza po nicku w zakładce Gracze (autor 2026-12-18). */
let playerQuery = '';

function playersTable(players: Player[]): string {
  const cols: { k: keyof Player; label: string; n?: boolean }[] = [
    { k: 'nick', label: tr('Gracz', 'Player') },
    { k: 'level', label: tr('Poziom', 'Level'), n: true },
    { k: 'achievements', label: tr('Osiągnięcia', 'Achievements'), n: true },
    { k: 'total', label: tr('Suma rekordów', 'Record total'), n: true },
    { k: 'records', label: tr('Rekordy', 'Records'), n: true },
    { k: 'plays', label: tr('Rozpoczęte', 'Started'), n: true },
    { k: 'finished', label: tr('Ukończone', 'Finished'), n: true },
    { k: 'accuracy', label: tr('Celność', 'Accuracy'), n: true },
    { k: 'stars', label: tr('Gwiazdki', 'Stars'), n: true },
    { k: 'lastPlay', label: tr('Ostatnia gra', 'Last game') },
    { k: 'joined', label: tr('Dołączył(a)', 'Joined') },
  ];
  const q = playerQuery.trim().toLowerCase();
  const sorted = players.filter((p) => !q || p.nick.toLowerCase().includes(q)).sort((a, b) => {
    const va = a[sortKey] ?? -1;
    const vb = b[sortKey] ?? -1;
    const c = typeof va === 'string' ? va.localeCompare(String(vb), 'pl') : (va as number) - (vb as number);
    return sortAsc ? c : -c;
  });
  return `<div class="table-wrap"><table class="compact players-t"><thead><tr><th class="n">#</th>${cols
    .map((c) => `<th class="sortable ${c.n ? 'n' : ''} ${sortKey === c.k ? `sorted ${sortAsc ? 'asc' : ''}` : ''}" data-sort="${c.k}">${esc(c.label)}</th>`)
    .join('')}<th>${tr('Rangi', 'Ranks')}</th></tr></thead><tbody>${sorted
    .map(
      (p, i) => `<tr><td class="n faint">${i + 1}</td><td class="nick">${nickCell(p.nick)}</td>
      <td class="n">${p.level ?? '–'}</td><td class="n">${p.achievements != null ? `${p.achievements}/${ACHIEVEMENTS.length}` : '–'}</td><td class="n">${num(p.total)}</td><td class="n">${num(p.records)}</td>
      <td class="n">${num(p.plays)}</td><td class="n">${num(p.finished)}</td><td class="n">${pct(p.accuracy)}</td><td class="n">${num(p.stars)}</td>
      <td class="muted">${p.lastPlay ? ago(p.lastPlay) : '–'}</td><td class="muted">${date(p.joined)}</td>
      <td>${['S', 'A', 'B', 'C', 'D']
        .filter((r) => p.ranks[r])
        .map((r) => `<span class="rank rank-${r}">${r}</span><span class="faint">×${p.ranks[r]}</span>`)
        .join(' ')}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}

function boardHtml(d: Stats): string {
  const q = boardQuery.trim().toLowerCase();
  const list = d.boards
    .filter((b) => !q || `${b.title} ${b.artist} ${b.best.map((s) => s.nick).join(' ')}`.toLowerCase().includes(q))
    .sort((a, b) => a.title.localeCompare(b.title, 'pl') || a.instrument.localeCompare(b.instrument) || DIFF_ORDER(a.difficulty) - DIFF_ORDER(b.difficulty));
  if (!boardKey || !d.boards.some((b) => b.key === boardKey)) boardKey = list[0]?.key ?? null;
  const cur = d.boards.find((b) => b.key === boardKey);
  const songs = list
    .map((b) => `<button class="${b.key === boardKey ? 'on' : ''}" data-board="${esc(b.key)}"><b>${esc(b.title)}</b><span>${esc(b.artist)} · ${esc(INSTR(b.instrument))} · ${esc(DIFF(b.difficulty))}</span></button>`)
    .join('');
  // Osobne tabele (autor 2026-12-17, 0.4.22): bez strumu, ze strumem i każdy zestaw modyfikatorów, każda z własnymi miejscami.
  const groups = new Map<string, Score[]>();
  for (const s of cur?.best ?? []) {
    const k = `${s.strum ? 1 : 0}|${s.mods ?? ''}`;
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  const order = [...groups.keys()].sort((x, y) => (x.split('|')[1] ? 1 : 0) - (y.split('|')[1] ? 1 : 0) || x.localeCompare(y));
  const head = `<thead><tr><th class="n">#</th><th>${tr('Gracz', 'Player')}</th><th>${tr('Czym', 'Played on')}</th><th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th>
      <th class="n">${tr('Celność', 'Accuracy')}</th><th class="n">${tr('Combo', 'Combo')}</th><th>${tr('Sekcje', 'Sections')}</th><th>${tr('Kiedy', 'When')}</th></tr></thead>`;
  const rowsOf = (list: Score[]) =>
    list
      .map((s, i) => {
        const id = `${cur!.key}|${s.date}|${s.nick}`;
        const open = openSecs === id && !!s.sections?.length;
        const attr = detailAttr({ ...s, title: cur!.title, artist: cur!.artist, instrument: cur!.instrument, difficulty: cur!.difficulty, place: i + 1 });
        return `<tr class="row-link${open ? ' sec-open' : ''}"${attr}><td class="n medal-${i + 1}">${i + 1}</td><td class="nick">${nickCell(s.nick)}</td><td>${playIconsWeb(s.device, s.strum, s.mods)}${tourMark(s.tour)}</td><td class="n">${num(s.score)}</td>
          <td class="nowrap"><span class="rank rank-${esc(s.rank)}">${esc(s.rank)}</span> ${stars(Math.min(5, s.stars), 5)}</td><td class="n">${pct(s.accuracy)}</td>
          <td class="n">${num(s.maxCombo)}</td>
          <td>${s.sections?.length ? `<button class="sec-btn" data-secs="${esc(id)}" title="${tr('Pokaż sekcje', 'Show sections')}">${secStrip(s.sections)}<b>${open ? '▴' : '▾'}</b></button>` : '<span class="faint">–</span>'}</td>
          <td class="muted">${date(s.date)}</td></tr>${open ? `<tr class="sec-tr"><td colspan="9">${secDetail(s.sections!)}</td></tr>` : ''}`;
      })
      .join('');
  const table = cur
    ? `<h3>${esc(cur.title)}</h3><p class="hint">${esc(cur.artist)} · ${esc(INSTR(cur.instrument))} · ${esc(DIFF(cur.difficulty))}</p>` +
      order
        .map((k) => {
          const list = groups.get(k)!;
          return `<h4 class="board-table">${esc(tableWeb(list[0].strum, list[0].mods))}</h4><div class="table-wrap"><table class="compact">${head}<tbody>${rowsOf(list)}</tbody></table></div>`;
        })
        .join('')
    : `<p class="empty">${tr('Brak wyników.', 'No scores yet.')}</p>`;
  return `<div class="board"><div><input type="search" id="board-q" placeholder="${tr('Szukaj utworu lub gracza…', 'Search song or player…')}" value="${esc(boardQuery)}" style="width:100%;margin-bottom:12px">
    <div class="board-songs">${songs || `<p class="empty">${tr('Nic nie pasuje.', 'Nothing matches.')}</p>`}</div></div><div>${table}</div></div>`;
}
const DIFF_ORDER = (d: string): number => ['expert', 'hard', 'medium', 'easy'].indexOf(d);

function coopHtml(d: Stats): string {
  const rows = d.coop
    .flatMap((s) => s.scores.map((sc) => ({ s, sc })))
    .sort((a, b) => b.sc.score - a.sc.score);
  if (!rows.length) return `<p class="empty">${tr('Nikt jeszcze nie grał w kooperacji.', 'No co-op games yet.')}</p>`;
  return `<div class="table-wrap"><table><thead><tr><th>${tr('Utwór', 'Song')}</th><th>${tr('Drużyna', 'Team')}</th><th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Gwiazdki', 'Stars')}</th><th>${tr('Kiedy', 'When')}</th></tr></thead><tbody>${rows
    .map(
      ({ s, sc }) => `<tr><td class="wrap-cell"><b>${esc(s.title)}</b> <span class="muted">${esc(s.artist)}</span></td>
      <td class="wrap-cell">${sc.players.map((p) => `${p.guest ? `<span class="faint">${esc(p.nick)}</span>` : `<b>${nickLink(p.nick)}</b>`} ${playIconsWeb(p.device, p.strum, p.mods)}`).join(', ')}</td>
      <td class="n">${num(sc.score)}</td><td>${stars(Math.min(5, sc.stars), 5)}</td><td class="muted">${date(sc.date)}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}

/** „Teraz gra” w zakładce Gracze: kto, co, czym i od kiedy. */
function nowPlayingHtml(d: Stats): string {
  const list = d.nowPlaying ?? [];
  if (!list.length) return `<p class="empty">${tr('Teraz nikt nie gra.', 'Nobody is playing right now.')}</p>`;
  return `<ul class="feed now">${list
    .map(
      (p) => `<li><div><span class="live-dot"></span>${p.nicks.map((n) => `<b>${nickLink(n)}</b>`).join(', ')} ${p.mode !== 'solo' ? `<span class="pill">${esc(MODE(p.mode))}</span>` : ''}</div>
      <div class="when" title="${esc(new Date(p.since).toLocaleString())}">${tr('od', 'for')} ${since(p.since)}</div>
      <div class="song">${esc(p.title)}${p.artist ? ` – ${esc(p.artist)}` : ''}${
        p.part ? ` <span class="muted">· ${esc(INSTR(p.part))}${p.difficulty ? ` · ${esc(DIFF(p.difficulty))}` : ''}</span>` : ''
      }</div></li>`,
    )
    .join('')}</ul>`;
}
/** Czas gry: „2 min 05 s”. */
function since(t: number): string {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
}

/** Wykres „Gry dziennie” wypełnia kartę w pionie (autor 2026-12-11): wysokość z miejsca w karcie, szerokość z viewBoxa. */
function fitDayChart(): void {
  const box = document.getElementById('day-chart');
  if (!box || !data) return;
  const w = box.clientWidth;
  const h = box.clientHeight;
  if (w < 50 || h < 50) return;
  const W = 640;
  box.innerHTML = columns(dayBars(data.playsPerDay), { aria: tr('Gry dziennie', 'Games per day'), labelEvery: 5, height: Math.max(120, Math.round((W * h) / w)), width: W });
}
window.addEventListener('resize', () => fitDayChart());
// Czas „od …” w „Teraz gra” idzie na bieżąco (zakładka Gracze nie ma pól, więc przerysowanie niczego nie gubi).
setInterval(() => {
  if (tab === 'players' && data?.nowPlaying?.length) render();
}, 10e3);

// Zakładki (autor 2026-12-10): przegląd mieści się na jednym ekranie, reszta osobno; adres #players / #scores.
type Tab = 'overview' | 'players' | 'scores' | 'results' | 'setlists' | 'campaigns' | 'shop';
const TABS: Tab[] = ['overview', 'players', 'scores', 'results', 'setlists', 'campaigns', 'shop'];

// --- Setlisty (autor 2026-12-17, 0.4.32): rozegrane setlisty, ich tabele i każdy przebieg ze szczegółami. ---
interface SetItem {
  id: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
}
interface PlayedSet {
  key: string;
  name: string;
  items: SetItem[];
  author: string;
  plays: number;
  players: number;
  best: number;
  bestNick: string;
  first: number;
  last: number;
}
type SetRes = { score: number; stars: number; rank: string; accuracy: number; maxCombo: number; failed?: undefined } | { failed: true };
interface SetRun {
  nick: string;
  name: string;
  results: SetRes[];
  items: SetItem[];
  score: number;
  stars: number;
  accuracy: number;
  done: number;
  total: number;
  table: string;
  breakS: number;
  duration: number;
  device: 'keyboard' | 'gamepad' | 'guitar';
  date: number;
}
let setlistsData: PlayedSet[] | null = null;
let setQ = '';
let openSet: string | null = null;
let openRun: string | null = null;
const setBoards = new Map<string, SetRun[]>();
async function loadSetlists(): Promise<void> {
  setlistsData = (await api<{ setlists: PlayedSet[] }>(`/api/setlists?q=${encodeURIComponent(setQ)}`)).setlists;
}
const tblStrum = (table: string) => table.startsWith('strum');
const tblMods = (table: string) => table.split('|')[1] ?? '';
const clock = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function setRunHtml(r: SetRun, id: string): string {
  const open = openRun === id;
  const strip = r.results
    .map((x, i) => `<span class="sl-dot ${x.failed ? 'fail' : `rank-${esc(x.rank)}`}" title="${esc(r.items[i]?.title ?? '')}: ${x.failed ? tr('przegrana', 'failed') : `${num(x.score)} (${esc(x.rank)})`}"></span>`)
    .join('');
  const detail = open
    ? `<tr class="sec-tr"><td colspan="9"><table class="compact sl-songs"><thead><tr><th>#</th><th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th><th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th class="n">${tr('Celność', 'Accuracy')}</th><th class="n">Combo</th></tr></thead><tbody>${r.items
        .map((it, i) => {
          const x = r.results[i];
          const cells = !x || x.failed
            ? `<td colspan="4" class="miss">${tr('Przegrana / pominięty', 'Failed / skipped')}</td>`
            : `<td class="n">${num(x.score)}</td><td><span class="rank rank-${esc(x.rank)}">${esc(x.rank)}</span> ${stars(Math.min(5, x.stars))}</td><td class="n">${pct(x.accuracy)}</td><td class="n">${num(x.maxCombo)}</td>`;
          return `<tr><td class="muted">${i + 1}</td><td><b>${esc(it.title)}</b> <span class="muted">${esc(it.artist)}</span></td><td class="muted">${esc(INSTR(it.instrument))} · ${esc(DIFF(it.difficulty))}</td>${cells}</tr>`;
        })
        .join('')}</tbody></table></td></tr>`
    : '';
  return `<tr class="row-link${open ? ' sec-open' : ''}" data-setrun="${esc(id)}"><td class="muted two">${esc(new Date(r.date).toLocaleDateString())}<br>${esc(new Date(r.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</td>
    <td class="nick">${nickCell(r.nick)}</td><td class="n gold">${num(r.score)}</td><td class="n">${r.done}/${r.total}</td><td>${stars(Math.min(5, Math.round(r.stars / Math.max(1, r.total))))} <span class="muted">${num(r.stars)}</span></td>
    <td class="n">${pct(r.accuracy)}</td><td class="n">${clock(r.duration)}<br><span class="muted">${r.breakS ? `${r.breakS} s` : tr('bez przerw', 'no breaks')}</span></td><td>${playIconsWeb(r.device, tblStrum(r.table), tblMods(r.table))}</td><td class="sl-strip">${strip}</td></tr>${detail}`;
}

function setlistsHtml(): string {
  const list = setlistsData;
  const rows = list?.length
    ? list
        .map((s) => {
          const open = openSet === s.key;
          const board = setBoards.get(s.key);
          let detail = '';
          if (open) {
            const songs = `<ol class="sl-items">${s.items.map((i) => `<li><b>${esc(i.title)}</b> <span class="muted">${esc(i.artist)} · ${esc(INSTR(i.instrument))} · ${esc(DIFF(i.difficulty))}</span></li>`).join('')}</ol>`;
            let boards = `<p class="muted">${tr('Wczytywanie…', 'Loading…')}</p>`;
            if (board) {
              const tables = new Map<string, SetRun[]>();
              for (const r of board) tables.set(r.table, [...(tables.get(r.table) ?? []), r]);
              boards = [...tables.entries()]
                .map(
                  ([tb, runs]) =>
                    `<h4 class="board-table">${esc(tableWeb(tblStrum(tb), tblMods(tb)))}</h4><div class="table-wrap"><table class="compact"><thead><tr><th>${tr('Kiedy', 'When')}</th><th>${tr('Gracz', 'Player')}</th><th class="n">${tr('Suma', 'Total')}</th><th class="n">${tr('Ukończone', 'Finished')}</th><th>${tr('Gwiazdki', 'Stars')}</th><th class="n">${tr('Celność', 'Accuracy')}</th><th class="n">${tr('Czas', 'Time')}</th><th>${tr('Czym', 'Played with')}</th><th>${tr('Utwory', 'Songs')}</th></tr></thead><tbody>${runs
                      .map((r, i) => setRunHtml(r, `${s.key}|${tb}|${i}`))
                      .join('')}</tbody></table></div>`,
                )
                .join('');
            }
            detail = `<tr class="sec-tr"><td colspan="7"><div class="sl-detail"><div><h4>${tr('Utwory', 'Songs')}</h4>${songs}</div><div>${boards}</div></div></td></tr>`;
          }
          return `<tr class="row-link${open ? ' sec-open' : ''}" data-setlist="${esc(s.key)}"><td><b>${esc(s.name)}</b><br><span class="muted">${s.items.length} ${tr('utw.', 'songs')}</span></td><td class="nick">${nickCell(s.author)}</td>
            <td class="n">${num(s.plays)}</td><td class="n">${num(s.players)}</td><td class="n gold">${num(s.best)}<br><span class="muted">${esc(s.bestNick)}</span></td>
            <td class="muted two">${esc(ago(s.last))}</td><td class="muted">${esc(date(s.first))}</td></tr>${detail}`;
        })
        .join('')
    : `<tr><td colspan="7" class="empty">${list ? tr('Nikt jeszcze nie zagrał setlisty.', 'Nobody has played a setlist yet.') : tr('Wczytywanie…', 'Loading…')}</td></tr>`;
  return `<form class="toolbar" id="setlist-f"><input type="search" name="q" value="${esc(setQ)}" placeholder="${tr('Szukaj: nazwa, autor, utwór…', 'Search: name, author, song…')}" style="min-width:420px">
      <button class="btn primary" type="submit">${tr('Szukaj', 'Search')}</button></form>
    <div class="table-wrap"><table class="compact"><thead><tr><th>${tr('Setlista', 'Setlist')}</th><th>${tr('Autor', 'Author')}</th><th class="n">${tr('Przebiegi', 'Runs')}</th><th class="n">${tr('Graczy', 'Players')}</th><th class="n">${tr('Rekord', 'Record')}</th><th>${tr('Ostatnio', 'Last played')}</th><th>${tr('Pierwszy raz', 'First played')}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

// --- Kampanie (0.4.66, docs/kampania.md krok 5): ranking Ultcoinów, trasy graczy i ich szczegóły. ---
let campaignsData: { campaigns: PublicCampaign[]; players: UltcoinRank[] } | null = null;
let openCamp: string | null = null;
const campDetails = new Map<string, PublicCampaignDetail>();
async function loadCampaigns(): Promise<void> {
  campaignsData = await api<{ campaigns: PublicCampaign[]; players: UltcoinRank[] }>('/api/stats/campaigns');
}
const campKey = (c: PublicCampaign) => `${c.created}|${c.nick}`;
const ucWeb = (n: number) => `<span class="uc-w">${ucIcon}${num(n)}</span>`;

async function loadCampaign(key: string): Promise<void> {
  const i = key.indexOf('|');
  campDetails.set(key, await api<PublicCampaignDetail>(`/api/stats/campaign?${new URLSearchParams({ nick: key.slice(i + 1), created: key.slice(0, i) })}`));
}

/** Rozwinięta trasa: liczby, skąd pieniądze, etapy z utworami i występy. */
function campDetailHtml(c: PublicCampaign): string {
  const d = campDetails.get(campKey(c));
  if (!d) return `<p class="muted">${tr('Wczytywanie…', 'Loading…')}</p>`;
  setLanguage(lang);
  const s = d.stats;
  const cell = (label: string, value: string) => `<div><span>${esc(label)}</span><b>${value}</b></div>`;
  const m = s.money;
  const cells = [
    cell(tr('Suma wyników', 'Total score'), num(s.score)),
    cell(tr('Średnia celność', 'Average accuracy'), pct(s.accuracy)),
    cell(tr('Najdłuższe combo', 'Best combo'), num(s.combo)),
    cell(tr('Pełne combo', 'Full combos'), num(s.fullCombos)),
    cell(tr('Podejścia', 'Attempts'), `${num(s.plays)}<small> · ${tr('przegrane', 'failed')}: ${num(s.fails)}</small>`),
    cell(tr('Czas gry', 'Play time'), hours(s.seconds)),
    cell(tr('Publiczność', 'Crowd mood'), s.crowd == null ? '–' : `${Math.round(s.crowd * 100)}%`),
    cell(tr('Pokonani rywale', 'Rivals beaten'), num(s.rivals)),
    cell(tr('Zarobek z utworów', 'Earned on songs'), ucWeb(m.songs)),
    cell(tr('Od sponsorów', 'From sponsors'), ucWeb(m.sponsors)),
    cell(tr('Za rywali', 'From rivals'), ucWeb(m.rivals)),
    cell(tr('Z występów', 'From events'), ucWeb(m.gigs)),
  ].join('');
  const last = c.finished ? c.stages - 1 : c.stage;
  const stages = Array.from({ length: last + 1 }, (_, i) => {
    const songs = d.songs.filter((x) => x.stage === i);
    const gigs = d.gigs.filter((g) => Math.min(g.stage, c.stages - 1) === i);
    const st = s.stages[i]!;
    return `<div class="tour-stage"><h4>${i + 1}. ${esc(tourVenue(c, i, lang))}<span>★ ${st.stars}/${st.songs * 5} · ${ucWeb(st.paid)}</span></h4><ul>${songs
      .map(
        (x) =>
          `<li class="${x.passed ? '' : 'todo'}"><span class="ts-n"><b>${esc(x.title)}</b> <span class="muted">${esc(x.artist)}</span></span>${x.passed ? `<span class="ts-r">${stars(x.stars, 5)}<span class="n">${num(x.score)}</span></span>` : `<span class="faint">${x.plays ? tr('niezaliczony', 'not cleared') : tr('nie grany', 'not played')}</span>`}</li>`,
      )
      .join('')}${gigs
      .map((g) => `<li class="gig"><span class="ts-n"><b>${esc(g.title)}</b> <span class="muted">${esc(tGame(`gig.k.${g.kind}` as TKey))}</span></span><span class="ts-r">${g.state === 'accepted' ? tr('przyjęty', 'accepted') : g.state === 'lost' ? tr('przegrany', 'lost') : stars(g.stars, 5)}${g.paid ? ucWeb(g.paid) : ''}</span></li>`)
      .join('')}</ul></div>`;
  }).join('');
  return `<div class="tour-cells">${cells}</div><div class="tour-stages">${stages}</div>`;
}

function campaignsTable(list: PublicCampaign[], who: boolean): string {
  const span = who ? 8 : 7;
  return `<div class="table-wrap"><table class="compact"><thead><tr><th>${tr('Trasa', 'Tour')}</th>${who ? `<th>${tr('Gracz', 'Player')}</th>` : ''}<th>${tr('Partia', 'Part')}</th><th>${tr('Postęp', 'Progress')}</th>
    <th class="n">${tr('Gwiazdki', 'Stars')}</th><th class="n">${tr('Utwory', 'Songs')}</th><th class="n">${tr('Zarobek', 'Earned')}</th><th>${tr('Ostatnia gra', 'Last game')}</th></tr></thead><tbody>${list
    .map((c) => {
      const key = campKey(c);
      const open = openCamp === key;
      const at = c.finished ? c.stages : c.stage;
      return `<tr class="row-link${open ? ' sec-open' : ''}" data-camp="${esc(key)}"><td><b>${esc(c.name)}</b></td>${who ? `<td class="nick">${nickCell(c.nick)}</td>` : ''}<td class="muted">${esc(INSTR(c.instrument))} · ${esc(DIFF(c.difficulty))}</td>
        <td><span class="tour-prog" role="img" aria-label="${at}/${c.stages}">${Array.from({ length: c.stages }, (_, i) => `<i class="${i < at ? 'on' : ''}"></i>`).join('')}</span> <span class="muted">${c.finished ? tr('ukończona', 'finished') : tr(`etap ${c.stage + 1} z ${c.stages}`, `stage ${c.stage + 1} of ${c.stages}`)}</span></td>
        <td class="n">${num(c.stars)} / ${num(c.songs * 5)}</td><td class="n">${num(c.passed)} / ${num(c.songs)}</td><td class="n">${ucWeb(c.ultcoins)}</td><td class="muted">${esc(ago(c.lastPlay))}</td></tr>${
          open ? `<tr class="sec-tr"><td colspan="${span}">${campDetailHtml(c)}</td></tr>` : ''
        }`;
    })
    .join('')}</tbody></table></div>`;
}

function campaignsHtml(): string {
  const d = campaignsData;
  if (!d) return `<section class="card"><p class="muted">${tr('Wczytywanie…', 'Loading…')}</p></section>`;
  const rank = d.players.length
    ? `<div class="table-wrap"><table class="compact"><thead><tr><th class="n">#</th><th>${tr('Gracz', 'Player')}</th><th class="n">${tr('Zarobił(a) łącznie', 'Earned in total')}</th><th class="n">${tr('Na koncie', 'Balance')}</th><th class="n">${tr('Kampanie', 'Campaigns')}</th><th class="n">${tr('Ukończone', 'Finished')}</th></tr></thead><tbody>${d.players
        .map((p, i) => `<tr><td class="n medal-${i + 1}">${i + 1}</td><td class="nick">${nickCell(p.nick)}</td><td class="n">${ucWeb(p.earned)}</td><td class="n">${ucWeb(p.bank)}</td><td class="n">${num(p.campaigns)}</td><td class="n">${num(p.finished)}</td></tr>`)
        .join('')}</tbody></table></div>`
    : `<p class="empty">${tr('Nikt jeszcze nic nie zarobił.', 'Nobody has earned anything yet.')}</p>`;
  return `<section class="card"><h2>${tr('Ranking Ultcoinów', 'Ultcoin ranking')}</h2><p class="hint">${tr('Zarobek ze wszystkich kampanii gracza', "Earnings from all of a player's campaigns")}</p>${rank}</section>
  <section class="card"><h2>${tr('Trasy koncertowe', 'Concert tours')}</h2><p class="hint">${tr('Kampanie graczy, ostatnio grane na górze; kliknij trasę, żeby zobaczyć liczby, etapy i utwory', "Players' campaigns, last played first; click a tour for its numbers, stages and songs")}</p>${
    d.campaigns.length ? campaignsTable(d.campaigns, true) : `<p class="empty">${tr('Nikt jeszcze nie ruszył w trasę.', 'Nobody is on tour yet.')}</p>`
  }</section>`;
}

/** Zakładka Wyniki (autor 2026-12-16): wszystkie zapisane wyniki, najnowsze na górze, strony po 25. */
interface ResultRow {
  score: number;
  stars: number;
  rank: string;
  accuracy: number;
  date: number;
  device?: 'keyboard' | 'gamepad' | 'guitar';
  strum?: boolean;
  mods?: string;
  nick: string;
  title: string;
  artist: string;
  instrument: string;
  difficulty: string;
  maxCombo?: number;
  sections?: Score['sections'];
  analysis?: Score['analysis'];
  tour?: ScoreTour;
}
interface ResultPage {
  entries: ResultRow[];
  page: number;
  pages: number;
  total: number;
}
const resultF = { q: '', page: 0 };
let results: ResultPage | null = null;
async function loadResults(): Promise<void> {
  results = await api<ResultPage>(`/api/stats/scores?${new URLSearchParams({ page: String(resultF.page), q: resultF.q, size: '25' })}`);
}

/** Strony: pierwsza, poprzednia, numery wokół bieżącej, następna, ostatnia. */
function pagerHtml(d: ResultPage): string {
  if (d.pages <= 1) return `<div class="pager">${tr('Wyników', 'Scores')}: ${num(d.total)}</div>`;
  const btn = (p: number, label: string, on = false, off = false) =>
    `<button class="btn small${on ? ' primary' : ''}" data-rpage="${p}" ${off ? 'disabled' : ''}>${label}</button>`;
  const from = Math.max(0, d.page - 3);
  const to = Math.min(d.pages - 1, d.page + 3);
  let nums = '';
  if (from > 0) nums += btn(0, '1') + (from > 1 ? '<span class="muted">…</span>' : '');
  for (let p = from; p <= to; p++) nums += btn(p, String(p + 1), p === d.page);
  if (to < d.pages - 1) nums += (to < d.pages - 2 ? '<span class="muted">…</span>' : '') + btn(d.pages - 1, String(d.pages));
  return `<div class="pager">${btn(d.page - 1, '←', false, d.page <= 0)}${nums}${btn(d.page + 1, '→', false, d.page >= d.pages - 1)}
    <span class="muted">${tr('wyników', 'scores')}: ${num(d.total)}</span></div>`;
}

/** Ostatnio grane na Przeglądzie (autor 2026-12-18, 0.4.57): kilka ostatnich wyników w układzie zakładki Wyniki, w jednej linii. */
function recentHtml(list: ResultRow[]): string {
  if (!list.length) return `<p class="empty">${tr('Jeszcze nikt nie grał.', 'Nobody has played yet.')}</p>`;
  return `<div class="table-wrap"><table class="compact recent-t"><thead><tr><th>${tr('Kiedy', 'When')}</th><th>${tr('Gracz', 'Player')}</th><th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th>
    <th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th class="n">${tr('Celność', 'Accuracy')}</th></tr></thead><tbody>${list
    .map(
      (s) => `<tr class="row-link"${detailAttr(s)}><td class="muted nowrap" title="${esc(dateTime(s.date))}">${ago(s.date)}</td><td class="nick">${nickCell(s.nick)}</td>
      <td><b>${esc(s.title)}</b> <span class="muted">${esc(s.artist)}</span>${tourMark(s.tour)}</td><td class="muted">${esc(INSTR(s.instrument))} · ${esc(DIFF(s.difficulty))} ${playIconsWeb(s.device, s.strum, s.mods)}</td>
      <td class="n">${num(s.score)}</td><td class="nowrap"><span class="rank rank-${esc(s.rank)}">${esc(s.rank)}</span> ${stars(Math.min(5, s.stars))}</td><td class="n">${pct(s.accuracy)}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}

function resultsHtml(): string {
  const d = results;
  // Pudła i sekcje jak w Najlepszych wynikach (autor 2026-12-16); wyniki sprzed 0.3.7 nie mają sekcji.
  const rows = d?.entries.length
    ? d.entries
        .map((s) => {
          const id = `r|${s.date}|${s.nick}|${s.title}`;
          const secs = s.sections?.length ? s.sections : null;
          const open = openSecs === id && !!secs;
          const misses = secs ? secs.reduce((a, x) => a + Math.max(0, x.total - x.hit), 0) : null;
          // Kolumny ściśnięte, żeby tabela mieściła się bez przewijania w poziomie (autor 2026-12-16, 0.3.39):
          // data i godzina w dwóch liniach, partia z ikonkami „czym”, ranga z gwiazdkami.
          const when = new Date(s.date);
          return `<tr class="row-link${open ? ' sec-open' : ''}"${detailAttr(s)}><td class="muted two">${esc(when.toLocaleDateString())}<br>${esc(when.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</td><td class="nick">${nickCell(s.nick)}</td>
      <td class="wrap-cell"><b>${esc(s.title)}</b> <span class="muted">${esc(s.artist)}</span>${tourMark(s.tour)}</td><td class="muted two">${esc(INSTR(s.instrument))} · ${esc(DIFF(s.difficulty))}<br>${playIconsWeb(s.device, s.strum, s.mods)}</td>
      <td class="n">${num(s.score)}</td><td class="two"><span class="rank rank-${esc(s.rank)}">${esc(s.rank)}</span><br>${stars(Math.min(5, s.stars))}</td>
      <td class="n">${pct(s.accuracy)}</td><td class="n">${s.maxCombo != null ? num(s.maxCombo) : '–'}</td>
      <td class="n${misses ? ' miss' : ''}">${misses == null ? '<span class="faint">–</span>' : num(misses)}</td>
      <td>${secs ? `<button class="sec-btn" data-secs="${esc(id)}" title="${tr('Pokaż sekcje', 'Show sections')}">${secStrip(secs)}<b>${open ? '▴' : '▾'}</b></button>` : '<span class="faint">–</span>'}</td></tr>${
        open ? `<tr class="sec-tr"><td colspan="10">${secDetail(secs!)}</td></tr>` : ''
      }`;
        })
        .join('')
    : `<tr><td colspan="10" class="empty">${d ? tr('Brak wyników.', 'No scores.') : tr('Wczytywanie…', 'Loading…')}</td></tr>`;
  return `${d ? pagerHtml(d) : ''}
    <div class="table-wrap"><table class="compact"><thead><tr><th>${tr('Kiedy', 'When')}</th><th>${tr('Gracz', 'Player')}</th><th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th>
      <th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th class="n">${tr('Celność', 'Accuracy')}</th>
      <th class="n">${tr('Combo', 'Combo')}</th><th class="n">${tr('Pudła', 'Misses')}</th><th>${tr('Sekcje', 'Sections')}</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${d ? pagerHtml(d) : ''}`;
}
let tab: Tab = TABS.includes(location.hash.slice(1) as Tab) ? (location.hash.slice(1) as Tab) : 'overview';

// --- Strona gracza (0.4.43, plan 0.5 krok 6): #player=<nick> ------------------------------------------
const playerOfHash = (): string | null => (location.hash.startsWith('#player=') ? decodeURIComponent(location.hash.slice(8)) : null);
let playerNick = playerOfHash();
/** Strona „Mój profil” (0.4.45): `#me`; bez zalogowania formularz logowania. */
let meView = location.hash === '#me';
let playerData: PlayerPage | null = null;
let playerMissing = false;
if (playerNick) tab = 'players';

async function loadPlayer(nick: string): Promise<void> {
  playerData = null;
  playerMissing = false;
  try {
    playerData = await api<PlayerPage>(`/api/stats/player?nick=${encodeURIComponent(nick)}`);
  } catch {
    playerMissing = true;
  }
}

const hours = (sec: number): string => (sec >= 3600 ? `${(sec / 3600).toFixed(1)} h` : sec >= 60 || sec === 0 ? `${Math.round(sec / 60)} min` : `${Math.round(sec)} s`);

function playerScoresTable(list: PlayerScore[], when: boolean): string {
  if (!list.length) return `<p class="empty">${tr('Brak wyników.', 'No scores.')}</p>`;
  return `<div class="table-wrap"><table class="compact"><thead><tr>${when ? `<th>${tr('Kiedy', 'When')}</th>` : ''}<th>${tr('Utwór', 'Song')}</th><th>${tr('Partia', 'Part')}</th>
    <th class="n">${tr('Wynik', 'Score')}</th><th>${tr('Ranga', 'Rank')}</th><th class="n">${tr('Celność', 'Accuracy')}</th></tr></thead><tbody>${list
    .map(
      (r) => `<tr>${when ? `<td class="muted" title="${esc(dateTime(r.date))}">${ago(r.date)}</td>` : ''}<td><b>${esc(r.title)}</b> <span class="faint">${esc(r.artist)}</span>${tourMark(r.tour)}</td>
      <td>${esc(INSTR(r.instrument))} · ${esc(DIFF(r.difficulty))} ${playIconsWeb(r.device, r.strum, r.mods)}</td><td class="n">${num(r.score)}</td>
      <td><span class="rank rank-${esc(r.rank)}">${esc(r.rank)}</span> ${stars(r.stars)}</td><td class="n">${pct(r.accuracy)}</td></tr>`,
    )
    .join('')}</tbody></table></div>`;
}

function playerHtml(): string {
  if (playerMissing) return `<section class="card"><p class="empty">${tr('Nie ma takiego gracza.', 'No such player.')}</p></section>`;
  const d = playerData;
  if (!d) return `<section class="card"><p class="sub">${tr('Wczytywanie…', 'Loading…')}</p></section>`;
  setLanguage(lang);
  const pr = d.progress;
  const got = pr.achievements;
  const share = pr.need ? Math.min(100, Math.round((pr.into / pr.need) * 100)) : 100;
  const wallet = d.wallet ?? {};
  const rare = d.rarity;
  /** Ilu graczy to ma; sam rzadki wynik wyróżniamy. */
  const share2 = (id: string): string => {
    if (!rare || rare.players < 2) return '';
    const n = rare.got[id] ?? 0;
    return `<span class="ach-r">${tr('ma', 'held by')} ${n}/${rare.players} ${tr('graczy', 'players')}</span>`;
  };
  const achCard = (a: (typeof ACHIEVEMENTS)[number]): string => {
    const at = got[a.id];
    const goal = at == null ? goalOf(a, pr, wallet) : null;
    return `<div class="ach${at != null ? ' got' : ''} t${tierOf(a.id)}">${medal(a.id)}<div class="ach-b"><div class="ach-n">${esc(tGame(`ach.${a.id}` as TKey))}</div><div class="ach-d">${esc(tGame(`ach.${a.id}.d` as TKey))}</div>
      ${goal ? `<div class="ach-p" role="img" aria-label="${num(goal[0])} / ${num(goal[1])}"><i style="width:${(goal[0] / goal[1]) * 100}%"></i><span>${num(goal[0])} / ${num(goal[1])}</span></div>` : ''}
      <div class="ach-t">${at != null ? esc(date(at)) : goal ? '' : tr('jeszcze nie', 'not yet')}${share2(a.id)}</div></div></div>`;
  };
  const groups = [...new Set(ACHIEVEMENTS.map((a) => a.group))];
  const total = Object.keys(got).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)).length;
  const ach = groups
    .map((g) => {
      const list = ACHIEVEMENTS.filter((a) => a.group === g);
      const n = list.filter((a) => got[a.id] != null).length;
      return `<div class="ach-h"><h3>${esc(tGame(`ach.g.${g}` as TKey))}</h3><span>${n}/${list.length}</span></div><div class="ach-grid">${list.map(achCard).join('')}</div>`;
    })
    .join('');
  const look = d.look;
  const mine = loggedIn() && me.nick.toLowerCase() === d.nick.toLowerCase();
  // Gablota: wybór gracza, a bez niego najcenniejsze (stopień medalu, potem świeżość).
  const picked = (look?.showcase ?? []).filter((id) => got[id] != null);
  const best = picked.length ? picked : Object.keys(got).filter((id) => ACHIEVEMENTS.some((a) => a.id === id)).sort((a, b) => tierOf(b) - tierOf(a) || got[b]! - got[a]!).slice(0, 6);
  const showcase = best.length
    ? `<section class="card pl-show"><h2>${tr('Gablota', 'Showcase')}</h2><div class="show-row">${best
        .map((id) => `<div class="show-i t${tierOf(id)}" title="${esc(tGame(`ach.${id}.d` as TKey))}">${medal(id)}<b>${esc(tGame(`ach.${id}` as TKey))}</b><span>${esc(date(got[id]!))}</span></div>`)
        .join('')}</div></section>`
    : '';
  const c = pr.counts;
  const facts: [string, string][] = [
    [num(d.finished), tr('ukończonych gier', 'finished games')],
    [hours(pr.seconds), tr('czasu gry', 'played')],
    ...(c ? ([[num(c.songs), tr('różnych utworów', 'different songs')], [num(c.stars), tr('gwiazdek', 'stars')], [num(c.blue), tr('niebieskich gwiazdek', 'blue stars')], [num(c.combo), tr('najlepsze combo', 'best combo')]] as [string, string][]) : []),
    ...(d.ultcoins?.earned ? ([[ucWeb(d.ultcoins.bank), tr('na koncie', 'balance')]] as [string, string][]) : []),
    [`${total}/${ACHIEVEMENTS.length}`, tr('osiągnięć', 'achievements')],
  ];
  const most = d.artists?.[0]?.plays ?? 1;
  const artists = d.artists?.length
    ? `<section class="card"><h2>${tr('Najczęściej grani', 'Most played artists')}</h2><div class="pl-art">${d.artists.map((x) => `<div><span>${esc(x.artist || '–')}</span><i style="width:${(x.plays / most) * 100}%"></i><b>${num(x.plays)}</b></div>`).join('')}</div></section>`
    : '';
  const about =
    look && (look.bio || look.fav)
      ? `<section class="card pl-about"><h2>${tr('O mnie', 'About me')}</h2>${look.bio ? `<p class="pl-bio">${esc(look.bio)}</p>` : ''}${
          look.fav ? `<p class="pl-fav"><span class="muted">${tr('Ulubiony utwór', 'Favourite song')}:</span> <b>${esc(look.fav.title)}</b>${look.fav.artist ? ` <span class="faint">${esc(look.fav.artist)}</span>` : ''}</p>` : ''
        }</section>`
      : '';
  const side = [about, artists].filter(Boolean);
  return `<p class="back"><a href="#players" data-tab="players">← ${tr('Gracze', 'Players')}</a>${mine ? ` <a class="btn small" href="#me">${tr('Edytuj swój profil', 'Edit your profile')}</a>` : ''}</p>
  <div class="pl-page${look?.accent ? ` ac-${esc(look.accent)}` : ''}">
  <section class="card pl-hero">
    <div class="pl-bn bn-in">${bannerHtml(pageLook(d.nick, 'banner'))}</div>
    <div class="pl-id">
      <div class="pl-pic">${framed(avatarHtml(d.nick, look?.avatar, 'big'), pageLook(d.nick, 'frame'))}<div class="pl-lv" title="${tr('Poziom', 'Level')} ${pr.level}"><b>${pr.level}</b></div></div>
      <div class="pl-main"><h2>${paintNickOf(d.nick, esc(d.nick))}</h2>${d.band ? `<p class="pl-band">${bandSvg(d.band)} ${esc(d.band.name)}</p>` : ''}${nickTitle(d.nick) ? `<p class="pl-title">${esc(tGame(`shop.${nickTitle(d.nick)}` as TKey))}</p>` : ''}
        <div class="xpbar" role="img" aria-label="${share}%"><i style="width:${share}%"></i></div>
        <p class="hint">${tr('Poziom', 'Level')} ${pr.level} · ${pr.need ? `${num(pr.into)} / ${num(pr.need)} XP ${tr('do poziomu', 'to level')} ${pr.level + 1}` : tr('Najwyższy poziom', 'Top level')} · ${tr('w grze od', 'playing since')} ${esc(date(d.joined))}</p></div>
    </div>
    <div class="pl-facts">${facts.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
  </section>
  ${showcase}
  ${side.length ? `<div class="pl-side n${side.length}">${side.join('')}</div>` : ''}
  <section class="card"><h2>${tr('Osiągnięcia', 'Achievements')} <span class="count">${total}/${ACHIEVEMENTS.length}</span></h2>${ach}</section>
  ${d.campaigns?.length ? `<section class="card"><h2>${tr('Trasy koncertowe', 'Concert tours')}</h2><div class="pl-bus">${busSvg(busTier(d.tours ?? 0), BAND_COLORS[d.band?.color ?? 0])}<span>${esc(tGame(`bus.${busTier(d.tours ?? 0)}` as TKey))}</span></div><p class="hint">${tr('Kampanie gracza; kliknij, żeby zobaczyć szczegóły', "The player's campaigns; click one for details")}</p>${campaignsTable(d.campaigns, false)}</section>` : ''}
  <section class="card"><h2>${tr('Ostatnio grane', 'Recently played')}</h2><p class="hint">${tr('20 ostatnich ukończonych gier', 'Last 20 finished games')}</p>${playerScoresTable(d.recent, true)}</section>
  <section class="card"><h2>${tr('Rekordy', 'Records')}</h2><p class="hint">${tr('Najlepszy wynik na partię, tryb i modyfikatory', 'Best score per part, mode and modifiers')}</p>${playerScoresTable(d.records, false)}</section></div>`;
}

function render(): void {
  details.clear();
  stopShop();
  const d = data;
  const head = header(
    tr('Statystyki', 'Statistics'),
    [{ href: '/', label: tr('Zagraj', 'Play') }],
    loggedIn()
      ? `<a class="me-link${meView || playerNick?.toLowerCase() === me.nick.toLowerCase() ? ' on' : ''}" href="#player=${encodeURIComponent(me.nick)}">${avatarHtml(me.nick, me.look?.avatar, 'tiny')}${tr('Mój profil', 'My profile')}</a>`
      : `<a class="me-link${meView ? ' on' : ''}" href="#me">${tr('Zaloguj', 'Log in')}</a>`,
  );
  if (!d) {
    root.innerHTML = `${head}<p class="sub">${tr('Wczytywanie…', 'Loading…')}</p>`;
    return;
  }
  const t = d.totals;
  const dist = (o: Record<string, number>, keys: string[], label: (k: string) => string, color: string, aria: string): string =>
    columns(
      keys.map((k) => ({ label: label(k), tip: label(k), value: o[k] ?? 0 })),
      { color, aria, height: 130, width: 400 },
    );
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'overview', label: tr('Przegląd', 'Overview') },
    { id: 'players', label: tr('Gracze', 'Players'), count: t.players },
    { id: 'scores', label: tr('Najlepsze wyniki', 'High scores'), count: t.scores },
    { id: 'results', label: tr('Wyniki', 'Scores'), count: t.scores },
    { id: 'setlists', label: tr('Setlisty', 'Setlists'), count: t.setlists ?? 0 },
    { id: 'campaigns', label: tr('Kampanie', 'Campaigns'), count: t.campaigns ?? 0 },
    { id: 'shop', label: tr('Sklep', 'Shop') },
  ];
  const sub = `<span class="tabs-sub">${live ? `<span class="live-dot"></span>${tr('Na żywo', 'Live')} · ` : ''}${tr('Zaktualizowano', 'Updated')} ${new Date(d.generated).toLocaleTimeString()}</span>`;
  const tabsLine = `<div class="tabs">${tabs
    .map((x) => `<button class="tab ${x.id === tab && !meView ? 'on' : ''}" data-tab="${x.id}">${esc(x.label)}${x.count != null ? `<span class="count">${num(x.count)}</span>` : ''}</button>`)
    .join('')}${sub}</div>`;
  const foot = `<p class="foot">Ultra Hero v${esc(VERSION)} · Open Source (GPL-3.0) · github.com/rideee/UltraHero</p>`;
  if (meView) {
    root.innerHTML = `${head}${tabsLine}${meHtml()}${foot}`;
    return;
  }
  if (playerNick) {
    root.innerHTML = `${head}${tabsLine}${playerHtml()}${foot}`;
    return;
  }
  if (tab === 'players') {
    root.innerHTML = `${head}${tabsLine}
  <section class="card"><h2>${tr('Teraz gra', 'Playing now')}</h2><p class="hint">${tr('Na żywo: od startu utworu do ekranu wyników albo wyjścia', 'Live: from the song start to the results screen or quitting')}</p>
    ${nowPlayingHtml(d)}</section>
  <section class="card"><div class="card-top"><div><h2>${tr('Gracze', 'Players')}</h2><p class="hint">${tr('Kliknij nagłówek, żeby posortować, a nick, żeby otworzyć stronę gracza', 'Click a header to sort, a nick to open the player page')}</p></div>
    <div class="toolbar"><input type="search" id="player-q" value="${esc(playerQuery)}" placeholder="${tr('Szukaj gracza po nicku…', 'Search players by nick…')}"></div></div>
    ${d.players.length ? playersTable(d.players) : `<p class="empty">${tr('Nie ma jeszcze profili.', 'No profiles yet.')}</p>`}</section>
${foot}`;
    return;
  }
  if (tab === 'shop') {
    root.innerHTML = `${head}${tabsLine}${shopHtml()}${foot}`;
    mountShop(root);
    return;
  }
  if (tab === 'results') {
    root.innerHTML = `${head}${tabsLine}
  <section class="card"><div class="card-top"><div><h2>${tr('Wyniki', 'Scores')}</h2><p class="hint">${tr('Wszystkie ukończone gry, najnowsze na górze', 'Every finished game, newest first')}</p></div>
    <form class="toolbar" id="result-f"><input type="search" name="q" value="${esc(resultF.q)}" placeholder="${tr('Szukaj: nick, tytuł, wykonawca…', 'Search: nick, title, artist…')}">
      <button class="btn primary" type="submit">${tr('Szukaj', 'Search')}</button></form></div>
    ${resultsHtml()}</section>${foot}`;
    if (!results) void loadResults().then(render, () => undefined);
    return;
  }
  if (tab === 'setlists') {
    root.innerHTML = `${head}${tabsLine}
  <section class="card"><h2>${tr('Setlisty', 'Setlists')}</h2><p class="hint">${tr('Rozegrane setlisty: kliknij, żeby zobaczyć utwory i tabele (osobne dla trybu i modyfikatorów); kliknij przebieg, żeby zobaczyć każdy utwór', 'Played setlists: click one for its songs and tables (separate per mode and modifiers); click a run to see every song')}</p>
    ${setlistsHtml()}</section>${foot}`;
    if (!setlistsData) void loadSetlists().then(render, () => undefined);
    return;
  }
  if (tab === 'campaigns') {
    root.innerHTML = `${head}${tabsLine}${campaignsHtml()}${foot}`;
    if (!campaignsData) void loadCampaigns().then(render, () => undefined);
    return;
  }
  if (tab === 'scores') {
    root.innerHTML = `${head}${tabsLine}
  <section class="card" id="boards"><h2>${tr('Najlepsze wyniki', 'High scores')}</h2><p class="hint">${tr('Wszystkie wyniki w danej partii, od najlepszego', 'Every score in a part, best first')}</p>
    ${boardHtml(d)}</section>${foot}`;
    return;
  }
  root.innerHTML = `${head}${tabsLine}
  <div class="tiles">
    ${tile(tr('Graczy', 'Players'), num(t.players))}
    ${nowTile(d)}
    <a class="tile-link" href="#results" data-tab="results">${tile(tr('Rozegranych gier', 'Games played'), num(t.plays), `${num(t.playsWeek)} ${tr('w ostatnim tygodniu', 'in the last week')}`)}</a>
    ${tile(tr('Różnych utworów', 'Different songs'), num(t.songs))}
    <a class="tile-link" href="#setlists" data-tab="setlists">${tile(tr('Setlisty', 'Setlists'), num(t.setlistRuns ?? 0), `${num(t.setlists ?? 0)} ${tr('różnych · utworów w setlistach', 'different · songs in setlists')}: ${num(t.setlistScores ?? 0)}`)}</a>
    ${tile(tr('Wyników', 'Scores'), num(t.scores), `${num(t.records)} ${tr('rekordów (najlepszy gracza na partię i tabelę)', "records (a player's best per part and table)")}`)}
  </div>
  <div class="grid g3">
    <section class="card"><h2>${tr('Rangi', 'Ranks')}</h2><p class="hint">${tr('Wszystkie ukończone gry według rangi', 'All finished games by rank')}</p>
      ${dist(d.ranks, ['S', 'A', 'B', 'C', 'D'], (k) => k, SERIES.cyan, tr('Rangi', 'Ranks'))}</section>
    <section class="card"><h2>${tr('Poziomy trudności', 'Difficulties')}</h2><p class="hint">${tr('Ukończone gry na każdym poziomie', 'Finished games per difficulty')}</p>
      ${dist(d.difficulties, ['easy', 'medium', 'hard', 'expert'], DIFF, SERIES.orange, tr('Poziomy', 'Difficulties'))}</section>
    <section class="card"><h2>${tr('Tryby gry', 'Game modes')}</h2><p class="hint">${tr('Rozpoczęte gry w każdym trybie', 'Games started per mode')}</p>
      ${dist(d.modes, ['solo', 'versus', 'coop'], MODE, SERIES.cyan, tr('Tryby', 'Modes'))}</section>
  </div>
  <div class="grid g2">
    <section class="card fill"><h2>${tr('Gry dziennie', 'Games per day')}</h2><p class="hint">${tr('Rozpoczęte utwory z profilem, ostatnie 30 dni', 'Songs started with a profile, last 30 days')}</p>
      <div id="day-chart" class="chart-fill">${columns(dayBars(d.playsPerDay), { aria: tr('Gry dziennie', 'Games per day'), labelEvery: 5, height: 170 })}</div></section>
    <section class="card"><h2>${tr('Najczęściej grane utwory', 'Most played songs')}</h2><p class="hint">${tr('Liczba rozpoczętych gier', 'Games started')}</p>
      ${hbars(
        d.topSongs.map((s) => ({ label: s.title, sub: s.artist, value: s.plays })),
        { color: SERIES.orange, empty: tr('Jeszcze nikt nie grał.', 'Nobody has played yet.') },
      )}</section>
  </div>
  <!-- Kooperacja i ostatnio grane na dole przeglądu (autor 2026-12-17, 0.4.33: zakładka Gracze dostanie poziomy i osiągnięcia). -->
  <div class="grid">
    <section class="card"><h2>${tr('Kooperacja', 'Co-op')}</h2><p class="hint">${tr('Wszystkie wyniki drużyn, od najlepszego', 'Every team score, best first')}</p>${coopHtml(d)}</section>
    <section class="card"><h2>${tr('Ostatnio grane', 'Recently played')}</h2><p class="hint">${tr('Ostatnie ukończone gry', 'Latest finished games')} · <a href="#results" data-tab="results">${tr('wszystkie wyniki', 'all scores')}</a></p>
      ${recentHtml(d.recent)}</section>
  </div>
  ${foot}`;
  fitDayChart();
}

/** Kafelek „Teraz gra” (zamiast wyników kooperacji): liczba grających i kto co gra; klik prowadzi do zakładki Gracze. */
function nowTile(d: Stats): string {
  const list = d.nowPlaying ?? [];
  const who = list.length
    ? list
        .slice(0, 2)
        .map((p) => `${esc(p.nicks.join(', '))}: ${esc(p.title)}`)
        .join('<br>') + (list.length > 2 ? `<br>+${list.length - 2}` : '')
    : tr('nikt nie gra', 'nobody is playing');
  return `<a class="tile now-tile" href="#players" data-tab="players"><div class="tile-v">${num(list.length)}</div><div class="tile-l">${list.length ? '<span class="live-dot"></span> ' : ''}${tr('Teraz gra', 'Playing now')}</div><div class="tile-n">${who}</div></a>`;
}

async function load(): Promise<void> {
  try {
    data = await api<Stats>('/api/stats');
    setNickLooks(data.looks ?? {});
    render();
    // Kampanie wczytane wcześniej odświeżamy razem z resztą.
    if (campaignsData)
      void loadCampaigns().then(() => {
        if (tab !== 'campaigns' || playerNick || meView) return;
        const y = scrollY;
        render();
        scrollTo(0, y);
      }, () => undefined);
  } catch {
    root.innerHTML = `${header(tr('Statystyki', 'Statistics'), [{ href: '/', label: tr('Zagraj', 'Play') }])}<p class="sub">${tr(
      'Statystyki są dostępne tylko na serwerze gry z profilami.',
      'Statistics are only available on a game server with profiles.',
    )}</p>`;
  }
}

root.addEventListener('click', (e) => {
  const el = e.target as HTMLElement;
  // Nick prowadzi do strony gracza: bez rozwijania wiersza ani okna szczegółów (to robi zmiana adresu).
  if (el.closest('a.nick-link')) {
    document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
    return;
  }
  const lang = el.closest<HTMLElement>('[data-lang]');
  if (lang) {
    setLang(lang.dataset.lang as 'pl' | 'en');
    render();
    return;
  }
  const rp = el.closest<HTMLElement>('[data-rpage]');
  if (rp) {
    resultF.page = Number(rp.dataset.rpage);
    void loadResults().then(() => {
      render();
      scrollTo({ top: 0, behavior: 'smooth' });
    });
    return;
  }
  const sk = el.closest<HTMLElement>('[data-shop-kind]')?.dataset.shopKind;
  if (sk) openShopKind(sk as 'frame' | 'banner');
  const tb = el.closest<HTMLElement>('[data-tab]');
  if (tb) {
    e.preventDefault();
    playerNick = null;
    meView = false;
    tab = tb.dataset.tab as Tab;
    history.replaceState(null, '', tab === 'overview' ? location.pathname : `#${tab}`);
    render();
    // Wyniki zawsze świeże przy wejściu na zakładkę (mogły dojść nowe gry).
    if (tab === 'shop') void loadShop().then(render);
    if (tab === 'results' && results) void loadResults().then(render, () => undefined);
    if (tab === 'setlists' && setlistsData) void loadSetlists().then(render, () => undefined);
    scrollTo(0, 0);
    return;
  }
  const s = el.closest<HTMLElement>('[data-sort]');
  if (s) {
    const k = s.dataset.sort as keyof Player;
    if (sortKey === k) sortAsc = !sortAsc;
    else {
      sortKey = k;
      sortAsc = k === 'nick';
    }
    render();
    return;
  }
  const sr = el.closest<HTMLElement>('[data-setrun]');
  if (sr) {
    openRun = openRun === sr.dataset.setrun ? null : sr.dataset.setrun!;
    const y = scrollY;
    render();
    scrollTo(0, y);
    return;
  }
  const cp = el.closest<HTMLElement>('[data-camp]');
  if (cp) {
    const key = cp.dataset.camp!;
    openCamp = openCamp === key ? null : key;
    const again = () => {
      const y = scrollY;
      render();
      scrollTo(0, y);
    };
    again();
    // Dane z poprzedniego otwarcia widać od razu, świeże dochodzą po chwili.
    if (openCamp) void loadCampaign(key).then(again, () => undefined);
    return;
  }
  const sl = el.closest<HTMLElement>('[data-setlist]');
  if (sl) {
    const key = sl.dataset.setlist!;
    openSet = openSet === key ? null : key;
    openRun = null;
    const y = scrollY;
    render();
    scrollTo(0, y);
    if (openSet && !setBoards.has(key))
      void api<{ runs: SetRun[] }>(`/api/setlists/board?key=${encodeURIComponent(key)}`).then((d) => {
        setBoards.set(key, d.runs);
        const yy = scrollY;
        render();
        scrollTo(0, yy);
      });
    return;
  }
  const sb = el.closest<HTMLElement>('[data-secs]');
  if (sb) {
    openSecs = openSecs === sb.dataset.secs ? null : sb.dataset.secs!;
    const top = document.querySelector('.board-songs')?.scrollTop ?? 0;
    const y = scrollY;
    render();
    document.querySelector('.board-songs')!.scrollTop = top;
    scrollTo(0, y);
    return;
  }
  const dr = el.closest<HTMLElement>('[data-detail]');
  if (dr) {
    const d = details.get(dr.dataset.detail!);
    if (d) openDetail(d);
    return;
  }
  const b = el.closest<HTMLElement>('[data-board]');
  if (b) {
    boardKey = b.dataset.board!;
    const top = document.querySelector('.board-songs')?.scrollTop ?? 0;
    render();
    document.querySelector('.board-songs')!.scrollTop = top;
  }
});
root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id !== 'board-q' && el.id !== 'player-q') return;
  if (el.id === 'player-q') playerQuery = el.value;
  else boardQuery = el.value;
  const pos = el.selectionStart;
  render();
  const again = document.getElementById(el.id) as HTMLInputElement;
  again.focus();
  again.setSelectionRange(pos, pos);
});
bindTips(root);

// Na żywo: po zalogowaniu albo starcie utworu odświeżamy (najwyżej raz na 3 s).
let pending = 0;
if (typeof EventSource !== 'undefined') {
  const es = new EventSource(`/api/live?c=stats-${Math.random().toString(36).slice(2, 12)}`);
  es.onopen = () => {
    live = true;
    if (data) render();
  };
  es.onerror = () => {
    live = false;
  };
  es.onmessage = () => {
    if (pending) return;
    pending = window.setTimeout(() => {
      pending = 0;
      // Na „Moim profilu” nie przerysowujemy strony z powodu cudzych gier: wpisany tekst by zniknął.
      if (meView) void api<Stats>('/api/stats').then((s) => (data = s), () => undefined);
      else void load();
    }, 3000);
  };
}
render();
void load();
bindShop(root, render);
bindMe(root, render, () => {
  // Po zalogowaniu strona gracza (autor 2026-12-18), po wylogowaniu formularz.
  // Logowanie ze sklepu wraca do sklepu.
  const to = loggedIn() ? (takeShopReturn() ? '#shop' : `#player=${encodeURIComponent(me.nick)}`) : '#me';
  if (location.hash === to) render();
  else location.hash = to;
});
if (loggedIn()) void loadMe().then(render);
if (tab === 'shop') void loadShop().then(render);

window.addEventListener('hashchange', () => {
  // Okno szczegółów wyniku leży poza `root`: klik w nick w nim zmienia tylko adres, więc zamykamy je tutaj.
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
  meView = location.hash === '#me';
  if (meView) {
    playerNick = null;
    me.note = '';
    render();
    if (loggedIn()) void loadMe().then(render);
    scrollTo(0, 0);
    return;
  }
  playerNick = playerOfHash();
  if (playerNick) {
    tab = 'players';
    render();
    void loadPlayer(playerNick).then(render);
    return;
  }
  const h = location.hash.slice(1) as Tab;
  tab = TABS.includes(h) ? h : 'overview';
  render();
  if (tab === 'shop') void loadShop().then(render);
});
if (playerNick) void loadPlayer(playerNick).then(render);

// Szukanie w zakładce Setlisty.
root.addEventListener('submit', (e) => {
  const f = e.target as HTMLFormElement;
  if (f.id !== 'setlist-f') return;
  e.preventDefault();
  setQ = (f.elements.namedItem('q') as HTMLInputElement).value.trim();
  void loadSetlists().then(render, () => undefined);
});

// Szukanie w zakładce Wyniki.
root.addEventListener('submit', (e) => {
  const f = e.target as HTMLFormElement;
  if (f.id !== 'result-f') return;
  e.preventDefault();
  resultF.q = (f.elements.namedItem('q') as HTMLInputElement).value.trim();
  resultF.page = 0;
  void loadResults().then(render, () => undefined);
});
