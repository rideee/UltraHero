import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SHOP_ITEMS, SHOP_KINDS } from './shop.mjs';
import { rollWorn, sparkLook, SPARK_LOOKS, TRACK_LOOKS, ULTRA_LOOKS } from '../src/game/shopLook';
import { BADGES } from '../src/nickBadges';
import { setLanguage, t } from '../src/i18n';

describe('sklep', () => {
  it('domyślny ogień i klasyczne iskry są dostępne bez zakupu', () => {
    expect(sparkLook({}).flame).toBe(true);
    expect(sparkLook({ sparks: 'sparksBlaze' })).toBe(sparkLook({}));
    expect(sparkLook({ sparks: 'sparksClassic' })).toEqual({ shape: 'dot', size: 1 });
    expect(sparkLook({ sparks: 'sparksFire' }).flame).toBeFalsy();
    expect(SHOP_ITEMS.filter(x => !x.price).map(x => x.id)).toEqual(['sparksClassic', 'frameSteel', 'frameBlue', 'bannerNight', 'bannerSunset', 'bannerBrick', 'bannerSteel']);
  });
  it('każda rzecz ma cenę, nazwę w obu językach i wygląd', () => {
    const css = readFileSync('src/nicks.css', 'utf8');
    const page = readFileSync('src/looks.css', 'utf8');
    const hud = readFileSync('src/hudStyles.css', 'utf8');
    const looks = { track: TRACK_LOOKS, ultra: ULTRA_LOOKS, sparks: SPARK_LOOKS };
    expect(new Set(SHOP_ITEMS.map((x) => x.id)).size).toBe(SHOP_ITEMS.length);
    for (const x of SHOP_ITEMS) {
      expect(SHOP_KINDS).toContain(x.kind);
      if (x.price) expect(x.price).toBeGreaterThanOrEqual(1000);
      for (const lang of ['pl', 'en']) {
        setLanguage(lang);
        expect(t(`shop.${x.id}`)).not.toContain('shop.');
        expect(t(`shop.${x.id}`)).toBeTruthy();
      }
      if (x.kind === 'nick') expect(css).toContain(`.nk-${x.id}`);
      else if (x.kind === 'hud') expect(hud).toContain(`.hs-${x.id} `);
      else if (x.kind === 'badge') expect(BADGES).toHaveProperty(x.id);
      else if (x.kind === 'frame' || x.kind === 'banner') expect(page).toContain(`.${x.kind === 'frame' ? 'fr' : 'bn'}-${x.id} `.trimEnd());
      else if (x.kind !== 'title') expect(looks[x.kind]).toHaveProperty(x.id);
    }
  });

  it('losowy wygląd: tylko kupione, bez powtórki pod rząd', () => {
    const owned = ['trackLava', 'trackNeon', 'trackIce', 'ultraGold'];
    const worn = { track: 'random', ultra: 'ultraGold', nick: 'nickRed' };
    let last = {};
    for (let i = 0; i < 50; i++) {
      const now = rollWorn(worn, { owned }, last);
      expect(owned).toContain(now.track);
      expect(now.track).not.toBe(last.track);
      expect(now).toMatchObject({ ultra: 'ultraGold', nick: 'nickRed' });
      last = now;
    }
    expect(rollWorn(worn, { owned: [] }).track).toBeUndefined();
  });

  it('losowy z ulubionych: tylko kupione z serduszkiem, a bez serduszek wszystkie kupione (0.6.8)', () => {
    const owned = ['trackLava', 'trackNeon', 'trackIce'];
    const seen = (fav) => new Set(Array.from({ length: 60 }, () => rollWorn({ track: 'randomFav' }, { owned, fav }).track));
    expect(seen(['trackLava', 'trackIce', 'ultraGold', 'trackSpace'])).toEqual(new Set(['trackLava', 'trackIce']));
    expect(seen([])).toEqual(new Set(owned));
  });
});
