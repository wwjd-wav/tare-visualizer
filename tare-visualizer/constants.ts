
import { BlendMode, TextPreset, ParticleBehavior, FontFamily } from './types';

export const BLEND_MODES: BlendMode[] = [
  BlendMode.NORMAL,
  BlendMode.MULTIPLY,
  BlendMode.SCREEN,
  BlendMode.OVERLAY,
  BlendMode.DARKEN,
  BlendMode.LIGHTEN,
  BlendMode.COLOR_DODGE,
  BlendMode.COLOR_BURN,
  BlendMode.HARD_LIGHT,
  BlendMode.SOFT_LIGHT,
  BlendMode.DIFFERENCE,
  BlendMode.EXCLUSION,
  BlendMode.HUE,
  BlendMode.SATURATION,
  BlendMode.COLOR,
  BlendMode.LUMINOSITY,
];

export const LIMITED_BLEND_MODES: BlendMode[] = [
  BlendMode.NORMAL,
  BlendMode.SCREEN,
  BlendMode.MULTIPLY,
  BlendMode.OVERLAY,
  BlendMode.DIFFERENCE,
  BlendMode.EXCLUSION,
  BlendMode.COLOR_DODGE,
  BlendMode.LIGHTEN,
];

export const WEBPAGE_PRESETS = [
  { name: 'Tixy Land', url: 'https://tixy.land' },
  { name: 'Patatap', url: 'https://www.patatap.com' },
  { name: 'Zoomquilt', url: 'https://zoomquilt.org' },
  { name: 'Pointer Pointer', url: 'https://pointerpointer.com' },
  { name: 'Cameron\'s World', url: 'https://cameronsworld.net' },
  { name: 'Yvette\'s Bridal', url: 'https://yvettesbridalformal.p1r8.net/' },
  { name: 'Colliding Scopes', url: 'https://collidingscopes.github.io/ascii/' },
];

export const ANT_RULES: { [key: string]: string } = {
    'Classic Highway': 'RL',
    'Filled Triangle': 'RLLR',
    'Symmetric Pattern': 'LLRR',
    'Chaotic Growth': 'RLR',
    'Complex Highway': 'RRL',
};

export const TEXT_PRESETS: TextPreset[] = [TextPreset.DEV_PANEL, TextPreset.SYMBOLS, TextPreset.MATRIX, TextPreset.HUD, TextPreset.ANALOG];

export const PARTICLE_BEHAVIORS: ParticleBehavior[] = ['Spray', 'Swarm', 'Cloth', 'River'];

export const CUSTOM_TEXT_FONTS: FontFamily[] = [
    FontFamily.MANROPE,
    FontFamily.ROBOTO_MONO,
    FontFamily.PLAYFAIR_DISPLAY,
    FontFamily.ANTON,
    FontFamily.BUNGEE,
    FontFamily.VT323,
];

export const DVD_COLORS = ['#ff00ff', '#00ffff', '#ffff00', '#ff0000', '#00ff00', '#0000ff', '#ffffff'];
