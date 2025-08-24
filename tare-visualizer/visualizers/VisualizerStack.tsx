




import React, { useRef, useEffect, useState } from 'react';
import { Layer, AudioAnalysisData, LayerType, GlobalSettings, LayerSettings, DvdLayerSettings, BackgroundLayerSettings } from '../types';
import ImageLayer from './ImageLayer';
import ParticleLayer from './ParticleLayer';
import VideoLayer from './VideoLayer';
import ScriptLayer from './ScriptLayer';
import LangtonsAntLayer from './LangtonsAntLayer';
import BackgroundLayer from './BackgroundLayer';
import TextLayer from './TextLayer';
import HTMLLayer from './HTMLLayer';
import CustomTextLayer from './CustomTextLayer';
import { DVD_COLORS } from '../constants';


interface DvdLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  isBurning: boolean;
  dvdLayerEvent: 'corner' | null;
}

const DvdLayer: React.FC<DvdLayerProps> = ({ layer, audioData, globalSettings, isBurning, dvdLayerEvent }) => {
  if (layer.settings.type !== LayerType.DVD) return null;
  const settings = layer.settings as DvdLayerSettings;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const colorizedLogoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const stateRef = useRef({
    x: 100, y: 100,
    dx: 1, dy: 1, // Changed from vx, vy to represent direction
    color: DVD_COLORS[0],
    degradation: 0,
    isSeekingCorner: false,
    cornerGlow: 0,
  });
  const sparksRef = useRef<{x: number, y: number, vx: number, vy: number, life: number}[]>([]);


  // Load logo image
  useEffect(() => {
    const img = new Image();
    img.src = 'https://raw.githubusercontent.com/wwjd-wav/office/main/dvdlogo-01.svg';
    img.onload = () => {
      logoRef.current = img;
      colorizedLogoCanvasRef.current = document.createElement('canvas');
    };
    img.crossOrigin = "anonymous";
  }, []);

  // Handle corner hit event
  useEffect(() => {
    if (dvdLayerEvent === 'corner') {
      stateRef.current.isSeekingCorner = true;
    }
  }, [dvdLayerEvent]);

  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !logoRef.current || !colorizedLogoCanvasRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = (time: number) => {
      animationFrameId = requestAnimationFrame(render);
      
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = window.devicePixelRatio || 1;
      const width = parent.offsetWidth;
      const height = parent.offsetHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);
        stateRef.current.x = width / 3;
        stateRef.current.y = height / 3;
      }
      
      const state = stateRef.current;
      const audioReactivity = layer.audioReactivity * (globalSettings.audioReactivityEnabled ? 1 : 0);
      const effectiveChaos = settings.chaos * state.degradation;

      // --- State Update ---
      if (globalSettings.driftSpeed > 0) {
        state.degradation = Math.min(1, state.degradation + (globalSettings.driftSpeed * 0.0001));
      }
      
      const logoWidth = logoRef.current.width * settings.scale;
      const logoHeight = logoRef.current.height * settings.scale;

      const speedMultiplier = settings.speed * (1 + audioData.overall * audioReactivity);

      if (state.isSeekingCorner) {
        const corners = [
          { x: 0, y: 0 },
          { x: width - logoWidth, y: 0 },
          { x: 0, y: height - logoHeight },
          { x: width - logoWidth, y: height - logoHeight },
        ];
        let nearestCorner = corners[0];
        let minDisSq = Infinity;
        corners.forEach(c => {
          const disSq = (c.x - state.x)**2 + (c.y - state.y)**2;
          if (disSq < minDisSq) {
            minDisSq = disSq;
            nearestCorner = c;
          }
        });

        if (minDisSq < 25) { // Reached corner
          state.isSeekingCorner = false;
          state.cornerGlow = 1.0;
        } else {
          const angle = Math.atan2(nearestCorner.y - state.y, nearestCorner.x - state.x);
          const seekSpeed = speedMultiplier * 2;
          // Directly update position for seeking, does not alter dx/dy
          state.x += Math.cos(angle) * seekSpeed;
          state.y += Math.sin(angle) * seekSpeed;
        }
      }

      if (state.cornerGlow > 0) {
        state.cornerGlow = Math.max(0, state.cornerGlow - 0.01);
        if (state.cornerGlow === 0) {
            state.dx = (Math.random() > 0.5 ? 1 : -1);
            state.dy = (Math.random() > 0.5 ? 1 : -1);
        }
      }
      
      if (!state.isSeekingCorner) {
          state.x += state.dx * speedMultiplier;
          state.y += state.dy * speedMultiplier;
      }

      // Collision detection
      let hit = false;
      let hitEdge: 'left' | 'right' | 'top' | 'bottom' | '' = '';
      if (state.x <= 0) { state.dx *= -1; state.x = 0; hit = true; hitEdge = 'left'; }
      if (state.x >= width - logoWidth) { state.dx *= -1; state.x = width - logoWidth; hit = true; hitEdge = 'right'; }
      if (state.y <= 0) { state.dy *= -1; state.y = 0; hit = true; hitEdge = 'top'; }
      if (state.y >= height - logoHeight) { state.dy *= -1; state.y = height - logoHeight; hit = true; hitEdge = 'bottom'; }

      if (hit && settings.chaos > 0.05) {
        const sparkCount = Math.floor(settings.chaos * 50); // Increased spark count
        for (let i = 0; i < sparkCount; i++) {
            let sparkX = 0, sparkY = 0;
            let base_vx = 0, base_vy = 0;
            
            switch(hitEdge) {
                case 'left':
                    sparkX = state.x;
                    sparkY = state.y + Math.random() * logoHeight;
                    base_vx = Math.random() * 2;
                    break;
                case 'right':
                    sparkX = state.x + logoWidth;
                    sparkY = state.y + Math.random() * logoHeight;
                    base_vx = -Math.random() * 2;
                    break;
                case 'top':
                    sparkX = state.x + Math.random() * logoWidth;
                    sparkY = state.y;
                    base_vy = Math.random() * 2;
                    break;
                case 'bottom':
                    sparkX = state.x + Math.random() * logoWidth;
                    sparkY = state.y + logoHeight;
                    base_vy = -Math.random() * 2;
                    break;
            }

            sparksRef.current.push({
                x: sparkX,
                y: sparkY,
                vx: base_vx + (Math.random() - 0.5),
                vy: base_vy + (Math.random() - 0.5),
                life: 20 + Math.random() * 30
            });
        }
      }

      if (hit && settings.changeColorOnHit && !state.isSeekingCorner && state.cornerGlow <= 0) {
        let newColor;
        do { newColor = DVD_COLORS[Math.floor(Math.random() * DVD_COLORS.length)]; } 
        while (newColor === state.color);
        state.color = newColor;
      }

      // --- Drawing ---
      // Apply a sqrt curve to chaos for a more noticeable trail at lower values
      const clearingAlpha = 0.9 - (settings.chaos**0.5 * 0.85);
      ctx.fillStyle = `rgba(0, 0, 0, ${clearingAlpha})`;
      ctx.fillRect(0, 0, width, height);
      
      // --- Colorize Logo Offscreen ---
      const colorizedCanvas = colorizedLogoCanvasRef.current;
      const colorizedCtx = colorizedCanvas.getContext('2d');
      if (!colorizedCtx) return;

      if (colorizedCanvas.width !== logoWidth || colorizedCanvas.height !== logoHeight) {
          colorizedCanvas.width = logoWidth;
          colorizedCanvas.height = logoHeight;
      } else {
          colorizedCtx.clearRect(0, 0, logoWidth, logoHeight);
      }
      
      // Increased flashing rate with chaos
      const timeDivisor = Math.max(2, 50 - (effectiveChaos * 48));
      const finalColor = `hsl(${(time / timeDivisor) % 360}, 100%, 70%)`;
      const frameColor = state.cornerGlow > 0 ? '#ffff00' : (effectiveChaos > 0.01 ? finalColor : state.color);
      
      // Step 1: Draw the logo image to the offscreen canvas
      colorizedCtx.drawImage(logoRef.current, 0, 0, logoWidth, logoHeight);
      
      // Step 2: Use 'source-in' to apply color. This composites the fillStyle with the logo's shape.
      colorizedCtx.globalCompositeOperation = 'source-in';
      colorizedCtx.fillStyle = frameColor;
      colorizedCtx.fillRect(0, 0, logoWidth, logoHeight);
      colorizedCtx.globalCompositeOperation = 'source-over'; // Reset for next draw

      // --- Draw final result to main canvas ---
      if (state.cornerGlow > 0) {
        ctx.shadowColor = `rgba(255, 255, 0, ${state.cornerGlow})`;
        ctx.shadowBlur = state.cornerGlow * 30;
      } else {
        ctx.shadowBlur = 0;
      }

      // Draw ghost trails for chaos
      if (effectiveChaos > 0.1) {
          ctx.globalAlpha = 0.2 * effectiveChaos;
          for (let i = 0; i < 3; i++) {
              const offset = (i + 1) * 5 * effectiveChaos;
              ctx.drawImage(colorizedCanvas, state.x - state.dx * offset, state.y - state.dy * offset);
          }
          ctx.globalAlpha = 1;
      }

      const blur = effectiveChaos * 5 + (isBurning ? 5 : 0);
      const saturate = 100 + effectiveChaos * 100 + (isBurning ? 200 : 0);
      ctx.filter = `blur(${blur}px) saturate(${saturate}%)`;

      ctx.drawImage(colorizedCanvas, state.x, state.y);
      
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      
      // Update and draw sparks
      for (let i = sparksRef.current.length - 1; i >= 0; i--) {
          const spark = sparksRef.current[i];
          spark.x += spark.vx;
          spark.y += spark.vy;
          spark.vy += 0.1; // gravity
          spark.life -= 1;
          
          if (spark.life <= 0) {
              sparksRef.current.splice(i, 1);
          } else {
              const alpha = Math.min(1, spark.life / 20);
              ctx.fillStyle = `rgba(255, 220, 180, ${alpha})`;
              ctx.fillRect(spark.x, spark.y, 1.5, 1.5);
          }
      }

    };
    render(0);
    return () => cancelAnimationFrame(animationFrameId);
  }, [settings, audioData, globalSettings, isBurning, layer.audioReactivity, dvdLayerEvent]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};


