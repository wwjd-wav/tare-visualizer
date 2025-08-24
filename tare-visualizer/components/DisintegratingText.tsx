
import React, { useRef, useEffect } from 'react';

interface DisintegratingTextProps {
  text: string;
  font: string;
  color: string;
  letterSpacing?: string;
}

interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy: number;
  color: string;
  isReleased: boolean;
  life?: number; // Lifetime in seconds
  // For reformation
  reformStartX: number;
  reformStartY: number;
}

const DISINTEGRATION_DURATION = 3 * 60 * 1000; // 3 minutes
const REFORMATION_DURATION = 1 * 60 * 1000; // 1 minute
const GRID_SPEED_PX_PER_SEC = 2000 / 120; // Matches CSS animation

type AnimationPhase = 'DISINTEGRATING' | 'AWAITING_REFORMATION' | 'REFORMING' | 'COMPLETE';

const DisintegratingText: React.FC<DisintegratingTextProps> = ({
  text,
  font,
  color,
  letterSpacing = 'normal',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const allParticles = useRef<Particle[]>([]);
  const activeParticles = useRef<Particle[]>([]);
  const animationFrameId = useRef<number | undefined>(undefined);
  const phase = useRef<AnimationPhase>('DISINTEGRATING');
  const phaseStartTime = useRef<number>(0);
  const lastTimestamp = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;

    // Use an offscreen canvas to measure and draw the text
    const textCanvas = document.createElement('canvas');
    const textCtx = textCanvas.getContext('2d');
    if (!textCtx) return;

    textCtx.font = font;
    if ('letterSpacing' in textCtx) {
        (textCtx as any).letterSpacing = letterSpacing;
    }
    const textMetrics = textCtx.measureText(text.toUpperCase());
    const textWidth = textMetrics.width;
    const textHeight = textMetrics.actualBoundingBoxAscent + textMetrics.actualBoundingBoxDescent;
    
    const canvasWidth = textWidth + 40; // padding
    const canvasHeight = textHeight + 40; // padding
    
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    ctx.scale(dpr, dpr);
    
    // Draw text on the temp canvas to get pixel data
    textCanvas.width = canvas.width;
    textCanvas.height = canvas.height;
    textCtx.font = font;
    textCtx.textBaseline = 'middle';
    textCtx.textAlign = 'center';
    if ('letterSpacing' in textCtx) {
        (textCtx as any).letterSpacing = letterSpacing;
    }
    textCtx.fillStyle = color;
    textCtx.fillText(text.toUpperCase(), canvasWidth / 2, canvasHeight / 2);
    
    const imageData = textCtx.getImageData(0, 0, textCanvas.width, textCanvas.height);
    const data = imageData.data;
    allParticles.current = [];
    
    const sampleRate = 3;
    for (let y = 0; y < imageData.height; y += sampleRate) {
        for (let x = 0; x < imageData.width; x += sampleRate) {
            const index = (y * imageData.width + x) * 4;
            if (data[index + 3] > 128) { // Check alpha channel
                const r = data[index];
                const g = data[index + 1];
                const b = data[index + 2];
                allParticles.current.push({
                    x: x / dpr, y: y / dpr,
                    originX: x / dpr, originY: y / dpr,
                    vx: 0, vy: 0,
                    color: `rgb(${r}, ${g}, ${b})`,
                    isReleased: false,
                    reformStartX: 0, reformStartY: 0,
                });
            }
        }
    }
    // Shuffle to make disintegration appear more random
    allParticles.current.sort(() => Math.random() - 0.5);

    phaseStartTime.current = performance.now();
    lastTimestamp.current = performance.now();
    animationFrameId.current = requestAnimationFrame(animate);

    return () => {
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
    };
  }, [text, font, color, letterSpacing]);

  const animate = (timestamp: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const dpr = window.devicePixelRatio || 1;
    const canvasWidth = canvas.width / dpr;
    const canvasHeight = canvas.height / dpr;

    const delta = (timestamp - lastTimestamp.current) / 1000; // seconds
    lastTimestamp.current = timestamp;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const elapsedTime = timestamp - phaseStartTime.current;

    // --- Phase Logic ---
    if (phase.current === 'DISINTEGRATING') {
      const progress = Math.min(1, elapsedTime / DISINTEGRATION_DURATION);
      const releaseThreshold = allParticles.current.length * progress;

      allParticles.current.forEach((p, index) => {
        if (!p.isReleased && index < releaseThreshold) {
          p.isReleased = true;
          p.vx = (Math.random() - 0.5) * 20;
          p.vy = (Math.random() - 0.5) * 20;
          p.life = 10; // Set 10 second lifetime
          activeParticles.current.push(p);
        }
      });
      
      ctx.fillStyle = color;
      allParticles.current.forEach(p => {
        if (!p.isReleased) {
           ctx.fillRect(p.originX, p.originY, 2, 2);
        }
      });
      
      if (progress >= 1) {
        phase.current = 'AWAITING_REFORMATION';
      }
    } else if (phase.current === 'AWAITING_REFORMATION') {
      if (activeParticles.current.length === 0) {
        phase.current = 'REFORMING';
        phaseStartTime.current = timestamp;

        allParticles.current.forEach(p => {
          p.isReleased = false;
          p.reformStartX = p.originX - canvasWidth / 1.5;
          p.reformStartY = p.originY - canvasHeight * 1.5;
          p.x = p.reformStartX;
          p.y = p.reformStartY;
        });
        activeParticles.current = [...allParticles.current];
      }
    } else if (phase.current === 'REFORMING') {
      const progress = Math.min(1, elapsedTime / REFORMATION_DURATION);
      const ease = 1 - Math.pow(1 - progress, 4);
      
      activeParticles.current.forEach(p => {
        p.x = p.reformStartX + (p.originX - p.reformStartX) * ease;
        p.y = p.reformStartY + (p.originY - p.reformStartY) * ease;
      });

      if (progress >= 1) {
        phase.current = 'COMPLETE';
      }
    }

    // --- Particle Update & Draw ---
    const driftVx = -GRID_SPEED_PX_PER_SEC;
    const driftVy = -GRID_SPEED_PX_PER_SEC;
    
    for (let i = activeParticles.current.length - 1; i >= 0; i--) {
        const p = activeParticles.current[i];
        
        if (phase.current === 'DISINTEGRATING' || phase.current === 'AWAITING_REFORMATION') {
          p.vx += (driftVx - p.vx) * 0.05;
          p.vy += (driftVy - p.vy) * 0.05;
          p.x += p.vx * delta;
          p.y += p.vy * delta;

          if (p.life !== undefined) {
            p.life -= delta;
            if (p.life <= 0) {
              activeParticles.current.splice(i, 1);
              continue;
            }
          }
        }
        
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 2, 2);
    }
    
    if (phase.current !== 'COMPLETE') {
      animationFrameId.current = requestAnimationFrame(animate);
    } else {
      ctx.fillStyle = color;
      allParticles.current.forEach(p => {
        ctx.fillRect(p.originX, p.originY, 2, 2);
      });
    }
  };

  return <canvas ref={canvasRef} />;
};

export default DisintegratingText;
