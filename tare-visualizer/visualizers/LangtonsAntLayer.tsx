
import React, { useRef, useEffect } from 'react';
import { LangtonsAntLayerSettings, GlobalSettings, Layer, LayerType } from '../types';

interface Ant {
  x: number;
  y: number;
  dir: number; // 0=up, 1=right, 2=down, 3=left
}

interface LangtonsAntLayerProps {
  layer: Layer;
  globalSettings: GlobalSettings;
  isBurning: boolean;
}

const CELL_SIZE = 4;
const MAX_ANTS = 10;
const NORMAL_STATE_COLORS = [
  '#FFFFFF', '#FF3B30', '#FF9500', '#FFCC00', '#4CD964', '#34C759', 
  '#5AC8FA', '#007AFF', '#5856D6', '#AF52DE', '#FF2D55', '#A2845E',
];
const FIRE_STATE_COLORS = [
    '#FFFFFF', '#FFFF00', '#FFD700', '#FFA500', '#FF4500', '#FF0000',
    '#FFFFE0', '#FFCC88', '#FF8C00', '#CD5C5C', '#8B0000', '#B22222',
];


const LangtonsAntLayer: React.FC<LangtonsAntLayerProps> = ({ layer, globalSettings, isBurning }) => {
  if (layer.settings.type !== LayerType.ANT) return null;
  const { settings } = layer;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef(new Map<string, number>());
  const antsRef = useRef<Ant[]>([]);
  const speedAccumulatorRef = useRef(0);
  const renderedSpeedRef = useRef(settings.speed);
  const lastAntCount = useRef(0);
  const lastRule = useRef(settings.rule);
  const burnGridClearTimeout = useRef<number | null>(null);

  // Main simulation and render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let lastRenderTime = 0;

    if (isBurning && !burnGridClearTimeout.current) {
        burnGridClearTimeout.current = window.setTimeout(() => {
            gridRef.current.clear();
            antsRef.current = [];
        }, 1000);
    } else if (!isBurning && burnGridClearTimeout.current) {
        clearTimeout(burnGridClearTimeout.current);
        burnGridClearTimeout.current = null;
    }

    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        const dpr = window.devicePixelRatio || 1;
        const width = parent.offsetWidth;
        const height = parent.offsetHeight;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        ctx.scale(dpr, dpr);
      }
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = (timestamp: number) => {
      if (timestamp - lastRenderTime > 16) { // Cap at roughly 60fps
        lastRenderTime = timestamp;
        
        const width = canvas.width / (window.devicePixelRatio || 1);
        const height = canvas.height / (window.devicePixelRatio || 1);
        const gridWidth = Math.floor(width / CELL_SIZE);
        const gridHeight = Math.floor(height / CELL_SIZE);
        
        if (isBurning) {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(0,0,width,height);
        } else {
            ctx.clearRect(0, 0, width, height);
        }

        // Handle Ant Count or Rule Changes
        if (!isBurning && (settings.antCount !== lastAntCount.current || settings.rule !== lastRule.current)) {
            if (settings.rule !== lastRule.current) {
                gridRef.current.clear();
                lastRule.current = settings.rule;
            }
            if (settings.antCount === 0) {
                antsRef.current = [];
                gridRef.current.clear();
            } else {
                antsRef.current = antsRef.current.slice(0, settings.antCount);
                 if (settings.antCount > lastAntCount.current) {
                    const newAnts = settings.antCount - lastAntCount.current;
                    for(let i = 0; i < newAnts; i++) {
                        const antIndex = lastAntCount.current + i;
                        if (antIndex >= MAX_ANTS) break;
                         antsRef.current.push({
                            x: Math.floor(gridWidth / 2 + (Math.random() - 0.5) * 50),
                            y: Math.floor(gridHeight / 2 + (Math.random() - 0.5) * 50),
                            dir: Math.floor(Math.random() * 4),
                        });
                    }
                }
            }
            if (settings.rule !== lastRule.current) {
                gridRef.current.clear();
            }
            lastAntCount.current = settings.antCount;
        }

        const { speed, rule } = settings;
        const ease = Math.min(1, 0.05 * globalSettings.driftSpeed);
        
        const targetSpeed = isBurning ? 500 : speed;
        renderedSpeedRef.current += (targetSpeed - renderedSpeedRef.current) * ease;
        
        speedAccumulatorRef.current += renderedSpeedRef.current;
        const stepsToRun = Math.floor(speedAccumulatorRef.current);
        speedAccumulatorRef.current -= stepsToRun;

        const numStates = rule.length;

        // Run simulation steps for each ant
        for (let i = 0; i < stepsToRun; i++) {
          antsRef.current.forEach(ant => {
            const key = `${ant.x},${ant.y}`;
            const cellState = gridRef.current.get(key) || 0;
            const turnDirection = rule[cellState];

            if (turnDirection === 'R') {
              ant.dir = (ant.dir + 1) % 4;
            } else if (turnDirection === 'L') {
              ant.dir = (ant.dir - 1 + 4) % 4;
            }
            
            gridRef.current.set(key, (cellState + 1) % numStates);
            
            switch (ant.dir) {
              case 0: ant.y -= 1; break; // Up
              case 1: ant.x += 1; break; // Right
              case 2: ant.y += 1; break; // Down
              case 3: ant.x -= 1; break; // Left
            }
            ant.x = (ant.x + gridWidth) % gridWidth;
            ant.y = (ant.y + gridHeight) % gridHeight;
          });
        }
        
        const stateColors = isBurning ? FIRE_STATE_COLORS : NORMAL_STATE_COLORS;
        // Draw grid
        for (const [key, state] of gridRef.current.entries()) {
            if (state === 0 && !isBurning) continue;
            const [xStr, yStr] = key.split(',');
            const x = parseInt(xStr, 10);
            const y = parseInt(yStr, 10);
            
            ctx.fillStyle = stateColors[state % stateColors.length];
            ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
        }
      }
      
      animationFrameId = requestAnimationFrame(render);
    };
    
    render(0);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
      if (burnGridClearTimeout.current) {
          clearTimeout(burnGridClearTimeout.current);
      }
    };
  }, [settings, globalSettings, isBurning]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default LangtonsAntLayer;
