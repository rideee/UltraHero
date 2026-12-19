import { describe, expect, it } from 'vitest';
import { gaugeIcon, micIcon, originIcon, robotIcon, stemIcon, ucIcon } from './icons';
import { buttonIconSvg, iconize, stripIcons } from './buttonIcons';
import { deviceIcon, strumIcon, tourIcon } from './playIcons';
import { contractArt, gigArt, vanArt, venueArt } from './campaignArt';

describe('interface symbols', () => {
  it('keeps inline artwork bounded without a container rule', () => {
    const icons = [robotIcon(), stemIcon(), gaugeIcon(), micIcon(), originIcon('linked'), ucIcon,
      deviceIcon('guitar'), deviceIcon('keyboard'), deviceIcon('gamepad'), strumIcon(false), tourIcon()];
    for (const icon of icons) {
      expect(icon).toMatch(/<svg [^>]*width="\d+" height="\d+"/);
      expect(icon).not.toContain('crispEdges');
    }
  });

  it('renders the controller tokens while preserving text labels', () => {
    for (const key of ['A','B','X','Y','LB','RB','g0','g1','g2','g3','g4','view','strum','dpad']) {
      const token = '\ue000' + key + '\ue001';
      expect(iconize(token)).toBe(buttonIconSvg(key));
      expect(iconize(token)).toContain('<svg');
      expect(stripIcons(token)).toBe(key);
    }
  });

  it('renders deterministic story scenes for all tour tiers and gigs', () => {
    for (let tier = 0; tier < 8; tier++) {
      expect(venueArt(tier, 9)).toBe(venueArt(tier, 9));
      expect(venueArt(tier, 9, true)).not.toMatch(/undefined|NaN/);
    }
    const cards = [contractArt(19), vanArt(19), ...(['radio','bet','charity','sound'] as const).map(kind => gigArt(kind, 19))];
    expect(new Set(cards).size).toBe(cards.length);
  });
});
