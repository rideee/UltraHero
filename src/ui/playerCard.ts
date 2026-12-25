/**
 * Poziom gracza w menu głównym (autor 2026-12-23, 0.5.65): mały przycisk z awatarem, nickiem i poziomem profilu
 * głównego obok skrótów, a po kliknięciu okienko z postępem, osiągnięciami i linkiem do strony gracza na /stats.
 */
import { ACHIEVEMENTS, type Progress } from '../../server/progress.mjs';
import { medal } from '../achIcons';
import { bannerHtml, framed, nickTitle, pageLook } from '../nickLook';
import { t, type Key } from '../i18n';
import { ucHtml } from './campaignScreen';
import { esc, formatScore, nickHtml } from './screens';

export interface PlayerCard {
  nick: string;
  color: string;
  avatar?: string;
  progress?: Progress | null;
  ultcoins?: number;
}

/** Awatar gracza albo pierwsza litera nicku w jego kolorze. */
export const face = (p: Pick<PlayerCard, 'nick' | 'color' | 'avatar'>, cls: string): string =>
  p.avatar ? `<img class="${cls}" src="${esc(p.avatar)}" alt="" draggable="false">` : `<b class="${cls} none" style="--who:${p.color}">${esc([...p.nick][0]?.toUpperCase() ?? '?')}</b>`;

export const playerChip = (p: PlayerCard, open: boolean): string =>
  `<button class="pc-chip" data-shortcut="player" aria-expanded="${open}" aria-label="${esc(t('pc.title'))}">${face(p, 'pc-face')}<span class="pc-nick">${nickHtml(p.nick)}</span>${
    p.progress ? `<em class="pc-lv">${esc(t('pc.level', { n: p.progress.level }))}</em>` : ''
  }</button>`;

/** Trzy ostatnio zdobyte osiągnięcia, od najnowszego. */
export const latest = (got: Record<string, number>, n = 3): string[] =>
  ACHIEVEMENTS.map((a) => a.id).filter((id) => got[id] != null).sort((a, b) => got[b]! - got[a]!).slice(0, n);

export function playerCardHtml(p: PlayerCard): string {
  const pr = p.progress;
  const title = nickTitle(p.nick);
  const share = pr ? (pr.need ? Math.min(100, Math.round((pr.into / pr.need) * 100)) : 100) : 0;
  const news = pr ? latest(pr.achievements) : [];
  return `<div class="pc-card" role="dialog" aria-label="${esc(t('pc.title'))}">
    <div class="pc-top${pageLook(p.nick, 'banner') ? ' bn-in' : ''}">${pageLook(p.nick, 'banner') ? bannerHtml(pageLook(p.nick, 'banner')) : ''}${framed(face(p, 'pc-pic'), pageLook(p.nick, 'frame'), false)}<div class="pc-who"><div class="pc-name">${nickHtml(p.nick)}</div>${title ? `<div class="pc-title">${esc(t(`shop.${title}` as Key))}</div>` : ''}</div>${pr ? `<div class="pc-big"><b>${pr.level}</b><span>${esc(t('pc.levelWord'))}</span></div>` : ''}</div>
    ${pr ? `<div class="pc-bar"><i style="width:${share}%"></i></div><div class="pc-xp">${esc(pr.need ? t('pc.xp', { into: formatScore(pr.into), need: formatScore(pr.need), next: pr.level + 1 }) : t('pc.top'))}</div>` : ''}
    <div class="pc-facts">${pr ? `<div><span>${esc(t('pc.ach'))}</span><b>${Object.keys(pr.achievements).length}/${ACHIEVEMENTS.length}</b></div><div><span>${esc(t('pc.songs'))}</span><b>${formatScore(pr.plays)}</b></div>` : ''}<div><span>${esc(t('pc.bank'))}</span>${ucHtml(p.ultcoins ?? 0)}</div></div>
    ${news.length ? `<div class="pc-news"><span>${esc(t('pc.latest'))}</span>${news.map((id) => `<div>${medal(id)}${esc(t(`ach.${id}` as Key))}</div>`).join('')}</div>` : ''}
    <a class="pc-link" href="/stats#player=${encodeURIComponent(p.nick)}" target="_blank" rel="noopener noreferrer">${esc(t('pc.open'))}</a>
  </div>`;
}
