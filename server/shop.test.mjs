import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHOP_ITEMS, SHOP_KINDS } from './shop.mjs';
import { rollWorn, SPARK_LOOKS, TRACK_LOOKS, ULTRA_LOOKS } from '../src/game/shopLook';
import { setLanguage, t } from '../src/i18n';

describe('sklep', () => {
  it('każda rzecz ma cenę, nazwę w obu językach i wygląd', () => {
    const css = readFileSync('src/nicks.css', 'utf8');
    const looks = { track: TRACK_LOOKS, ultra: ULTRA_LOOKS, sparks: SPARK_LOOKS };
    expect(new Set(SHOP_ITEMS.map((x) => x.id)).size).toBe(SHOP_ITEMS.length);
    for (const x of SHOP_ITEMS) {
      expect(SHOP_KINDS).toContain(x.kind);
      expect(x.price).toBeGreaterThanOrEqual(1000);
      for (const lang of ['pl', 'en']) {
        setLanguage(lang);
        expect(t(`shop.${x.id}`)).not.toContain('shop.');
        expect(t(`shop.${x.id}`)).toBeTruthy();
      }
      if (x.kind === 'nick') expect(css).toContain(`.nk-${x.id}`);
      else if (x.kind !== 'title') expect(looks[x.kind]).toHaveProperty(x.id);
    }
  });

  it('losowy wygląd: tylko kupione, bez powtórki pod rząd', () => {
    const owned = ['trackLava', 'trackNeon', 'trackIce', 'ultraGold'];
    const worn = { track: 'random', ultra: 'ultraGold', nick: 'nickRed' };
    let last = {};
    for (let i = 0; i < 50; i++) {
      const now = rollWorn(worn, owned, last);
      expect(owned).toContain(now.track);
      expect(now.track).not.toBe(last.track);
      expect(now).toMatchObject({ ultra: 'ultraGold', nick: 'nickRed' });
      last = now;
    }
    expect(rollWorn(worn, []).track).toBeUndefined();
  });
});
