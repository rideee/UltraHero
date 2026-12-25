/**
 * SKLEP (0.4.70, docs/kampania.md krok 7): rzeczy za Ultcoiny, tylko wygląd. ← → rodzaj, ↑ ↓ rzecz, Enter kupuje
 * (z pytaniem) albo zakłada; pierwszy wiersz każdej zakładki = zwykły wygląd za darmo. Po prawej podgląd na żywo.
 */
import { hudDemo } from '../hudStyles';
import { isRandom, poolOf, RANDOM, RANDOM_FAV, RANDOM_KINDS, RANDOM_MIN, SHOP_ITEMS, SHOP_KINDS, type ShopItem, type ShopKind, type ShopState } from '../../server/shop.mjs';
import { currentDevice, iconToken, t, type TKey } from '../i18n';
import { withBadge } from '../nickBadges';
import { bannerHtml, framed, paintNick } from '../nickLook';
import { ucHtml } from './campaignScreen';
import { favHeartIcon, favHeartOutline } from './icons';
import { esc, formatScore, Screen, type Nav } from './screens';
import { ShopPreview } from './shopPreview';

export interface ShopActions {
  owner(): { nick: string; color: string; avatar?: string } | null;
  state(): ShopState & { ultcoins: number };
  /** Świeży stan z serwera (zakupy mogły być na /stats). */
  refresh(): Promise<void>;
  buy(item: string): Promise<void>;
  wear(kind: ShopKind, item: string | null): Promise<void>;
  /** Serduszko przy rzeczy. */
  favorite(item: string, on: boolean): Promise<void>;
  favoriteKeys(): string[];
  sfx(kind: 'move' | 'confirm' | 'back' | 'error'): void;
  close(): void;
}

export class ShopScreen extends Screen {
  private kind: ShopKind = 'nick';
  private sel = 0;
  private ask: { item: ShopItem; error: string } | null = null;
  private error = '';
  private busy = false;
  private preview = new ShopPreview();

  constructor(
    parent: HTMLElement,
    private actions: ShopActions,
  ) {
    super(parent, 'shop');
    this.el.addEventListener('click', (e) => {
      const el = e.target as HTMLElement;
      if (this.ask) {
        const act = el.closest<HTMLElement>('[data-ask]')?.dataset.ask;
        if (act === 'yes') this.nav('confirm');
        else if (act === 'no' || !el.closest('.si-box')) this.nav('back');
        return;
      }
      const tab = el.closest<HTMLElement>('[data-kind]')?.dataset.kind as ShopKind | undefined;
      if (tab) return this.setKind(tab);
      const row = el.closest<HTMLElement>('[data-i]');
      if (!row) return;
      const i = Number(row.dataset.i);
      if (el.closest('[data-fav]')) {
        this.sel = i;
        return this.toggleFav();
      }
      if (i === this.sel) return this.nav('confirm');
      this.sel = i;
      this.actions.sfx('move');
      this.render();
    });
  }

  show(): void {
    this.ask = null;
    this.error = '';
    this.busy = false;
    this.kind = 'nick';
    this.sel = 0;
    super.show();
    void this.actions.refresh().then(() => this.isOpen && !this.busy && this.render(), () => undefined);
  }

  hide(): void {
    super.hide();
    this.preview.stop();
  }

  private toggleFav(): void {
    const x = this.items()[this.sel];
    if (this.busy || !x || isRandom(x.id)) return;
    const on = !(this.actions.state().fav ?? []).includes(x.id);
    void this.run(() => this.actions.favorite(x.id, on), 'move');
  }

  key(e: KeyboardEvent): boolean {
    if (this.ask || e.repeat || !this.actions.favoriteKeys().includes(e.code)) return false;
    e.preventDefault();
    this.toggleFav();
    return true;
  }

  /** null = zwykły wygląd, `RANDOM` = losowy z kupionych, `RANDOM_FAV` = z ulubionych. */
  private items(): (ShopItem | null)[] {
    const random = RANDOM_KINDS.includes(this.kind) ? [RANDOM, RANDOM_FAV].map((id) => ({ id, kind: this.kind, price: 0 })) : [];
    return [null, ...random, ...SHOP_ITEMS.filter((x) => x.kind === this.kind)];
  }

