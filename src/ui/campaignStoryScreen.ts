// Ekrany między etapami kampanii (autor 2026-12-17/18, docs/kampania.md krok 4, 0.4.58): historyjka po koncercie,
// kontrakt sponsora, nowe miejsce, koniec trasy ze statystykami. Enter = dalej, ← → strony, Wróć pomija resztę.
// SPDX-License-Identifier: GPL-3.0-or-later

import { t, type TKey } from '../i18n';
import { gigAfter, stageEvent, type CampaignGig, type CampaignState } from '../profiles';
import { FEST_PAY, roadAt, BET_WIN, CHARITY_FAME, FINALE_MULT, GREAT_STARS, STAGE_STARS, gigPay, gigStage, stageGrade, stageStars, sponsorAdvance, type StageGrade } from '../game/campaign';
import { gigText } from '../game/campaignGigs';
import { dealText, finaleText, introText, nextText, pressText, roadText, sponsorOf, stageText, venueTier, type Lang } from '../game/campaignStory';
import { contractArt, gigArt, vanArt, venueArt } from './campaignArt';
import { ucHtml } from './campaignScreen';
import { esc, formatScore, formatTime, Screen, starsHtml, type Nav } from './screens';

export interface StoryActions {
  /** Utwory na festiwal zamiast spokojnego klubu na etap `stage` (od 0); null = nie ma wyboru. */
  festSongs(c: CampaignState, stage: number): { title: string; artist: string }[] | null;
  road(c: CampaignState, stage: number, choice: 'fest' | 'calm'): Promise<{ camp: CampaignState } | { error: TKey }>;
  /** Bus zespołu (gotowy obrazek i nazwa). */
  bus(): { art: string; name: string };
  venue(c: CampaignState, stage: number): string;
  lang(): Lang;
  /** Długość utworu (ms), jeśli znana; `has` = jest w bibliotece i da się zagrać. */
  length(songId: string): number | undefined;
  has(gig: CampaignGig, c: CampaignState): boolean;
  /** Odpowiedź na występ (0.4.63); błąd = klucz tekstu. */
  answer(c: CampaignState, gig: CampaignGig, accept: boolean): Promise<{ camp: CampaignState } | { error: TKey }>;
  playGig(c: CampaignState, gig: CampaignGig): void;
  /** Zmieniła się propozycja albo odpowiedź (muzyka historii). */
  changed(): void;
  done(): void;
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
}

interface Page {
  id: 'story' | 'contract' | 'road' | 'gig' | 'venue' | 'finale' | 'stats';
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
  /** Strona z występem: zaznaczona odpowiedź, błąd i trwający zapis. */
  private accept = true;
  private error = '';
  private busy = false;

  constructor(
    parent: HTMLElement,
    private actions: StoryActions,
  ) {
    super(parent, 'campaign cmp-story');
    this.el.addEventListener('click', (e) => {
      const dot = (e.target as HTMLElement).closest<HTMLElement>('[data-page]');
      if (dot) return this.go(Number(dot.dataset.page));
      const ans = (e.target as HTMLElement).closest<HTMLElement>('[data-answer]');
      if (ans) {
        this.accept = ans.dataset.answer === 'yes';
        return void (this.atFork ? this.takeRoad() : this.answer());
      }
      if ((e.target as HTMLElement).closest('.st-next')) this.nav('confirm');
    });
  }

  /** Historia po zaliczeniu `after` etapów (0 = początek trasy). */
  open(c: CampaignState, after: number, from: 'start' | 'gig' | 'afterGig' = 'start'): void {
    this.c = c;
    this.after = after;
    this.accept = true;
    this.error = '';
    this.busy = false;
    this.pages = this.build(c, after);
    this.accept = true;
    const at = this.pages.findIndex((p) => p.id === 'gig');
    this.page = from === 'start' || at < 0 ? 0 : Math.min(this.pages.length - 1, at + (from === 'afterGig' ? 1 : 0));
  }

