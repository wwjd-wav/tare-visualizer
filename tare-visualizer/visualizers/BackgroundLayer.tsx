

import React, { useRef, useEffect } from 'react';
import { BackgroundLayerSettings, AudioAnalysisData, GlobalSettings, Layer, LayerType } from '../types';

interface RenderedSettings extends BackgroundLayerSettings {
    audioReactivity: number;
}

interface BackgroundLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
}

const BackgroundLayer: React.FC<BackgroundLayerProps> = ({ layer, audioData, globalSettings }) => {
  if (layer.settings.type !== LayerType.BACKGROUND) return null;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderedSettingsRef = useRef<RenderedSettings>({ ...layer.settings, audioReactivity: layer.audioReactivity });
  const noiseCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Function to create a pre-rendered noise pattern
  const createNoiseCanvas = (size: number): HTMLCanvasElement => {
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = size;
    noiseCanvas.height = size;
    const noiseCtx = noiseCanvas.getContext('2d')!;
    const imageData = noiseCtx.createImageData(size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const value = Math.random() * 255;
      data[i] = data[i + 1] = data[i + 2] = value;
      data[i + 3] = 255;
    }
    noiseCtx.putImageData(imageData, 0, 0);
    return noiseCanvas;
  };
  
  // Initialize noise canvas
  useEffect(() => {
    noiseCanvasRef.current = createNoiseCanvas(256);
  }, []);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !noiseCanvasRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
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

        const current = renderedSettingsRef.current;
        const targetSettings = layer.settings as BackgroundLayerSettings;
        const targetAudioReactivity = layer.audioReactivity;
        const ease = Math.min(1, 0.05 * globalSettings.driftSpeed);

        // Interpolate numeric properties
        current.gradientAngle += (targetSettings.gradientAngle - current.gradientAngle) * ease;
        current.noiseAmount += (targetSettings.noiseAmount - current.noiseAmount) * ease;
        current.vignetteStrength += (targetSettings.vignetteStrength - current.vignetteStrength) * ease;
        current.scanLinesStrength += (targetSettings.scanLinesStrength - current.scanLinesStrength) * ease;
        current.audioReactivity += (targetAudioReactivity - current.audioReactivity) * ease;

        // Non-numeric properties
        current.color1 = targetSettings.color1;
        current.color2 = targetSettings.color2;
        current.color3 = targetSettings.color3;
        current.vignetteShape = targetSettings.vignetteShape;

        const { low, mid, high } = audioData;
        const isAudioReactive = globalSettings.audioReactivityEnabled && current.audioReactivity > 0;
        const audioPulse = isAudioReactive ? (low * 0.5 + mid * 0.3 + high * 0.2) * current.audioReactivity : 0;
        
        let finalAngle = current.gradientAngle;
        if(isAudioReactive) {
            finalAngle += high * 45 * current.audioReactivity;
        }

        ctx.clearRect(0, 0, width, height);

        // --- Draw Gradient ---
        const angleRad = (finalAngle * Math.PI) / 180;
        const x1 = width / 2 - (Math.cos(angleRad) * width) / 2;
        const y1 = height / 2 - (Math.sin(angleRad) * height) / 2;
        const x2 = width / 2 + (Math.cos(angleRad) * width) / 2;
        const y2 = height / 2 + (Math.sin(angleRad) * height) / 2;
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, current.color1);
        gradient.addColorStop(0.5 + Math.sin(performance.now() / 3000) * 0.1, current.color2);
        gradient.addColorStop(1, current.color3);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        
        // --- Draw Noise ---
        if (current.noiseAmount > 0) {
            ctx.globalAlpha = current.noiseAmount * (1 + audioPulse);
            ctx.fillStyle = ctx.createPattern(noiseCanvasRef.current, 'repeat')!;
            ctx.fillRect(0, 0, width, height);
            ctx.globalAlpha = 1;
        }

        // --- Draw Vignette ---
        if (current.vignetteStrength > 0) {
            if (current.vignetteShape === 'square') {
                const inset = Math.min(width, height) * (0.4 - audioPulse * 0.2);

                if (width > 0) {
                    const gradX = ctx.createLinearGradient(0, 0, width, 0);
                    gradX.addColorStop(0, `rgba(0,0,0,${current.vignetteStrength})`);
                    gradX.addColorStop(Math.min(0.5, inset / width), 'rgba(0,0,0,0)');
                    gradX.addColorStop(Math.max(0.5, 1 - inset / width), 'rgba(0,0,0,0)');
                    gradX.addColorStop(1, `rgba(0,0,0,${current.vignetteStrength})`);
                    ctx.fillStyle = gradX;
                    ctx.fillRect(0, 0, width, height);
                }
                
                if (height > 0) {
                    const gradY = ctx.createLinearGradient(0, 0, 0, height);
                    gradY.addColorStop(0, `rgba(0,0,0,${current.vignetteStrength})`);
                    gradY.addColorStop(Math.min(0.5, inset / height), 'rgba(0,0,0,0)');
                    gradY.addColorStop(Math.max(0.5, 1 - inset / height), 'rgba(0,0,0,0)');
                    gradY.addColorStop(1, `rgba(0,0,0,${current.vignetteStrength})`);
                    ctx.fillStyle = gradY;
                    ctx.fillRect(0, 0, width, height);
                }
            } else { // 'circle'
                 const outerRadius = Math.sqrt(width * width + height * height) / 2;
                const vignetteGradient = ctx.createRadialGradient(
                    width / 2, height / 2, outerRadius * (0.4 - audioPulse * 0.2),
                    width / 2, height / 2, outerRadius
                );
                vignetteGradient.addColorStop(0, 'rgba(0,0,0,0)');
                vignetteGradient.addColorStop(1, `rgba(0,0,0,${Math.min(1, current.vignetteStrength)})`);
                ctx.fillStyle = vignetteGradient;
                ctx.fillRect(0, 0, width, height);
            }
        }

        // --- Draw Scan Lines ---
        const finalScanLinesStrength = current.scanLinesStrength;
        if (finalScanLinesStrength > 0) {
            const highImpact = isAudioReactive ? high : 0;
            ctx.fillStyle = `rgba(0,0,0,${Math.min(1, finalScanLinesStrength * 0.3) * (0.5 + 0.5 * highImpact)})`;
            const thickness = 0.5 + highImpact * 12; // Audio reactive thickness
            for (let y = 0; y < height; y += 4) {
                ctx.fillRect(0, y, width, thickness);
            }
        }

        animationFrameId = requestAnimationFrame(render);
    }
    animationFrameId = requestAnimationFrame(render);

    return () => {
        cancelAnimationFrame(animationFrameId);
    }
  }, [layer, audioData, globalSettings]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default BackgroundLayer;