
import React, { useRef, useEffect, useMemo, useCallback } from 'react';
import { ParticleLayerSettings, AudioAnalysisData, GlobalSettings, Layer, LayerType, BackgroundLayerSettings } from '../types';
import colornames from 'colornames';


const parseColor = (color: string): { r: number; g: number; b: number } | null => {
  if (!color) return null;

  // Handle named colors by converting them to hex
  const namedColorHex = colornames(color.toLowerCase());
  const effectiveColor = namedColorHex || color;

  // Handle hex colors
  if (effectiveColor.startsWith('#')) {
    let hex = effectiveColor.substring(1);
    if (hex.length === 3) {
      hex = hex.split('').map(char => char + char).join('');
    }
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return { r, g, b };
      }
    }
  }
  
  // Handle rgb/rgba colors (basic parsing)
  const rgbMatch = effectiveColor.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (rgbMatch) {
      const r = parseInt(rgbMatch[1], 10);
      const g = parseInt(rgbMatch[2], 10);
      const b = parseInt(rgbMatch[3], 10);
      if (!isNaN(r) && !isNaN(g) && !isNaN(b)) {
        return { r, g, b };
      }
  }

  return null; // Fallback if parsing fails
};

const rgbToHsl = (r: number, g: number, b: number): [number, number, number] => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s: number, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; // achromatic
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
        }
        h /= 6;
    }
    return [h, s, l];
};


// --- Start Simplex Noise ---
// https://github.com/jwagner/simplex-noise.js
// I've included this directly as we cannot add new dependencies.
const G2 = (3.0 - Math.sqrt(3.0)) / 6.0;
const G3 = 1.0 / 6.0;
const F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
const F3 = 1.0 / 3.0;
class SimplexNoise {
    p: Uint8Array;
    perm: Uint8Array;
    permMod12: Uint8Array;

    constructor(random: () => number = Math.random) {
        this.p = new Uint8Array(256);
        for (let i = 0; i < 256; i++) this.p[i] = i;
        let n = 256;
        while (n > 1) {
            n--;
            const k = Math.floor((n + 1) * random());
            const temp = this.p[n];
            this.p[n] = this.p[k];
            this.p[k] = temp;
        }
        this.perm = new Uint8Array(512);
        this.permMod12 = new Uint8Array(512);
        for (let i = 0; i < 512; i++) {
            this.perm[i] = this.p[i & 255];
            this.permMod12[i] = this.perm[i] % 12;
        }
    }
    
    noise3D(xin: number, yin: number, zin: number) {
        let n0, n1, n2, n3;
        const s = (xin + yin + zin) * F3;
        const i = Math.floor(xin + s);
        const j = Math.floor(yin + s);
        const k = Math.floor(zin + s);
        const t = (i + j + k) * G3;
        const X0 = i - t;
        const Y0 = j - t;
        const Z0 = k - t;
        const x0 = xin - X0;
        const y0 = yin - Y0;
        const z0 = zin - Z0;

        let i1, j1, k1, i2, j2, k2;
        if (x0 >= y0) {
            if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
            else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
            else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
        } else {
            if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
            else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
            else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        }

        const x1 = x0 - i1 + G3;
        const y1 = y0 - j1 + G3;
        const z1 = z0 - k1 + G3;
        const x2 = x0 - i2 + 2.0 * G3;
        const y2 = y0 - j2 + 2.0 * G3;
        const z2 = z0 - k2 + 2.0 * G3;
        const x3 = x0 - 1.0 + 3.0 * G3;
        const y3 = y0 - 1.0 + 3.0 * G3;
        const z3 = z0 - 1.0 + 3.0 * G3;

        const ii = i & 255;
        const jj = j & 255;
        const kk = k & 255;
        
        let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
        if (t0 < 0) n0 = 0.0;
        else { t0 *= t0; n0 = t0 * t0 * this.grad(this.perm[ii + this.perm[jj + this.perm[kk]]], x0, y0, z0); }

        let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
        if (t1 < 0) n1 = 0.0;
        else { t1 *= t1; n1 = t1 * t1 * this.grad(this.perm[ii + i1 + this.perm[jj + j1 + this.perm[kk + k1]]], x1, y1, z1); }
        
        let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
        if (t2 < 0) n2 = 0.0;
        else { t2 *= t2; n2 = t2 * t2 * this.grad(this.perm[ii + i2 + this.perm[jj + j2 + this.perm[kk + k2]]], x2, y2, z2); }
        
        let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
        if (t3 < 0) n3 = 0.0;
        else { t3 *= t3; n3 = t3 * t3 * this.grad(this.perm[ii + 1 + this.perm[jj + 1 + this.perm[kk + 1]]], x3, y3, z3); }

        return 32.0 * (n0 + n1 + n2 + n3);
    }
    
