
import React, { useRef, useEffect } from 'react';
import { Layer, AudioAnalysisData, GlobalSettings, LayerType, CustomTextLayerSettings } from '../types';

// --- Start Simplex Noise ---
// https://github.com/jwagner/simplex-noise.js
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

interface TextParticle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
}

interface CustomTextLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  isBurning: boolean;
}

const CustomTextLayer: React.FC<CustomTextLayerProps> = ({ layer, audioData, globalSettings, isBurning }) => {
  if (layer.settings.type !== LayerType.CUSTOM_TEXT) return null;
  const settings = layer.settings as CustomTextLayerSettings;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<TextParticle[]>([]);
  const noiseRef = useRef(new SimplexNoise());
  const lastTextInfo = useRef({ text: '', fontSize: 0, fontFamily: '' });

  // Effect to re-generate particles when text or font size changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (settings.text === lastTextInfo.current.text && settings.fontSize === lastTextInfo.current.fontSize && settings.fontFamily === lastTextInfo.current.fontFamily) {
        return;
    }

    lastTextInfo.current = { text: settings.text, fontSize: settings.fontSize, fontFamily: settings.fontFamily };
    
    const parent = canvas.parentElement;
    if (!parent) return;

    const width = parent.offsetWidth;
    const height = parent.offsetHeight;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = width;
    tempCanvas.height = height;
    const ctx = tempCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.fillStyle = 'white';
    ctx.font = `bold ${settings.fontSize}px '${settings.fontFamily}', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(settings.text.toUpperCase(), width / 2, height / 2);

    const imageData = ctx.getImageData(0, 0, width, height);
    const newParticles: TextParticle[] = [];
    const sampleRate = 4;

    for (let y = 0; y < height; y += sampleRate) {
        for (let x = 0; x < width; x += sampleRate) {
            const alpha = imageData.data[(y * width + x) * 4 + 3];
            if (alpha > 128) {
                newParticles.push({
                    x: x + (Math.random() - 0.5) * 5,
                    y: y + (Math.random() - 0.5) * 5,
                    originX: x,
                    originY: y,
                    vx: 0,
                    vy: 0,
                });
            }
        }
    }
    particlesRef.current = newParticles;

  }, [settings.text, settings.fontSize, settings.fontFamily]);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = (time: number) => {
        const parent = canvas.parentElement;
        if (!parent) return;
        
        const dpr = window.devicePixelRatio || 1;
        const width = parent.offsetWidth;
        const height = parent.offsetHeight;

        if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
          canvas.width = width * dpr;
          canvas.height = height * dpr;
          ctx.scale(dpr, dpr);
        }
        
        // This used to draw a semi-transparent black background for trails,
        // but it has been removed to ensure the layer has a transparent background.
        if (settings.temporalEchoes < 1.0) {
            ctx.fillStyle = `rgba(0, 0, 0, ${1.0 - settings.temporalEchoes})`;
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'source-over';
        } else {
            ctx.clearRect(0, 0, width, height);
        }

        const particles = particlesRef.current;
        const audioReactivity = layer.audioReactivity * (globalSettings.audioReactivityEnabled ? 1 : 0);

        particles.forEach(p => {
            let fx = 0, fy = 0; // forces

            if (isBurning) {
                fy += -0.5; // updraft
                fx += (Math.random() - 0.5) * 0.5;
            } else {
                // Structural Integrity: pull back to origin
                const integrityForce = settings.structuralIntegrity;
                const dxOrigin = p.originX - p.x;
                const dyOrigin = p.originY - p.y;
                // When integrity is 1, pull is strong. When 0, it's zero.
                const pullStrength = integrityForce * 0.2;
                fx += dxOrigin * pullStrength;
                fy += dyOrigin * pullStrength;
                
                // Gravitational Anomaly
                if (settings.gravitationalAnomaly !== 0) {
                    const anomalyX = width / 2;
                    const anomalyY = height / 2;
                    const dxAnomaly = anomalyX - p.x;
                    const dyAnomaly = anomalyY - p.y;
                    const distSq = Math.max(100, dxAnomaly * dxAnomaly + dyAnomaly * dyAnomaly);
                    const force = (settings.gravitationalAnomaly * 500) / distSq;
                    fx += dxAnomaly * force;
                    fy += dyAnomaly * force;
                }
                
                // Fluid Dynamics
                if (settings.fluidDynamics > 0) {
                    const noiseScale = 0.005;
                    const timeScale = time / 10000;
                    const noiseAngle = noiseRef.current.noise3D(p.x * noiseScale, p.y * noiseScale, timeScale) * Math.PI * 2;
                    const noiseStrength = settings.fluidDynamics * 2 * (0.5 + audioData.low * 0.5 * audioReactivity);
                    fx += Math.cos(noiseAngle) * noiseStrength;
                    fy += Math.sin(noiseAngle) * noiseStrength;
                }
            }
            
            p.vx += fx;
            p.vy += fy;
            p.vx *= 0.85;
            p.vy *= 0.85;
            p.x += p.vx;
            p.y += p.vy;

            if (isBurning) {
                const r = 255;
                const g = Math.floor(100 + (1 - p.y / height) * 155);
                const b = 0;
                ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else {
                ctx.fillStyle = settings.color;
            }
            ctx.fillRect(p.x, p.y, 2, 2);
        });

        animationFrameId = requestAnimationFrame(render);
    }
    animationFrameId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animationFrameId);
  }, [settings, audioData, globalSettings, isBurning, layer.audioReactivity]);
  
  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}

export default CustomTextLayer;
