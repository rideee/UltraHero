// Ekrany między etapami kampanii (autor 2026-12-17/18, docs/kampania.md krok 4, 0.4.58): historyjka po koncercie,
// kontrakt sponsora, nowe miejsce, koniec trasy ze statystykami. Enter = dalej, ← → strony, Wróć pomija resztę.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t, type TKey } from '../i18n';
import type { CampaignState } from '../profiles';
import { GREAT_STARS, STAGE_STARS, stageGrade, stageStars, sponsorAdvance, type StageGrade } from '../game/campaign';
import { finaleText, introText, nextText, sponsorOf, stageText, venueTier, type Lang } from '../game/campaignStory';
import { contractArt, vanArt, venueArt } from './campaignArt';
import { ucHtml } from './campaignScreen';
import { esc, formatScore, Screen, starsHtml, type Nav } from './screens';

export interface StoryActions {
  venue(c: CampaignState, stage: number): string;
  lang(): Lang;
  done(): void;
  sfx(kind: 'move' | 'confirm' | 'back'): void;
}

interface Page {
  title: string;
  art: string;
  body: string;
}

/** Ocena całej trasy: te same proporcje co w etapie (20 i 12 z 25 gwiazdek). */
export function tourGrade(c: CampaignState): StageGrade {
  const share = stageStars(c.songs) / Math.max(1, c.songs.length * 5);
  return share >= GREAT_STARS / 25 ? 'great' : share >= STAGE_STARS / 25 ? 'good' : 'barely';
}

const par = (text: string): string => `<p>${esc(text)}</p>`;

export class CampaignStoryScreen extends Screen {
  private pages: Page[] = [];
  private page = 0;
  private c: CampaignState | null = null;
  private after = 0;

  constructor(
    parent: HTMLElement,
    private actions: StoryActions,
  ) {
    super(parent, 'campaign cmp-story');
    this.el.addEventListener('click', (e) => {
      const dot = (e.target as HTMLElement).closest<HTMLElement>('[data-page]');
      if (dot) return this.go(Number(dot.dataset.page));
      if ((e.target as HTMLElement).closest('.st-next')) this.nav('confirm');
    });
  }

  /** Historia po zaliczeniu `after` etapów (0 = początek trasy). */
  open(c: CampaignState, after: number): void {
    this.c = c;
    this.after = after;
    this.page = 0;
  }

  private venuePage(c: CampaignState, stage: number): Page {
    const songs = c.songs.filter((s) => s.stage === stage).sort((a, b) => a.pos - b.pos);
    return {
      title: t('camp.stageN', { n: stage + 1 }),
      art: venueArt(venueTier(stage, c.stages), c.seed + stage),
      body:
        `<div class="st-venue">${esc(this.actions.venue(c, stage))}</div>${par(nextText(c.seed, stage, this.actions.lang()))}` +
        `<div class="st-songs"><span>${esc(t('story.setlist'))}</span>${songs.map((s) => `<div><b>${esc(s.title)}</b> <i>${esc(s.artist)}</i></div>`).join('')}</div>`,
    };
  }

  private statsPage(c: CampaignState): Page {
    const sum = (f: (s: CampaignState['songs'][number]) => number): number => c.songs.reduce((a, s) => a + f(s), 0);
    const passed = c.songs.filter((s) => s.passed);
    const top = [...passed].sort((a, b) => b.score - a.score)[0];
    const hard = [...c.songs].sort((a, b) => b.fails - a.fails)[0];
    const days = Math.max(1, Math.ceil(((c.finished ?? c.lastPlay) - c.created) / 86400e3));
    const acc = passed.reduce((a, s) => a + s.accuracy, 0) / Math.max(1, passed.length);
    const row = (k: TKey, v: string): string => `<div><span>${esc(t(k))}</span><b>${v}</b></div>`;
    return {
      title: t('story.stats'),
      art: '',
      body:
        `<div class="st-stats">` +
        row('story.s.stars', `${stageStars(c.songs)} / ${c.songs.length * 5}`) +
        row('story.s.uc', ucHtml(c.ultcoins)) +
        row('story.s.score', formatScore(sum((s) => s.score))) +
        row('story.s.acc', `${(acc * 100).toFixed(1)}%`) +
        row('story.s.five', `${passed.filter((s) => s.stars >= 5).length} / ${c.songs.length}`) +
        row('story.s.plays', String(sum((s) => s.plays))) +
        row('story.s.fails', String(sum((s) => s.fails))) +
        row('story.s.days', String(days)) +
        `</div><div class="st-best">` +
        (top ? `<div><span>${esc(t('story.s.top'))}</span><b>${esc(top.title)}</b><i>${esc(top.artist)} · ${formatScore(top.score)}</i>${starsHtml(top.stars)}</div>` : '') +
        (hard && hard.fails > 0 ? `<div><span>${esc(t('story.s.hard'))}</span><b>${esc(hard.title)}</b><i>${esc(hard.artist)} · ${esc(t('story.s.hardN', { n: hard.fails }))}</i></div>` : '') +
        `</div>${par(t('story.after'))}`,
    };
  }