  private owns(x: ShopItem | null, st: Pick<ShopState, 'owned' | 'fav'>): boolean {
    return !x || (isRandom(x.id) ? poolOf(x.id, st, this.kind).length >= RANDOM_MIN : x.price === 0 || st.owned.includes(x.id));
  }

  private setKind(k: ShopKind): void {
    if (k === this.kind) return;
    this.kind = k;
    this.sel = 0;
    this.error = '';
    this.actions.sfx('move');
    this.render();
  }

  render(): void {
    const st = this.actions.state();
    const who = this.actions.owner();
    const list = this.items();
    const old = this.el.querySelector('.shop-list');
    const scroll = old?.getAttribute('data-of') === this.kind ? old.scrollTop : 0;
    const name = (x: ShopItem | null): string => t((x ? `shop.${x.id}` : this.kind === 'sparks' ? 'shop.sparksBlaze' : 'shop.default') as TKey);
    const rows = list
      .map((x, i) => {
        const on = (st.worn[this.kind] ?? null) === (x?.id ?? null);
        const own = this.owns(x, st);
        const state = isRandom(x?.id) && !on ? `<span class="shop-own">${own ? '' : esc(t(`shop.${x!.id}Need` as TKey))}</span>` : on ? `<span class="shop-on">✔ ${esc(t('shop.worn'))}</span>` : own ? `<span class="shop-own">${esc(t(x?.price ? 'shop.owned' : 'shop.free'))}</span>` : ucHtml(x!.price, x!.price > st.ultcoins ? 'shop-poor' : '');
        const label = this.kind === 'nick' && x ? paintNick(esc(name(x)), x.id) : withBadge(esc(name(x)), x?.id);
        return `<div class="cmp-row shop-row${i === this.sel ? ' sel' : ''}" data-i="${i}">${!x || isRandom(x.id) ? '<i class="shop-fav"></i>' : `<i class="shop-fav" data-fav>${(st.fav ?? []).includes(x.id) ? favHeartIcon() : favHeartOutline()}</i>`}<span class="shop-n">${label}</span>${state}</div>`;
      })
      .join('');
    const cur = list[this.sel] ?? null;
    const own = isRandom(cur?.id) || this.owns(cur, st);
    const worn = { ...st.worn, [this.kind]: cur?.id };
    const track = this.kind === 'track' || this.kind === 'ultra' || this.kind === 'sparks';
    const face = who?.avatar ? `<img class="shop-face" src="${esc(who.avatar)}" alt="">` : `<b class="shop-face">${esc([...(who?.nick ?? '?')][0]!.toUpperCase())}</b>`;
    const page = this.kind === 'hud' ? hudDemo(cur?.id) : this.kind === 'frame' || this.kind === 'banner' ? `<div class="shop-page bn-in">${bannerHtml(worn.banner)}${framed(face, worn.frame)}</div>` : '';
    const title = worn.title ? `<div class="shop-title">${esc(t(`shop.${worn.title}` as TKey))}</div>` : '';
    const act = !own ? t('shop.doBuy') : cur && st.worn[this.kind] === cur.id ? t('shop.doOff') : t('shop.doWear');
    this.el.innerHTML =
      `<div class="hx-frame"><div class="hx-title">${esc(t('menu.shop'))}</div>` +
      `<div class="cmp-top"><div class="cmp-tabs shop-tabs">${SHOP_KINDS.map((k) => `<span data-kind="${k}" class="${k === this.kind ? 'on' : ''}">${esc(t(`shop.k.${k}`))}</span>`).join('')}</div>${ucHtml(st.ultcoins, 'cmp-bank')}</div>` +
      `<div class="shop-earn">${esc(t('shop.earn'))}</div>` +
      `<div class="shop-main"><div class="shop-list" data-of="${this.kind}">${rows}</div>` +
      `<div class="shop-view">${page}${track || this.kind === 'hud' ? '' : `<div class="shop-nick" style="color:${who?.color ?? '#fff'}">${paintNick(esc(who?.nick ?? ''), worn.nick, worn.badge)}</div>${title}`}` +
      `<div class="shop-desc">${esc(t((isRandom(cur?.id) ? `shop.d.${cur!.id}` : `shop.d.${this.kind}`) as TKey))}</div>${this.error ? `<div class="cmp-swerr">${esc(this.error)}</div>` : ''}</div></div></div>` +
      `<div class="screen-hint">${esc(t('shop.hint', { act, fav: currentDevice() === 'keyboard' ? (this.actions.favoriteKeys()[0] ?? '') : iconToken('view') }))}</div>` +
      this.askHtml(st.ultcoins);
    const box = this.el.querySelector<HTMLElement>('.shop-list')!;
    box.scrollTop = scroll;
    box.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
    if (track) {
      this.el.querySelector('.shop-view')!.prepend(this.preview.canvas);
      this.preview.show(worn, this.kind === 'ultra', st, this.kind === 'sparks');
    } else this.preview.stop();
  }