    grad(hash: number, x: number, y: number, z: number) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }
}
// --- End Simplex Noise ---

interface Particle {
  id: number;
  x: number; y: number; z: number;
  prevX: number; prevY: number; prevZ: number;
  vx: number; vy: number;
  life: number;
  initialLife: number;
  size: number;
  color: string;
  originX: number; originY: number;
  isPinned: boolean;
  behavior: ParticleLayerSettings['behavior'];
  flockId?: number;
}

interface Attractor {
    x: number; y: number;
    vx: number; vy: number;
    mass: number;
    spin: number;
}
interface Flock {
    id: number;
    x: number; y: number;
    vx: number; vy: number;
    color: string;
}
interface SwarmState {
    attractors: Attractor[];
    flocks: Flock[];
}

interface Triangle {
    p1: Particle;
    p2: Particle;
    p3: Particle;
    z: number;
    brightness: number;
}

const FADE_DURATION = 60; // frames to fade in/out
const FIRE_STATE_COLORS = [
    '#FFFFFF', '#FFFF00', '#FFD700', '#FFA500', '#FF4500', '#FF0000',
    '#FFFFE0', '#FFCC88', '#FF8C00', '#CD5C5C', '#8B0000', '#B22222',
];

interface ParticleLayerProps {
    layer: Layer;
    audioData: AudioAnalysisData;
    globalSettings: GlobalSettings;
    isBurning: boolean;
    backgroundLayerSettings?: BackgroundLayerSettings;
}