  /** Kampania, o której jest historia (z odpowiedzią na występ). */
  get state(): CampaignState | null {
    return this.c;
  }

  /** Po ilu zaliczonych etapach jest historia. */
  get afterStage(): number {
    return this.after;
  }

  /** Nowy stan z serwera (doszła propozycja występu): ta sama strona zostaje na ekranie. */
  update(c: CampaignState): void {
    if (this.c?.id !== c.id) return;
    const id = this.pages[this.page]?.id;
    this.c = c;
    this.pages = this.build(c, this.after);
    this.page = Math.max(0, this.pages.findIndex((p) => p.id === id));
    if (!this.isOpen) return;
    this.render();
    this.actions.changed();
  }

  /** Występ czekający na odpowiedź na bieżącej stronie. */
  private offer(): CampaignGig | null {
    const g = this.c && this.pages[this.page]?.id === 'gig' ? gigAfter(this.c, this.after) : undefined;
    return g?.state === 'offer' ? g : null;
  }

  /** Rozstaje (0.6.22): droga na etap `after`, dopóki nie zagrano na nim żadnego utworu. */
  private fork(): { title: string; artist: string }[] | null {
    const c = this.c;
    if (!c || this.after < 1 || this.after >= c.stages || c.finished || c.stage !== this.after || roadAt(c.events, this.after)) return null;
    if (c.songs.some((s) => s.stage === this.after && s.plays > 0)) return null;
    return this.actions.festSongs(c, this.after);
  }
  private get atFork(): boolean {
    return this.pages[this.page]?.id === 'road' && !!this.fork();
  }

  private async takeRoad(): Promise<void> {
    const c = this.c!;
    if (this.busy) return;
    this.busy = true;
    const r = await this.actions.road(c, this.after, this.accept ? 'fest' : 'calm');
    this.busy = false;
    if ('error' in r) return this.fail(r.error);
    this.c = r.camp;
    this.error = '';
    if (!this.isOpen) return;
    this.actions.sfx('confirm');
    this.page++;
    this.render();
    this.actions.changed();
  }

  private roadPage(c: CampaignState, after: number): Page {
    const fest = this.fork();
    const chosen = roadAt(c.events, after);
    const calm = c.songs.filter((s) => s.stage === after).sort((a, b) => a.pos - b.pos);
    const list = (songs: { title: string; artist: string }[]): string => songs.map((s) => `<div><b>${esc(s.title)}</b> <i>${esc(s.artist)}</i></div>`).join('');
    const mult = FEST_PAY.toLocaleString(this.actions.lang() === 'pl' ? 'pl-PL' : 'en-US');
    const bus = this.actions.bus();
    return {
      id: 'road',
      title: t(fest ? 'road.title' : 'story.road'),
      art: fest ? '' : `<div class="st-bus">${bus.art}<span>${esc(bus.name)}</span></div>`,
      body: fest
        ? par(t('road.text')) +
          `<div class="st-fork"><div class="st-songs"><span>${esc(t('road.fest'))} · ${esc(t('road.festPay', { mult }))}</span>${list(fest)}</div><div class="st-songs"><span>${esc(t('road.calm'))}</span>${list(calm)}</div></div>`
        : par(roadText(c.seed, after, this.actions.lang())) + (chosen ? `<div class="st-gigst">${esc(t(chosen === 'fest' ? 'road.wasFest' : 'road.wasCalm', { mult }))}</div>` : ''),
    };
  }

  private async answer(): Promise<void> {
    const c = this.c;
    const gig = this.offer();
    if (!c || !gig || this.busy) return;
    const yes = this.accept;
    if (yes && !this.actions.has(gig, c)) return this.fail('camp.gigMissing');
    this.busy = true;
    const r = await this.actions.answer(c, gig, yes);
    this.busy = false;
    if ('error' in r) return this.fail(r.error);
    this.c = r.camp;
    this.error = '';
    if (!this.isOpen) return;
    const now = gigAfter(r.camp, this.after);
    if (yes && now) return this.actions.playGig(r.camp, now);
    this.actions.sfx('back');
    this.page++;
    this.render();
    this.actions.changed();
  }