  private askHtml(bank: number): string {
    const a = this.ask;
    if (!a) return '';
    const row = (label: string, uc: number): string => `<div class="cmp-swrow"><span>${esc(label)}</span>${ucHtml(uc)}</div>`;
    const [yes, no] = t('shop.askHint').split(' · ');
    return (
      `<div class="cmp-infobox"><div class="si-box cmp-swap"><div class="cmp-swt">${esc(t('shop.ask'))}</div><div class="cmp-swsong"><b>${esc(t(`shop.${a.item.id}` as TKey))}</b></div>` +
      (a.error
        ? `<div class="cmp-swerr">${esc(a.error)}</div><div class="cmp-swbtn"><span data-ask="no">${esc(no!)}</span></div>`
        : `${row(t('shop.price'), a.item.price)}${row(t('shop.left'), bank - a.item.price)}<div class="cmp-swbtn"><span data-ask="yes">${esc(yes!)}</span><span data-ask="no">${esc(no!)}</span></div>`) +
      `</div></div>`
    );
  }

  private async run(job: () => Promise<void>, sound: 'confirm' | 'move' = 'confirm'): Promise<void> {
    this.busy = true;
    this.error = '';
    try {
      await job();
      this.actions.sfx(sound);
    } catch {
      this.error = t('shop.err');
      this.actions.sfx('error');
    }
    this.busy = false;
    this.ask = null;
    if (this.isOpen) this.render();
  }

  nav(n: Nav): void {
    if (this.busy) return;
    if (this.ask) {
      if (n === 'confirm' && !this.ask.error) {
        const { item } = this.ask;
        void this.run(() => this.actions.buy(item.id));
      } else if (n === 'back' || n === 'confirm') {
        this.ask = null;
        this.actions.sfx('back');
        this.render();
      }
      return;
    }
    const list = this.items();
    if (n === 'back') return this.actions.close();
    if (n === 'fav') return this.toggleFav();
    if (n === 'left' || n === 'right') {
      const i = SHOP_KINDS.indexOf(this.kind) + (n === 'left' ? -1 : 1);
      return this.setKind(SHOP_KINDS[(i + SHOP_KINDS.length) % SHOP_KINDS.length]!);
    }
    if (n === 'up' || n === 'down' || n === 'pageUp' || n === 'pageDown') {
      const step = n === 'up' ? -1 : n === 'down' ? 1 : n === 'pageUp' ? -8 : 8;
      const to = Math.max(0, Math.min(list.length - 1, this.sel + step));
      if (to === this.sel) return;
      this.sel = to;
      this.error = '';
      this.actions.sfx('move');
      return this.render();
    }
    if (n !== 'confirm') return;
    const st = this.actions.state();
    const x = list[this.sel] ?? null;
    if (x && isRandom(x.id) && !this.owns(x, st)) {
      this.error = t(`shop.${x.id}Need` as TKey);
      this.actions.sfx('error');
      return this.render();
    }
    if (this.owns(x, st)) {
      const off = !x || st.worn[this.kind] === x.id;
      return void this.run(() => this.actions.wear(this.kind, off ? null : x.id));
    }
    if (!x) return;
    const error = st.ultcoins < x.price ? t('shop.poor', { n: formatScore(x.price - st.ultcoins) }) : '';
    this.ask = { item: x, error };
    this.actions.sfx(error ? 'error' : 'confirm');
    this.render();
  }
}