const ParticleLayer: React.FC<ParticleLayerProps> = ({ layer, audioData, globalSettings, isBurning, backgroundLayerSettings }) => {
  if (layer.settings.type !== LayerType.PARTICLE) return null;
  const { settings, audioReactivity } = layer;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeParticlesRef = useRef<Particle[]>([]);
  const fadingParticlesRef = useRef<Particle[]>([]);
  const lastBehaviorRef = useRef<ParticleLayerSettings['behavior'] | null>(null);
  const noiseRef = useRef(new SimplexNoise());
  const swarmStateRef = useRef<SwarmState | null>(null);
  const timeRef = useRef(0);
  const particleIdCounter = useRef(0);
  const vortexDirection = useRef(1);
  const lastBeatRef = useRef(false);

  const clothBaseColor = useMemo(() => {
    const parsed = parseColor(settings.color);
    if (parsed) return parsed;
    return { r: 255, g: 255, b: 255 }; // fallback to white
  }, [settings.color]);

  const createParticle = useCallback((x:number, y:number, z:number, life:number = 100, pBehavior? : ParticleLayerSettings['behavior']): Particle => ({
        id: particleIdCounter.current++,
        x, y, z, prevX: x, prevY: y, prevZ: z, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
        life, initialLife: life,
        size: 1, color: '#fff', originX: x, originY: y, isPinned: false,
        behavior: pBehavior || settings.behavior
  }), [settings.behavior]);


  // Reset/Transition effect for behavior changes
  useEffect(() => {
    if (isBurning) {
      activeParticlesRef.current = [];
      fadingParticlesRef.current = [];
      lastBehaviorRef.current = null;
      return;
    }
    if (lastBehaviorRef.current === settings.behavior) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width / (window.devicePixelRatio || 1);
    const height = canvas.height / (window.devicePixelRatio || 1);
    
    // Move current particles to fading list
    if (activeParticlesRef.current.length > 0) {
        activeParticlesRef.current.forEach(p => {
            p.life = FADE_DURATION;
        });
        fadingParticlesRef.current.push(...activeParticlesRef.current);
    }
    
    // Clear active particles and state
    activeParticlesRef.current = [];
    swarmStateRef.current = null;

    switch(settings.behavior) {
        case 'Cloth':
            const gridW = 30;
            const gridH = 20;
            const spacingX = width / (gridW + 1);
            const spacingY = height / (gridH + 1);
            for (let j = 0; j < gridH; j++) {
                for (let i = 0; i < gridW; i++) {
                    const p = createParticle(spacingX * (i + 1), spacingY * (j + 1), 0, Infinity);
                    if(j === 0) p.isPinned = true;
                    activeParticlesRef.current.push(p);
                }
            }
            break;
        case 'Swarm':
            const numParticles = (settings.spawnRate && settings.spawnRate >= 50) ? settings.spawnRate : 400;
            for (let i = 0; i < numParticles; i++) {
                const life = 200 + Math.random() * 200;
                const p = createParticle(Math.random() * width, Math.random() * height, 0, life, 'Swarm');
                p.flockId = i % 3;
                activeParticlesRef.current.push(p);
            }
            const bgColors = backgroundLayerSettings ? [backgroundLayerSettings.color1, backgroundLayerSettings.color2, backgroundLayerSettings.color3] : [];
             swarmStateRef.current = {
                attractors: Array(2).fill(0).map(() => ({
                    x: Math.random() * width, y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
                    mass: 30 + Math.random() * 40,
                    spin: (Math.random() - 0.5) * 2.5
                })),
                flocks: Array(3).fill(0).map((_, i) => {
                    let flockColor = `hsl(${i * 120}, 70%, 60%)`;
                    if(backgroundLayerSettings && bgColors.length > 0) {
                        const baseColor = bgColors[i % bgColors.length];
                        const rgb = parseColor(baseColor);
                        if (rgb) {
                            const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
                            const newHue = (hsl[0] + 0.5) % 1.0; // Add 180 degrees
                            flockColor = `hsl(${newHue * 360}, ${hsl[1] * 100}%, ${hsl[2] * 100}%)`;
                        }
                    }
                    return {
                        id: i,
                        x: Math.random() * width, y: Math.random() * height,
                        vx: (Math.random() - 0.5), vy: (Math.random() - 0.5),
                        color: flockColor
                    };
                })
            };
            break;
        case 'River':
            const numRiverParticles = 600;
            for (let i = 0; i < numRiverParticles; i++) {
                const p = createParticle(Math.random() * width, Math.random() * height, 0, Infinity, 'River');
                p.vy = (settings.flowSpeed ?? 1) * (0.8 + Math.random() * 0.4);
                activeParticlesRef.current.push(p);
            }
            break;
        case 'Spray':
            // Particles are spawned dynamically in the render loop for these behaviors
            break;
    }
    lastBehaviorRef.current = settings.behavior;
  }, [settings.behavior, isBurning, createParticle, settings.spawnRate, settings.flowSpeed, backgroundLayerSettings]);

  // Main Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const resizeCanvas = () => {
        const parent = canvas.parentElement;
        if(parent) {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = parent.offsetWidth * dpr;
            canvas.height = parent.offsetHeight * dpr;
            ctx.scale(dpr,dpr);
            lastBehaviorRef.current = null; // force re-init on resize
        }
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);


    const updateAndDraw = (time: number) => {
      timeRef.current = time;
      const { trail, connectParticles } = settings;
      const { low, mid, high, overall, beat } = audioData;
      
      const width = canvas.width / (window.devicePixelRatio || 1);
      const height = canvas.height / (window.devicePixelRatio || 1);

      // Using clearRect to ensure a transparent background.
      // The trail effect is now lost, but transparency is achieved.
      if (settings.trail < 1.0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${1.0 - settings.trail})`;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillRect(0, 0, width, height);
        ctx.globalCompositeOperation = 'source-over';
      } else {
        ctx.clearRect(0, 0, width, height);
      }
      
      const inTransition = fadingParticlesRef.current.length > 0;

      // --- Handle Beat for River Eddies ---
      if (settings.behavior === 'River' && beat && !lastBeatRef.current) {
          vortexDirection.current *= -1;
      }
      lastBeatRef.current = beat;

      // --- Update Lifecycles and Filter ---
      fadingParticlesRef.current.forEach(p => p.life--);
      fadingParticlesRef.current = fadingParticlesRef.current.filter(p => p.life > 0);
      
      activeParticlesRef.current.forEach(p => {
        if (p.behavior !== 'Cloth' && p.behavior !== 'River') {
            p.life--;
        }
      });
      activeParticlesRef.current = activeParticlesRef.current.filter(p => p.life > 0 || p.behavior === 'Cloth' || p.behavior === 'River');

      // --- Spawn new particles for dynamic behaviors ---
      if (settings.behavior === 'Spray' && !isBurning) {
          const particlesToSpawn = Math.floor(settings.spawnRate);
          for (let i = 0; i < particlesToSpawn; i++) {
            if (activeParticlesRef.current.length < 2000) {
                const life = settings.lifespan * (0.5 + Math.random() * 0.5) * (1 + high * 1.5 * audioReactivity);
                const pX = Math.random() * width; const pY = Math.random() * height;
                activeParticlesRef.current.push({
                    id: particleIdCounter.current++, x: pX, y: pY, z:0, prevX: pX, prevY: pY, prevZ: 0,
                    vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 5 - 5,
                    life, initialLife: life, size: 1, color: '', originX: pX, originY: pY, isPinned: false, behavior: 'Spray'
                });
            }
          }
      }
      
      // Respawn swarm particles to maintain count
      if (settings.behavior === 'Swarm' && !isBurning) {
          const targetCount = (settings.spawnRate && settings.spawnRate >= 50) ? settings.spawnRate : 400;
          const deficit = targetCount - activeParticlesRef.current.filter(p => p.behavior === 'Swarm').length;
          for(let i = 0; i < deficit; i++) {
              const p = createParticle(Math.random() * width, Math.random() * height, 0, 200 + Math.random() * 200, 'Swarm');
              p.flockId = i % 3;
              activeParticlesRef.current.push(p);
          }
      }

      if (isBurning && activeParticlesRef.current.length < 500) {
        for (let i=0; i < 20; i++) {
            const life = 50 + Math.random() * 50;
            const pX = Math.random() * width;
            const pY = height - Math.random() * 20;
            activeParticlesRef.current.push({
                id: particleIdCounter.current++, x: pX, y: pY, z:0, prevX: pX, prevY: pY, prevZ: 0,
                vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 8,
                life, initialLife: life, size: 1, color: '', originX: pX, originY: pY, isPinned: false, behavior: 'Spray'
            });
        }
      }

      const allParticles = [...activeParticlesRef.current, ...fadingParticlesRef.current];
      const noise = noiseRef.current;
      const noiseScale = 0.005;
      const timeScale = time / 8000;
      
      if(swarmStateRef.current) {
        swarmStateRef.current.attractors.forEach(a => {
            a.x += a.vx; a.y += a.vy;
            if (a.x < 0 || a.x > width) a.vx *= -1;
            if (a.y < 0 || a.y > height) a.vy *= -1;
        });
         swarmStateRef.current.flocks.forEach(f => {
            f.x += f.vx; f.y += f.vy;
            if (f.x < 0 || f.x > width) f.vx *= -1;
            if (f.y < 0 || f.y > height) f.vy *= -1;
        });
      }


      allParticles.forEach(p => {
        const s = settings;

        if (isBurning) {
            p.vy -= 0.2; // updraft
            p.vx += (Math.random() - 0.5) * 0.5;
            p.life -= 1.5;
        }

        // --- Per-behavior physics ---
        switch (p.behavior) {
            case 'Spray':
                p.vy += s.gravity - (low * 0.2 * audioReactivity); p.vx += (low - 0.5) * 0.5 * audioReactivity;
                p.x += p.vx; p.y += p.vy;
                if (s.bounce) { if (p.x <= 0 || p.x >= width) p.vx *= -0.8; if (p.y <= 0 || p.y >= height) p.vy *= -0.8; }
                break;
            case 'Swarm':
                const MAX_SPEED = 3; const MAX_FORCE = 0.1; const PERCEPTION_RADIUS = 70;
                let separation = { x: 0, y: 0 }; let alignment = { x: 0, y: 0 }; let cohesion = { x: 0, y: 0 };
                let total = 0;
                
                allParticles.forEach(other => {
                    if (p !== other && other.behavior === 'Swarm' && p.flockId === other.flockId) {
                        const d = Math.sqrt((p.x - other.x)**2 + (p.y - other.y)**2);
                        if (d > 0 && d < PERCEPTION_RADIUS) {
                            let diff = { x: p.x - other.x, y: p.y - other.y };
                            diff.x /= d; diff.y /= d;
                            separation.x += diff.x; separation.y += diff.y;
                            alignment.x += other.vx; alignment.y += other.vy;
                            cohesion.x += other.x; cohesion.y += other.y;
                            total++;
                        }
                    }
                });
                
                if (total > 0) {
                    cohesion.x /= total; cohesion.y /= total; cohesion.x -= p.x; cohesion.y -= p.y;
                    if (cohesion.x !== 0 || cohesion.y !== 0) { cohesion.x = cohesion.x * MAX_SPEED - p.vx; cohesion.y = cohesion.y * MAX_SPEED - p.vy; const cohMag = Math.sqrt(cohesion.x**2 + cohesion.y**2); if(cohMag > MAX_FORCE) { cohesion.x = (cohesion.x / cohMag) * MAX_FORCE; cohesion.y = (cohesion.y / cohMag) * MAX_FORCE; }}
                    alignment.x /= total; alignment.y /= total;
                    if (alignment.x !== 0 || alignment.y !== 0) { alignment.x = alignment.x * MAX_SPEED - p.vx; alignment.y = alignment.y * MAX_SPEED - p.vy; const aliMag = Math.sqrt(alignment.x**2 + alignment.y**2); if(aliMag > MAX_FORCE) { alignment.x = (alignment.x / aliMag) * MAX_FORCE; alignment.y = (alignment.y / aliMag) * MAX_FORCE; }}
                    separation.x /= total; separation.y /= total;
                    if (separation.x !== 0 || separation.y !== 0) { separation.x = separation.x * MAX_SPEED - p.vx; separation.y = separation.y * MAX_SPEED - p.vy; const sepMag = Math.sqrt(separation.x**2 + separation.y**2); if(sepMag > MAX_FORCE) { separation.x = (separation.x / sepMag) * MAX_FORCE; separation.y = (separation.y / sepMag) * MAX_FORCE; }}
                }

                let flockForce = { x: 0, y: 0 };
                if (swarmStateRef.current && p.flockId !== undefined) {
                    const myFlock = swarmStateRef.current.flocks[p.flockId];
                    flockForce.x = myFlock.x - p.x;
                    flockForce.y = myFlock.y - p.y;
                    const flockMag = Math.sqrt(flockForce.x**2 + flockForce.y**2);
                    if(flockMag > MAX_FORCE * 2) { flockForce.x = (flockForce.x/flockMag) * MAX_FORCE * 2; flockForce.y = (flockForce.y/flockMag) * MAX_FORCE * 2; }
                }
                
                let attractorForce = { x: 0, y: 0 };
                if (swarmStateRef.current) {
                    swarmStateRef.current.attractors.forEach(a => {
                        const dx = a.x - p.x; const dy = a.y - p.y;
                        const distSq = dx * dx + dy * dy;
                        const vortexRadiusSq = (a.mass * 0.5)**2;
                        if (distSq < vortexRadiusSq) {
                            const dist = Math.sqrt(distSq);
                            const gravity = (a.mass / Math.max(100, distSq)) * 2;
                            attractorForce.x += dx * gravity;
                            attractorForce.y += dy * gravity;
                            const vortexStrength = (1 - (dist / Math.sqrt(vortexRadiusSq))) * a.spin;
                            attractorForce.x += -dy * vortexStrength;
                            attractorForce.y += dx * vortexStrength;
                        }
                    });
                }
                
                p.vx += (separation.x * 1.5 + cohesion.x * (s.swarmCohesion ?? 0.01) * 100 + alignment.x * 1.0 + flockForce.x * 0.2 + attractorForce.x) * (1 + high * audioReactivity);
                p.vy += (separation.y * 1.5 + cohesion.y * (s.swarmCohesion ?? 0.01) * 100 + alignment.y * 1.0 + flockForce.y * 0.2 + attractorForce.y) * (1 + high * audioReactivity);
                const speedMag = Math.sqrt(p.vx**2 + p.vy**2);
                if (speedMag > MAX_SPEED) { p.vx = (p.vx / speedMag) * MAX_SPEED; p.vy = (p.vy / speedMag) * MAX_SPEED; }
                
                p.x += p.vx;
                p.y += p.vy;
                if (p.x > width) p.x = 0; else if (p.x < 0) p.x = width;
                if (p.y > height) p.y = 0; else if (p.y < 0) p.y = height;
                break;
            case 'Cloth':
                const gridW = 30; const spacing = width / (gridW + 1);
                const clothStiffness = s.stiffness ?? 0.2; const iterations = s.iterations ?? 4;
                if (!p.isPinned) {
                    // Verlet integration: calculate velocity and apply damping
                    const vx = (p.x - p.prevX) * 0.99; 
                    const vy = (p.y - p.prevY) * 0.99;
                    const vz = (p.z - p.prevZ) * 0.99;
                    
                    p.prevX = p.x; p.prevY = p.y; p.prevZ = p.z;
                    
                    // Apply a gentle, organic wind using a Perlin noise field
                    const windStrength = (s.perlinStrength ?? 0.5) * (1 + mid * audioReactivity);
                    const windNoiseX = noise.noise3D(p.x * 0.01, p.y * 0.01, time / 5000) * 0.5;
                    const windNoiseZ = noise.noise3D(p.x * 0.005, p.y * 0.005, time / 4000 + 100) * 2; // More Z-axis flutter
                    
                    const forceX = windNoiseX * windStrength;
                    const forceZ = windNoiseZ * windStrength;
                    const forceY = s.gravity ?? 0.5; // Gravity still pulls down

                    p.x += vx + forceX;
                    p.y += vy + forceY;
                    p.z += vz + forceZ;
                }
                // The constraint solver runs once per frame for efficiency
                if (p.id === allParticles[allParticles.length -1].id) {
                    for(let iter = 0; iter < iterations; iter++) {
                        allParticles.forEach((pi, i) => {
                            if (pi.behavior !== 'Cloth') return;
                            // Horizontal constraints
                            if (i % gridW !== gridW - 1) {
                                const p2 = allParticles.find(pj => pj.id === pi.id + 1 && pj.behavior === 'Cloth');
                                if (p2) { const dx = p2.x - pi.x, dy = p2.y - pi.y, dz = p2.z - pi.z; const dist = Math.sqrt(dx*dx + dy*dy + dz*dz); if(dist > 0) { const diff = (spacing - dist) / dist * clothStiffness; const offX = dx * diff * 0.5, offY = dy * diff * 0.5, offZ = dz * diff * 0.5; if(!pi.isPinned) { pi.x -= offX; pi.y -= offY; pi.z -= offZ; } if(!p2.isPinned) { p2.x += offX; p2.y += offY; p2.z += offZ; } } }
                            }
                            // Vertical constraints
                             if (i < allParticles.length - gridW) {
                                const p2 = allParticles.find(pj => pj.id === pi.id + gridW && pj.behavior === 'Cloth');
                                if(p2) { const dx = p2.x - pi.x, dy = p2.y - pi.y, dz = p2.z - pi.z; const dist = Math.sqrt(dx*dx + dy*dy + dz*dz); if(dist > 0) { const diff = (spacing - dist) / dist * clothStiffness; const offX = dx * diff * 0.5, offY = dy * diff * 0.5, offZ = dz * diff * 0.5; if(!pi.isPinned) { pi.x -= offX; pi.y -= offY; pi.z -= offZ; } if(!p2.isPinned) { p2.x += offX; p2.y += offY; p2.z += offZ; } } }
                            }
                        });
                    }
                }
                break;
             case 'River':
                const rockX = (s.rockPositionX ?? 0.5) * width;
                const rockY = (s.rockPositionY ?? 0.5) * height;
                const rockRadius = s.rockSize ?? 150;
                
                // Base flow and turbulence
                let baseVx = noise.noise3D(p.x * 0.01, p.y * 0.01, timeScale) * (s.perlinStrength ?? 0.2);
                let baseVy = (s.flowSpeed ?? 1);
                p.vx += (baseVx - p.vx) * 0.1;
                p.vy += (baseVy - p.vy) * 0.1;
                
                // Rock Repulsion
                const dxRock = p.x - rockX;
                const dyRock = p.y - rockY;
                const distRockSq = dxRock*dxRock + dyRock*dyRock;
                if (distRockSq < rockRadius * rockRadius) {
                    const distRock = Math.sqrt(distRockSq);
                    const repelForce = (1 - distRock / rockRadius) * (s.flowSpeed ?? 1) * 2.0;
                    p.vx += (dxRock / distRock) * repelForce;
                    p.vy += (dyRock / distRock) * repelForce;
                }

                // Kármán vortex street approximation
                if (p.y > rockY) {
                    const vortexSheddingFrequency = 0.2;
                    const vortexCycle = (time / 1000) * vortexSheddingFrequency;
                    
                    const vortexDistFromRock = rockRadius * 1.2;
                    const vortexSeparation = rockRadius * 0.6;
                    const v1x = rockX - vortexSeparation, v2x = rockX + vortexSeparation;
                    const vy_vortex = rockY + vortexDistFromRock;

                    const vortexMaxStrength = (s.eddyStrength ?? 0.1) * 30;
                    const strength1 = Math.sin(vortexCycle * Math.PI * 2) * vortexMaxStrength * vortexDirection.current;
                    const strength2 = -Math.sin(vortexCycle * Math.PI * 2) * vortexMaxStrength * vortexDirection.current;

                    // Apply force from vortex 1
                    const dx1 = p.x - v1x, dy1 = p.y - vy_vortex;
                    const d1sq = Math.max(1, dx1*dx1 + dy1*dy1);
                    const f1 = strength1 / d1sq;
                    p.vx += -dy1 * f1;
                    p.vy += dx1 * f1;
                    
                    // Apply force from vortex 2
                    const dx2 = p.x - v2x, dy2 = p.y - vy_vortex;
                    const d2sq = Math.max(1, dx2*dx2 + dy2*dy2);
                    const f2 = strength2 / d2sq;
                    p.vx += -dy2 * f2;
                    p.vy += dx2 * f2;
                }

                p.x += p.vx;
                p.y += p.vy;

                // Recycle particle
                if (p.y > height + 20) {
                    p.y = -10 - Math.random() * 20;
                    p.x = Math.random() * width;
                    p.vx = (Math.random() - 0.5) * 0.1;
                    p.vy = (s.flowSpeed ?? 1) * (0.8 + Math.random() * 0.4);
                }
                break;
        }

        const isFadingOutParticle = fadingParticlesRef.current.some(fp => fp.id === p.id);
        const age = p.initialLife - p.life;
        let alpha = 1.0;
        
        if (isFadingOutParticle) {
            alpha = p.life / FADE_DURATION;
        } else if (inTransition && age < FADE_DURATION) {
            alpha = age / FADE_DURATION;
        } else if (p.behavior === 'Cloth' || p.behavior === 'River') {
            alpha = 1.0;
        } else {
            alpha = p.life / p.initialLife;
        }
        
        ctx.globalAlpha = Math.max(0, Math.min(1, isNaN(alpha) ? 1 : alpha));
        
        if (p.behavior !== 'Cloth') {
            const {color, colorFromAudio, shape, size, sizeVariance} = settings;
            if (isBurning) {
                 p.color = FIRE_STATE_COLORS[Math.floor(Math.random() * FIRE_STATE_COLORS.length)];
            } else if (colorFromAudio) {
                p.color = `rgb(${Math.floor(low*255)},${Math.floor(mid*255)},${Math.floor(high*255)})`;
            } else if (p.behavior === 'Swarm' && swarmStateRef.current && p.flockId !== undefined) {
                p.color = swarmStateRef.current.flocks[p.flockId].color;
            } else {
                 p.color = color;
            }

            let finalSize = size;
            if (s.behavior === 'Swarm') {
                finalSize += (Math.random() - 0.5) * sizeVariance
            }
            p.size = Math.max(1, finalSize) * (1 + high * 0.5 * audioReactivity);
            if (isBurning) p.size *= 1.5;

            ctx.fillStyle = p.color;
            if (shape === 'circle') { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); } 
            else { ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
        }
      });
      
      const clothParticles = allParticles.filter(p => p.behavior === 'Cloth');
      if (clothParticles.length > 0) {
        const trianglesToRender: Triangle[] = [];
        const light = { x: 0.5, y: -0.5, z: 1.0 };
        const gridW = 30;
        for(let j=0; j < 19; j++) {
            for(let i=0; i < gridW - 1; i++) {
                const p1 = clothParticles[i + j*gridW]; const p2 = clothParticles[i+1 + j*gridW];
                const p3 = clothParticles[i + (j+1)*gridW]; const p4 = clothParticles[i+1 + (j+1)*gridW];
                if (!p1 || !p2 || !p3 || !p4) continue;
                let v1 = {x:p2.x-p1.x, y:p2.y-p1.y, z:p2.z-p1.z}; let v2 = {x:p3.x-p1.x, y:p3.y-p1.y, z:p3.z-p1.z};
                let n = {x: v1.y*v2.z-v1.z*v2.y, y: v1.z*v2.x-v1.x*v2.z, z: v1.x*v2.y-v1.y*v2.x };
                let len = Math.sqrt(n.x*n.x+n.y*n.y+n.z*n.z); if (len > 0) { n.x/=len; n.y/=len; n.z/=len; }
                let dp = n.x*light.x + n.y*light.y + n.z*light.z; if(dp > 0) trianglesToRender.push({p1, p2, p3, z:(p1.z+p2.z+p3.z)/3, brightness: dp});
                v1 = {x:p3.x-p4.x, y:p3.y-p4.y, z:p3.z-p4.z}; v2 = {x:p2.x-p4.x, y:p2.y-p4.y, z:p2.z-p4.z};
                n = {x: v1.y*v2.z-v1.z*v2.y, y: v1.z*v2.x-v1.x*v2.z, z: v1.x*v2.y-v1.y*v2.x };
                len = Math.sqrt(n.x*n.x+n.y*n.y+n.z*n.z); if (len > 0) { n.x/=len; n.y/=len; n.z/=len; }
                dp = n.x*light.x + n.y*light.y + n.z*light.z; if(dp > 0) trianglesToRender.push({p1:p4, p2:p3, p3:p2, z:(p4.z+p3.z+p2.z)/3, brightness: dp});
            }
        }
         ctx.globalAlpha = 1;
        trianglesToRender.sort((a,b) => b.z - a.z); // Z-sorting
        trianglesToRender.forEach(tri => {
            const {r,g,b} = clothBaseColor;
            const brightness = 0.2 + tri.brightness * 0.8;
            ctx.fillStyle = `rgb(${Math.floor(r*brightness)}, ${Math.floor(g*brightness)}, ${Math.floor(b*brightness)})`;
            ctx.beginPath(); ctx.moveTo(tri.p1.x, tri.p1.y); ctx.lineTo(tri.p2.x, tri.p2.y); ctx.lineTo(tri.p3.x, tri.p3.y);
            ctx.closePath(); ctx.fill();
        });
      }

      if (connectParticles && settings.behavior !== 'Cloth') {
        const spatialGrid: {[key: string]: Particle[]} = {};
        const cellSize = 50;
        allParticles.forEach(p => {
             const gridX = Math.floor(p.x / cellSize); const gridY = Math.floor(p.y / cellSize);
            const key = `${gridX},${gridY}`;
            if(!spatialGrid[key]) spatialGrid[key] = [];
            spatialGrid[key].push(p);
        });

         Object.values(spatialGrid).forEach(cell => {
            for (let i = 0; i < cell.length; i++) {
                for (let j = i + 1; j < cell.length; j++) {
                    const p1 = cell[i], p2 = cell[j];
                    const dx = p1.x - p2.x, dy = p1.y - p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < cellSize) {
                        const alpha = (1 - dist / cellSize) * 0.5;
                        const shimmer = 0.7 + 0.3 * Math.sin(time / 500 + p1.id);
                        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * shimmer})`;
                        ctx.lineWidth = 0.5 + alpha;
                        ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
                    }
                }
            }
        });
      }

      animationFrameId = requestAnimationFrame(updateAndDraw);
    };
    updateAndDraw(0);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [settings, audioData, globalSettings, isBurning, clothBaseColor, audioReactivity, createParticle, backgroundLayerSettings]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default ParticleLayer;