interface VisualizerStackProps {
  layers: Layer[];
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  isBurning: boolean;
  onUpdateLayerSettings: <T extends LayerSettings>(id: string, newSettings: Partial<T>) => void;
  dvdLayerEvent: 'corner' | null;
  selectedLayer: Layer | null;
}

const VisualizerStack: React.FC<VisualizerStackProps> = ({ layers, audioData, globalSettings, isBurning, onUpdateLayerSettings, dvdLayerEvent, selectedLayer }) => {
  const backgroundLayer = layers.find(l => l.type === LayerType.BACKGROUND);
  
  return (
    <div 
      className="w-full h-full relative" 
      id="visualizer-root"
      style={{ backgroundColor: 'black' }}
    >
      {layers.map((layer, index) => {
        if (!layer.visible) return null;

        const layerStyle: React.CSSProperties = {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          opacity: layer.opacity,
          mixBlendMode: layer.blendMode as any,
          zIndex: index,
          pointerEvents: (layer.type === LayerType.HTML || layer.type === LayerType.IMAGE) ? 'auto' : 'none',
        };
        
        let content;
        switch (layer.type) {
            case LayerType.BACKGROUND:
                content = <BackgroundLayer layer={layer} audioData={audioData} globalSettings={globalSettings} />;
                break;
            case LayerType.IMAGE:
                content = <ImageLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} onUpdateLayerSettings={onUpdateLayerSettings as any} selectedLayer={selectedLayer} />;
                break;
            case LayerType.PARTICLE:
                content = <ParticleLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} backgroundLayerSettings={backgroundLayer?.settings as BackgroundLayerSettings | undefined} />;
                break;
            case LayerType.USER_VIDEO:
                content = <VideoLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} />
                break;
            case LayerType.SCRIPT:
                content = <ScriptLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} />
                break;
            case LayerType.ANT:
                content = <LangtonsAntLayer layer={layer} globalSettings={globalSettings} isBurning={isBurning} />
                break;
            case LayerType.DVD:
                content = <DvdLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} dvdLayerEvent={dvdLayerEvent} />;
                break;
            case LayerType.TEXT:
                content = <TextLayer layer={layer} audioData={audioData} globalSettings={globalSettings} layers={layers} isBurning={isBurning} />;
                break;
            case LayerType.HTML:
                content = <HTMLLayer layer={layer} globalSettings={globalSettings} isBurning={isBurning} />;
                break;
            case LayerType.CUSTOM_TEXT:
                content = <CustomTextLayer layer={layer} audioData={audioData} globalSettings={globalSettings} isBurning={isBurning} />;
                break;
            default:
                content = null;
        }

        return (
          <div key={layer.id} style={layerStyle}>
            {content}
          </div>
        );
      })}
    </div>
  );
};

export default VisualizerStack;