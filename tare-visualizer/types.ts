
export enum LayerType {
  IMAGE = 'Image',
  USER_VIDEO = 'Video',
  PARTICLE = 'Particle',
  SCRIPT = 'Script',
  ANT = 'Ant',
  TEXT = 'Text',
  BACKGROUND = 'Background',
  HTML = 'HTML',
  CUSTOM_TEXT = 'Custom Text',
  DVD = 'DVD',
}

export enum BlendMode {
  NORMAL = 'normal',
  MULTIPLY = 'multiply',
  SCREEN = 'screen',
  OVERLAY = 'overlay',
  DARKEN = 'darken',
  LIGHTEN = 'lighten',
  COLOR_DODGE = 'color-dodge',
  COLOR_BURN = 'color-burn',
  HARD_LIGHT = 'hard-light',
  SOFT_LIGHT = 'soft-light',
  DIFFERENCE = 'difference',
  EXCLUSION = 'exclusion',
  HUE = 'hue',
  SATURATION = 'saturation',
  COLOR = 'color',
  LUMINOSITY = 'luminosity',
}

export type Vibe = 'Default' | 'Ethereal' | 'Glitch' | 'Brutalist' | 'Textile' | 'Fiesta';

export interface AudioAnalysisData {
  low: number; // 0-1 value
  mid: number; // 0-1 value
  high: number; // 0-1 value
  overall: number; // 0-1 value
  beat: boolean; // true on beat detection
  detectedBpm: number;
}

// Effects for a single image, reusable
export interface SingleImageEffectProps {
  hue: number; // 0-360
  contrast: number; // 0-200
  saturate: number; // 0-200
  blur: number; // 0-20
  zoom: number; // 0.5 - 5
  panX: number; // -1 to 1
  panY: number; // -1 to 1
  mirror: boolean;
  pixelation: number; // 0 to 64
}

// A slot in the unified image layer
export interface ImageSlot extends SingleImageEffectProps {
  id: string;
  url: string;
  source: 'user' | 'stock';
  query: string; // for stock images
  repo: string; // for user images
}

// Settings for the unified Image Layer
export interface ImageLayerSettings {
  type: LayerType.IMAGE;
  slots: ImageSlot[];
  layout: 'single' | 'grid2x2' | 'grid1x2';
  spacing: number;
  activeSlotIndex: number | null;
}

// Settings for User Video Layer
export interface UserVideoLayerSettings {
  type: LayerType.USER_VIDEO;
  repo: string;
  url: string;
  speed: number; // Playback speed, 1 is normal
  zoom: number; // 0.5 - 5
  panX: number; // -1 to 1
  panY: number; // -1 to 1
}


// Settings for Particle Layer
export type ParticleBehavior = 'Spray' | 'Swarm' | 'Cloth' | 'River';

export interface ParticleLayerSettings {
  type: LayerType.PARTICLE;
  behavior: ParticleBehavior;
  // Common
  size: number;
  sizeVariance: number;
  trail: number; // 0 to 1
  color: string;
  colorFromAudio: boolean;
  shape: 'circle' | 'square';
  perlinStrength: number;
  connectParticles: boolean;
  // Spray
  spawnRate: number;
  lifespan: number;
  gravity: number;
  bounce: boolean;
  // Cloth
  stiffness?: number;
  damping?: number;
  iterations?: number; // cloth only
  // Swarm
  swarmCohesion?: number;
  // River
  flowSpeed?: number;
  rockSize?: number;
  eddyStrength?: number;
  rockPositionX?: number; // Normalized 0-1
  rockPositionY?: number; // Normalized 0-1
}

// Settings for Script Layer
export interface ScriptParam {
  name: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  tooltip?: string;
}

export interface ScriptSlot {
  id: string;
  prompt: string;
  jsContent: string;
  params?: ScriptParam[];
}

export interface ScriptLayerSettings {
  type: LayerType.SCRIPT;
  scriptSlots: ScriptSlot[];
  activeSlotIndex: number;
}

// Settings for Ant Layer
export interface LangtonsAntLayerSettings {
  type: LayerType.ANT;
  speed: number; // steps per frame
  antCount: number;
  rule: string;
}

// Settings for DVD Layer
export interface DvdLayerSettings {
    type: LayerType.DVD;
    chaos: number;
    speed: number;
    scale: number;
    changeColorOnHit: boolean;
}


// Settings for Text Layer
export enum TextPreset {
    MATRIX = 'Matrix',
    HUD = 'HUD',
    ANALOG = 'Analog',
    DEV_PANEL = 'Dev Panel',
    SYMBOLS = 'Symbols',
}

export interface TextLayerSettings {
  type: LayerType.TEXT;
  preset: TextPreset;
  fontSize: number;
  color: string;
  speed?: number; // Controls scroll/animation speed
  glitchFactor?: number; // 0-1, for Matrix preset
  zoom?: number; // For HUD preset
}

// Settings for Custom Text Layer
export enum FontFamily {
    MANROPE = 'Manrope',
    ROBOTO_MONO = 'Roboto Mono',
    PLAYFAIR_DISPLAY = 'Playfair Display',
    ANTON = 'Anton',
    BUNGEE = 'Bungee',
    VT323 = 'VT323',
}

export interface CustomTextLayerSettings {
    type: LayerType.CUSTOM_TEXT;
    text: string;
    fontSize: number;
    structuralIntegrity: number; // 0-1
    gravitationalAnomaly: number; // -1 to 1
    temporalEchoes: number; // 0-1 (will map to alpha)
    fluidDynamics: number; // 0-1 (strength)
    color: string;
    fontFamily: FontFamily;
}


// Settings for Background Layer
export interface BackgroundLayerSettings {
    type: LayerType.BACKGROUND;
    color1: string;
    color2: string;
    color3: string;
    gradientAngle: number; // 0-360
    noiseAmount: number; // 0-1
    vignetteStrength: number; // 0-5
    vignetteShape: 'circle' | 'square';
    scanLinesStrength: number; // 0-2
}

// Settings for HTML Layer
export interface HtmlLayerSettings {
    type: LayerType.HTML;
    url: string;
    isMapMode: boolean;
    lat: number;
    lon: number;
    zoom: number;
}


export type LayerSettings = ImageLayerSettings | UserVideoLayerSettings | ParticleLayerSettings | ScriptLayerSettings | LangtonsAntLayerSettings | BackgroundLayerSettings | TextLayerSettings | HtmlLayerSettings | CustomTextLayerSettings | DvdLayerSettings;

export interface Layer {
  id:string;
  name: string;
  type: LayerType;
  opacity: number;
  blendMode: BlendMode;
  visible: boolean;
  audioReactivity: number;
  settings: LayerSettings;
}

export interface GlobalSettings {
    bpm: number;
    driftSpeed: number; // 0 to 2
    bpmMode: 'auto' | 'manual' | 'locked';
    vibe: Vibe;
    gain: number;
    lowMidThreshold: number;
    midHighThreshold: number;
    audioReactivityEnabled: boolean;
}

export type IconName = 'eye' | 'eye-off' | 'drag' | 'search' | 'play' | 'sparkles' | 'random' | 'ant' | 'trash' | 'wrench' | 'microphone' | 'text' | 'preview' | 'lock' | 'unlock' | 'plus' | 'chevron-down' | 'chevron-up' | 'chevron-left' | 'chevron-right' | 'check-circle' | 'circle-outline' | 'fire' | 'reset' | 'flower' | 'map' | 'dvd';
