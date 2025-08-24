
import { Vibe, LayerType, BlendMode, TextPreset } from '../types';

export const VIBES: Vibe[] = ['Default', 'Ethereal', 'Glitch', 'Brutalist', 'Textile', 'Fiesta'];

type VibeSettings = {
    global: object,
    layers: {
        [key in LayerType]?: {
            layer: object,
            settings: object
        }
    }
}

const VIBE_PRESETS: Record<Vibe, VibeSettings> = {
    'Default': {
        global: {
            driftSpeed: 0.2,
            audioReactivityEnabled: true,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: { color1: '#0d0212', color2: '#0b213b', color3: '#32103a', noiseAmount: 0.05, audioReactivity: 0.5, scanLinesStrength: 0 }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 0.7, blendMode: BlendMode.NORMAL },
                settings: { pixelation: 0, blur: 0, zoom: 1, saturate: 100, contrast: 100 }
            },
            [LayerType.USER_VIDEO]: {
                layer: { visible: true, opacity: 0.7, blendMode: BlendMode.SCREEN },
                settings: { speed: 1 }
            },
            [LayerType.PARTICLE]: {
                layer: { visible: false, opacity: 1, blendMode: BlendMode.SCREEN },
                settings: { behavior: 'Spray', gravity: 0.05, trail: 0.1, spawnRate: 4, lifespan: 100 }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.SCREEN },
                settings: { activeSlotIndex: 0 }
            },
            [LayerType.TEXT]: {
                layer: { visible: false, opacity: 0.8, blendMode: BlendMode.DIFFERENCE },
                settings: { preset: TextPreset.DEV_PANEL }
            },
            [LayerType.ANT]: {
                layer: { visible: false, opacity: 1, blendMode: BlendMode.NORMAL },
                settings: {}
            },
        }
    },
    'Ethereal': {
        global: {
            driftSpeed: 0.1,
            audioReactivityEnabled: true,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: { color1: '#1c1d3a', color2: '#3a1c38', color3: '#1c3a39', noiseAmount: 0.1, audioReactivity: 0.3, vignetteStrength: 2.0 }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 0.8, blendMode: BlendMode.SOFT_LIGHT },
                settings: { pixelation: 0, blur: 5, zoom: 1.1, saturate: 110 }
            },
            [LayerType.USER_VIDEO]: {
                layer: { visible: true, opacity: 0.5, blendMode: BlendMode.SCREEN },
                settings: { speed: 0.7 }
            },
            [LayerType.PARTICLE]: {
                layer: { visible: true, opacity: 0.8, blendMode: BlendMode.COLOR_DODGE },
                settings: { behavior: 'Swarm', gravity: -0.01, trail: 0.2, spawnRate: 200, lifespan: 300, swarmCohesion: 0.005, perlinStrength: 1.0, color: '#a7d8ff' }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: false },
                settings: {}
            },
            [LayerType.TEXT]: {
                layer: { visible: false, opacity: 0.5, blendMode: BlendMode.LIGHTEN },
                settings: { preset: TextPreset.ANALOG, color: '#e0f7ff', fontSize: 10, speed: 0.5 }
            },
            [LayerType.ANT]: {
                layer: { visible: false },
                settings: {}
            },
        }
    },
    'Glitch': {
        global: {
            driftSpeed: 1.5,
            audioReactivityEnabled: true,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: { color1: '#000000', color2: '#1a0000', color3: '#001a1a', noiseAmount: 0.3, audioReactivity: 1.0, scanLinesStrength: 0.3 }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.EXCLUSION },
                settings: { pixelation: 30, blur: 0, saturate: 150, contrast: 120 }
            },
             [LayerType.USER_VIDEO]: {
                layer: { visible: true, opacity: 0.8, blendMode: BlendMode.DIFFERENCE },
                settings: { speed: 2.0 }
            },
            [LayerType.PARTICLE]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.NORMAL },
                settings: { behavior: 'Spray', perlinStrength: 5, shape: 'square', trail: 0.6, color: '#00ff00', colorFromAudio: false, spawnRate: 20, gravity: 0, lifespan: 150, bounce: true }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: false },
                settings: {}
            },
            [LayerType.TEXT]: {
                layer: { visible: true, opacity: 0.5, blendMode: BlendMode.DIFFERENCE },
                settings: { preset: TextPreset.MATRIX, color: '#ff0000', fontSize: 14, speed: 3, glitchFactor: 0.2 }
            },
            [LayerType.ANT]: {
                layer: { visible: false },
                settings: {}
            },
        }
    },
    'Brutalist': {
        global: {
            driftSpeed: 0.8,
            audioReactivityEnabled: false,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: { color1: '#e0e0e0', color2: '#111111', color3: '#a0a0a0', gradientAngle: 0, noiseAmount: 0.3, vignetteStrength: 3, audioReactivity: 0.2, scanLinesStrength: 0.2, vignetteShape: 'square' }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 0.9, blendMode: BlendMode.HARD_LIGHT },
                settings: { pixelation: 25, saturate: 0, contrast: 150, blur: 0 }
            },
            [LayerType.USER_VIDEO]: {
                layer: { visible: false },
                settings: {}
            },
            [LayerType.PARTICLE]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.NORMAL },
                settings: { behavior: 'Spray', shape: 'square', gravity: 0.8, trail: 0.4, color: '#000000', spawnRate: 10, lifespan: 50, bounce: true }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: false },
                settings: {}
            },
            [LayerType.TEXT]: {
                layer: { visible: true, opacity: 0.7, blendMode: BlendMode.EXCLUSION },
                settings: { preset: TextPreset.DEV_PANEL, color: '#FFFFFF', fontSize: 10 }
            },
            [LayerType.ANT]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.NORMAL },
                settings: { rule: 'RL', speed: 10, antCount: 2 }
            },
        }
    },
    'Textile': {
        global: {
            driftSpeed: 0.05,
            audioReactivityEnabled: true,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: {
                    color1: '#6b2d26', color2: '#2a6ac9', color3: '#e6c86e',
                    gradientAngle: 135, noiseAmount: 0.1, vignetteStrength: 1.5,
                    audioReactivity: 0.4, vignetteShape: 'circle', scanLinesStrength: 0.1
                }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 0.6, blendMode: BlendMode.OVERLAY },
                settings: { blur: 1, saturate: 120, contrast: 110, pixelation: 4 }
            },
            [LayerType.USER_VIDEO]: {
                layer: { visible: true, opacity: 0.5, blendMode: BlendMode.LIGHTEN },
                settings: { speed: 0.8 }
            },
            [LayerType.PARTICLE]: {
                layer: { visible: true, opacity: 0.9, blendMode: BlendMode.SCREEN },
                settings: {
                    behavior: 'Cloth', stiffness: 0.08, iterations: 5, gravity: 0.05, perlinStrength: 0.7,
                    connectParticles: true, trail: 0.05, color: '#f2e5c9'
                }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: true, opacity: 0.8, blendMode: BlendMode.NORMAL },
                settings: { activeSlotIndex: 1 } // Crystal growth
            },
            [LayerType.TEXT]: {
                layer: { visible: false, opacity: 0.4, blendMode: BlendMode.DIFFERENCE },
                settings: { preset: TextPreset.SYMBOLS, color: '#ffffff', fontSize: 12, speed: 0.2 }
            },
            [LayerType.ANT]: {
                layer: { visible: false },
                settings: {}
            },
        }
    },
    'Fiesta': {
        global: {
            driftSpeed: 2.0,
            audioReactivityEnabled: true,
        },
        layers: {
            [LayerType.BACKGROUND]: {
                layer: { visible: true, opacity: 1 },
                settings: {
                    color1: '#ff8c00', color2: '#ff4500', color3: '#ffd700',
                    gradientAngle: 90, noiseAmount: 0.15, vignetteStrength: 2.5,
                    vignetteShape: 'circle', audioReactivity: 0.8, scanLinesStrength: 0,
                }
            },
            [LayerType.IMAGE]: {
                layer: { visible: true, opacity: 0.8, blendMode: BlendMode.HARD_LIGHT },
                settings: { saturate: 180, contrast: 140, hue: 10, blur: 1, pixelation: 0 }
            },
            [LayerType.USER_VIDEO]: {
                layer: { visible: true, opacity: 0.7, blendMode: BlendMode.COLOR_BURN },
                settings: { speed: 1.5 }
            },
            [LayerType.PARTICLE]: {
                layer: { visible: true, opacity: 1, blendMode: BlendMode.SCREEN },
                settings: {
                    behavior: 'Spray', spawnRate: 25, lifespan: 80, gravity: -0.1,
                    size: 4, sizeVariance: 3, trail: 0.1, color: '#ffff00',
                    colorFromAudio: true, shape: 'circle', bounce: true,
                    connectParticles: false,
                }
            },
            [LayerType.SCRIPT]: {
                layer: { visible: false },
                settings: {}
            },
            [LayerType.TEXT]: {
                layer: { visible: false, opacity: 0.9, blendMode: BlendMode.OVERLAY },
                settings: { preset: TextPreset.HUD, color: '#ffffff', fontSize: 20 }
            },
            [LayerType.ANT]: {
                layer: { visible: false },
                settings: {}
            },
        }
    }
}

export const getVibeSettings = (vibe: Vibe): VibeSettings => {
    return VIBE_PRESETS[vibe] || VIBE_PRESETS['Default'];
}