  private fail(key: TKey): void {
    this.error = t(key);
    this.actions.sfx('error');
    if (this.isOpen) this.render();
  }

  private gigPage(c: CampaignState, g: CampaignGig): Page {
    const lang = this.actions.lang();
    const len = this.actions.length(g.song.id);
    const stage = gigStage(g.stage, c.stages);
    const pay = (stars: number): number => gigPay(g, { stars, accuracy: 1, crowd: 1, won: true }, stage, len);
    const row = (label: string, value: string): string => `<div class="st-term"><span>${esc(label)}</span><b>${value}</b></div>`;
    const tier = venueTier(Math.min(g.stage, c.stages - 1), c.stages);
    const art =
      g.kind === 'sponsor' ? contractArt(c.seed + g.stage * 31) : g.kind === 'crowd' || g.kind === 'finale' ? venueArt(g.kind === 'finale' ? 7 : tier, c.seed + g.stage * 31, true) : gigArt(g.kind, c.seed + g.stage);
    const open = g.state === 'offer' || g.state === 'accepted';
    const result = (): string => {
      if (g.state === 'declined') return t('gig.st.declined');
      if (g.state === 'lost') return t('gig.lostText', { uc: formatScore(g.paid) });
      if (g.kind === 'charity') return t('gig.doneCharity', { stars: g.stars, pct: Math.round(g.stars * CHARITY_FAME * 100) });
      return t('gig.doneText', { stars: g.stars, uc: formatScore(g.paid) });
    };
    const terms = open
      ? (g.kind === 'charity' ? '' : row(t(['crowd', 'radio', 'critic', 'street'].includes(g.kind) ? 'gig.payMax' : 'gig.pay'), `${formatScore(pay(3))} / ${ucHtml(pay(5))}`)) +
        (g.rival ? row(t('gig.rivalScore', { nick: g.rival.nick }), formatScore(g.rival.score)) + row(t('gig.stake'), ucHtml(g.stake ?? 0)) : '') +
        (g.state === 'accepted' ? `<div class="st-gigst">${esc(t('gig.acceptedText'))}</div>` : '')
      : `<div class="st-gigst">${esc(result())}</div>`;
    const rule = t(`gig.rule.${g.kind}` as TKey, { mult: (g.mult ?? FINALE_MULT).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-US'), win: BET_WIN, level: t(`diff.${g.difficulty}` as TKey) });
    return {
      id: 'gig',
      title: t(`gig.k.${g.kind}` as TKey),
      art,
      body:
        par(gigText(c.seed, g.stage, g.kind, lang, { song: g.song.title, nick: g.rival?.nick ?? '' })) +
        `<div class="st-gig"><b>${esc(g.song.title)}</b><i>${esc(g.song.artist)}${len ? ` · ${formatTime(len / 1000)}` : ''}</i></div>` +
        `<div class="st-rule">${esc(rule)}</div>${terms}`,
    };
  }

  private venuePage(c: CampaignState, stage: number): Page {
    const songs = c.songs.filter((s) => s.stage === stage).sort((a, b) => a.pos - b.pos);
    return {
      id: 'venue',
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
      id: 'stats',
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
        { id: 'story', title: c.name, art: vanArt(c.seed), body: par(introText(c.seed, lang, { name: c.name, venue: this.actions.venue(c, 0) })) + par(t('story.rules', { need: STAGE_STARS })) },
        this.venuePage(c, 0),
      ];
    const stage = after - 1;
    const songs = c.songs.filter((s) => s.stage === stage);
    // Ocena i przedpłata z chwili zaliczenia; kampanie sprzed 0.4.58 ich nie mają, więc liczymy z gwiazdek.
    const ev = stageEvent(c, after);
    const grade = ev?.grade ?? stageGrade(songs);
    const best = songs.filter((s) => s.passed).sort((a, b) => b.stars - a.stars || b.accuracy - a.accuracy)[0] ?? songs[0];
    const texts = stageText(c.seed, stage, c.stages, grade, lang, { venue: this.actions.venue(c, stage), best: best?.title ?? c.name });
    const pages: Page[] = [
      {
        id: 'story',
        title: t('story.cleared', { n: after }),
        art: venueArt(venueTier(stage, c.stages), c.seed + stage, grade === 'great'),
        body: `<div class="st-grade ${grade}"><b>${esc(t(`story.grade.${grade}` as TKey))}</b><span>★ ${ev?.stars ?? stageStars(songs)}/${songs.length * 5}</span></div>${texts.map(par).join('')}<div class="st-press">${esc(pressText(c.seed, stage, grade, lang))}</div>`,
      },
    ];
    const gig = gigAfter(c, after);
    if (after < c.stages) {
      const sp = sponsorOf(c.seed, stage);
      pages.push({
        id: 'contract',
        title: t('story.contract'),
        art: contractArt(c.seed + stage),
        body:
          `<div class="st-venue">${esc(sp.name)}</div><div class="st-desc">${esc(sp[lang])}</div>` +
          par(t(`story.offer.${grade}` as TKey, { sponsor: sp.name, venue: this.actions.venue(c, after) })) +
          `<div class="st-deal">${esc(dealText(c.seed, stage, lang, sp.name))}</div><div class="st-pay"><span>${esc(t('story.advance'))}</span>${ucHtml(ev?.sponsor ?? sponsorAdvance(after, grade))}</div>`,
      });
      if (gig) pages.push(this.gigPage(c, gig));
      pages.push(this.roadPage(c, after));
      pages.push(this.venuePage(c, after));
      return pages;
    }
    if (gig) pages.push(this.gigPage(c, gig));
    const tg = tourGrade(c);
    pages.push({
      id: 'finale',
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
    const fork = this.atFork;
    const offer = fork || this.offer();
    this.el.innerHTML =
      `<div class="hx-frame cmp-frame"><div class="hx-title">${esc(pg.title)}</div>` +
      `<div class="st-main">${pg.art ? `<div class="st-art">${pg.art}</div>` : ''}<div class="st-text">${pg.body}</div></div>` +
      `<div class="st-foot"><div class="st-dots">${this.pages.map((_, i) => `<span data-page="${i}" class="${i === this.page ? 'on' : ''}"></span>`).join('')}</div>` +
      (offer
        ? `<div class="st-answer">${this.error ? `<em>${esc(this.error)}</em>` : ''}<div data-answer="yes" class="${this.accept ? 'on' : ''}">${esc(t(fork ? 'road.fest' : 'gig.accept'))}</div><div data-answer="no" class="${this.accept ? '' : 'on'}">${esc(t(fork ? 'road.calm' : 'gig.decline'))}</div></div>`
        : `<div class="st-next">${esc(t(last ? (this.after >= c.stages ? 'story.end' : 'story.play') : 'story.next'))}</div>`) +
      `</div></div><div class="screen-hint">${esc(t(offer ? 'gig.hint' : 'story.hint'))}</div>`;
  }

  private go(i: number): void {
    if (i < 0 || i >= this.pages.length || i === this.page) return;
    this.page = i;
    this.error = '';
    this.actions.sfx('move');
    this.render();
  }

  nav(n: Nav): void {
    if (this.busy) return;
    if (this.offer() || this.atFork) {
      // Przyciski stoją obok siebie: ← → wybiera (↑ ↓ też, dla gitary), strony pod PgUp / PgDn.
      if (n === 'up' || n === 'down' || n === 'left' || n === 'right') {
        this.accept = n === 'left' || n === 'right' ? n === 'left' : !this.accept;
        this.actions.sfx('move');
        return this.render();
      }
      if (n === 'confirm') return void (this.atFork ? this.takeRoad() : this.answer());
    }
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