  private build(c: CampaignState, after: number): Page[] {
    const lang = this.actions.lang();
    if (after <= 0)
      return [
        { title: c.name, art: vanArt(c.seed), body: par(introText(c.seed, lang, { name: c.name, venue: this.actions.venue(c, 0) })) + par(t('story.rules', { need: STAGE_STARS })) },
        this.venuePage(c, 0),
      ];
    const stage = after - 1;
    const songs = c.songs.filter((s) => s.stage === stage);
    // Ocena i przedpłata z chwili zaliczenia; kampanie sprzed 0.4.58 ich nie mają, więc liczymy z gwiazdek.
    const ev = c.events.find((e) => e.type === 'stage' && e.stage === after);
    const grade = ev?.grade ?? stageGrade(songs);
    const best = songs.filter((s) => s.passed).sort((a, b) => b.stars - a.stars || b.accuracy - a.accuracy)[0] ?? songs[0];
    const texts = stageText(c.seed, stage, c.stages, grade, lang, { venue: this.actions.venue(c, stage), best: best?.title ?? c.name });
    const pages: Page[] = [
      {
        title: t('story.cleared', { n: after }),
        art: venueArt(venueTier(stage, c.stages), c.seed + stage, grade === 'great'),
        body: `<div class="st-grade ${grade}"><b>${esc(t(`story.grade.${grade}` as TKey))}</b><span>★ ${ev?.stars ?? stageStars(songs)}/${songs.length * 5}</span></div>${texts.map(par).join('')}`,
      },
    ];
    if (after < c.stages) {
      const sp = sponsorOf(c.seed, stage);
      pages.push({
        title: t('story.contract'),
        art: contractArt(c.seed + stage),
        body:
          `<div class="st-venue">${esc(sp.name)}</div><div class="st-desc">${esc(sp[lang])}</div>` +
          par(t(`story.offer.${grade}` as TKey, { sponsor: sp.name, venue: this.actions.venue(c, after) })) +
          `<div class="st-pay"><span>${esc(t('story.advance'))}</span>${ucHtml(ev?.sponsor ?? sponsorAdvance(after, grade))}</div>`,
      });
      pages.push(this.venuePage(c, after));
      return pages;
    }
    const tg = tourGrade(c);
    pages.push({
      title: t('story.finale'),
      art: venueArt(7, c.seed, true),
      body: `<div class="st-venue">${esc(c.name)}</div>${par(finaleText(c.seed, tg, lang, { name: c.name }))}`,
    });
    pages.push(this.statsPage(c));
    return pages;
  }

  render(): void {
    const c = this.c;
    if (!c) return;
    this.pages = this.build(c, this.after);
    this.page = Math.min(this.page, this.pages.length - 1);
    const pg = this.pages[this.page]!;
    const last = this.page === this.pages.length - 1;
    this.el.innerHTML =
      `<div class="hx-frame cmp-frame"><div class="hx-title">${esc(pg.title)}</div>` +
      `<div class="st-main">${pg.art ? `<div class="st-art">${pg.art}</div>` : ''}<div class="st-text">${pg.body}</div></div>` +
      `<div class="st-foot"><div class="st-dots">${this.pages.map((_, i) => `<span data-page="${i}" class="${i === this.page ? 'on' : ''}"></span>`).join('')}</div>` +
      `<div class="st-next">${esc(t(last ? (this.after >= c.stages ? 'story.end' : 'story.play') : 'story.next'))}</div></div></div>` +
      `<div class="screen-hint">${esc(t('story.hint'))}</div>`;
  }

  private go(i: number): void {
    if (i < 0 || i >= this.pages.length || i === this.page) return;
    this.page = i;
    this.actions.sfx('move');
    this.render();
  }

  nav(n: Nav): void {
    if (n === 'up' || n === 'down') return this.el.querySelector('.st-text')?.scrollBy({ top: n === 'up' ? -24 : 24 });
    if (n === 'left' || n === 'pageUp') return this.go(this.page - 1);
    if (n === 'right' || n === 'pageDown') return this.go(this.page + 1);
    if (n === 'confirm' && this.page < this.pages.length - 1) {
      this.page++;
      this.actions.sfx('confirm');
      return this.render();
    }
    if (n === 'confirm' || n === 'back') {
      this.actions.sfx(n);
      this.actions.done();
    }
  }
}
