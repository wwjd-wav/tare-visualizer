import React, { useRef, useEffect, useMemo } from 'react';
import { produce } from 'https://esm.sh/immer@10.0.3';
import { ImageLayerSettings, AudioAnalysisData, ImageSlot, GlobalSettings, SingleImageEffectProps, Layer, LayerType } from '../types';


interface RenderedSettings extends SingleImageEffectProps {
    driftPanX: number;
    driftPanY: number;
}

interface ImageLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  isBurning: boolean;
  onUpdateLayerSettings: (id: string, newSettings: Partial<ImageLayerSettings>) => void;
  selectedLayer: Layer | null;
}

const ImageLayer: React.FC<ImageLayerProps> = ({ layer, audioData, globalSettings, isBurning, onUpdateLayerSettings, selectedLayer }) => {
  if (layer.settings.type !== LayerType.IMAGE) return null;
  const { settings, audioReactivity } = layer;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const interpolatedSettingsRef = useRef<Map<string, RenderedSettings>>(new Map());
  const burnProgress = useRef(0);
  const dragStateRef = useRef<{
    isDragging: boolean;
    slotId: string | null;
    startX: number;
    startY: number;
    initialPanX: number;
    initialPanY: number;
  }>({ isDragging: false, slotId: null, startX: 0, startY: 0, initialPanX: 0, initialPanY: 0 });

  const activeSlot = useMemo(() => 
      settings.activeSlotIndex !== null ? settings.slots[settings.activeSlotIndex] : null,
      [settings.slots, settings.activeSlotIndex]
  );
  
  // Effect for pre-loading all images from all slots
  useEffect(() => {
    settings.slots.forEach(slot => {
        if (slot.url && !imagesRef.current.has(slot.url)) {
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.src = slot.url;
            img.onload = () => {
                imagesRef.current.set(slot.url, img);
            };
            img.onerror = () => {
                console.error(`Failed to load image: ${slot.url}`);
                imagesRef.current.delete(slot.url);
            };
        }
    });
  }, [settings.slots]);

  // Effect for direct manipulation (pan/zoom)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const isInteractive = selectedLayer?.type === LayerType.PARTICLE;
    canvas.style.cursor = isInteractive ? 'grab' : 'default';
    
    if (!isInteractive) {
      // The cleanup function from a previous run will have removed any old listeners.
      return;
    }

    const getSlotAtPosition = (x: number, y: number): ImageSlot | null => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = x - rect.left;
        const mouseY = y - rect.top;

        if (settings.layout === 'single') {
            return activeSlot;
        }
        if (!settings.slots || settings.slots.length === 0) return null;

        const is1x2 = settings.layout === 'grid1x2';
        const numCols = 2;
        const numRows = is1x2 ? 1 : 2;

        const cellWidth = rect.width / numCols;
        const cellHeight = rect.height / numRows;
        
        const col = Math.floor(mouseX / cellWidth);
        const row = Math.floor(mouseY / cellHeight);

        const index = row * numCols + col;
        return settings.slots[index] || null;
    };

    const handleMouseDown = (e: MouseEvent) => {
        e.preventDefault();
        const slot = getSlotAtPosition(e.clientX, e.clientY);
        if (slot) {
            dragStateRef.current = {
                isDragging: true,
                slotId: slot.id,
                startX: e.clientX,
                startY: e.clientY,
                initialPanX: slot.panX,
                initialPanY: slot.panY,
            };
            canvas.style.cursor = 'grabbing';
        }
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!dragStateRef.current.isDragging || !dragStateRef.current.slotId) return;
        e.preventDefault();

        const { startX, startY, initialPanX, initialPanY, slotId } = dragStateRef.current;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        const rect = canvas.getBoundingClientRect();
        const newPanX = initialPanX - (dx / (rect.width / 2));
        const newPanY = initialPanY - (dy / (rect.height / 2));
        
        const clampedPanX = Math.max(-1, Math.min(1, newPanX));
        const clampedPanY = Math.max(-1, Math.min(1, newPanY));
        
        onUpdateLayerSettings(layer.id, { 
            slots: produce(settings.slots, draft => {
                const slot = draft.find(s => s.id === slotId);
                if (slot) {
                    slot.panX = clampedPanX;
                    slot.panY = clampedPanY;
                }
            }) 
        });
    };

    const handleMouseUp = (e: MouseEvent) => {
        if (dragStateRef.current.isDragging) {
            e.preventDefault();
            dragStateRef.current = { isDragging: false, slotId: null, startX: 0, startY: 0, initialPanX: 0, initialPanY: 0 };
            canvas.style.cursor = 'grab';
        }
    };

    const handleWheel = (e: WheelEvent) => {
        e.preventDefault();
        const slot = getSlotAtPosition(e.clientX, e.clientY);
        if (slot) {
            const zoomAmount = e.deltaY * -0.001;
            const newZoom = Math.max(0.5, Math.min(5, slot.zoom + zoomAmount));
            
            onUpdateLayerSettings(layer.id, {
                slots: produce(settings.slots, draft => {
                    const draftSlot = draft.find(s => s.id === slot.id);
                    if (draftSlot) {
                        draftSlot.zoom = newZoom;
                    }
                })
            });
        }
    };

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
        canvas.removeEventListener('mousedown', handleMouseDown);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        canvas.removeEventListener('wheel', handleWheel);
        if(canvas) canvas.style.cursor = 'default';
    }

  }, [settings, activeSlot, layer.id, onUpdateLayerSettings, selectedLayer]);


  // Main render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    let animationFrameId: number;

    const drawImage = (image: HTMLImageElement, slotSettings: ImageSlot, targetX: number, targetY: number, targetWidth: number, targetHeight: number) => {
        const id = slotSettings.id;

        // Initialize or retrieve interpolated settings for the current slot
        if (!interpolatedSettingsRef.current.has(id)) {
            interpolatedSettingsRef.current.set(id, {
                ...slotSettings,
                driftPanX: 0,
                driftPanY: 0,
            });
        }
        const current = interpolatedSettingsRef.current.get(id)!;
        const target = slotSettings;
        const ease = 0.2;

        // Interpolate all numeric properties for smooth visual changes
        for (const key in target) {
            const propName = key as keyof ImageSlot;
            if (typeof target[propName] === 'number' && typeof current[propName] === 'number' && !isBurning) {
                // Don't interpolate pan/zoom if user is dragging/zooming that specific slot
                const isInteracting = dragStateRef.current.isDragging && dragStateRef.current.slotId === id;
                if (isInteracting && (propName === 'panX' || propName === 'panY' || propName === 'zoom')) {
                    current[propName] = target[propName];
                } else {
                    (current[propName] as number) += ((target[propName] as number) - (current[propName] as number)) * ease;
                }
            } else {
                current[propName] = target[propName]; // For booleans like 'mirror'
            }
        }
        
        let { hue, contrast, saturate, blur, mirror, pixelation, zoom } = current;
        let { panX, panY } = current;

        // Apply Drift Engine for pan
        if (globalSettings.driftSpeed > 0 && !isBurning) {
            const driftTime = performance.now() / 10000;
            const driftAmount = 0.1 * globalSettings.driftSpeed;
            const targetDriftX = Math.sin(driftTime + id.charCodeAt(5)) * driftAmount;
            const targetDriftY = Math.cos(driftTime + id.charCodeAt(6)) * driftAmount;
            current.driftPanX += (targetDriftX - current.driftPanX) * 0.05; 
            current.driftPanY += (targetDriftY - current.driftPanY) * 0.05;
            panX += current.driftPanX;
        }

        if (globalSettings.audioReactivityEnabled && !isBurning) {
            const highPulse = audioData.high * audioReactivity;
            const midPulse = audioData.mid * audioReactivity;

            blur += highPulse * 2.0; // Subtle blur on highs
            contrast += midPulse * 25; // Pulse contrast on mids
            saturate += midPulse * 25; // Pulse saturation on mids
            
            if (audioData.beat) {
                // Quick, small displacement on beat
                panX += (Math.random() - 0.5) * 0.04 * audioReactivity;
                panY += (Math.random() - 0.5) * 0.04 * audioReactivity;
            }
        }
        
        if (isBurning) {
            saturate = 200;
            contrast = 200;
            hue = Math.random() * 40 - 20; // flicker around orange/red
            blur = 5 + Math.random() * 5;
            panX += (Math.random() - 0.5) * 0.1;
            panY += (Math.random() - 0.5) * 0.1;
            zoom += Math.sin(performance.now() / 50) * 0.05;
        }

        ctx.save();
        
        // Clipping region for the current cell
        ctx.beginPath();
        ctx.rect(targetX, targetY, targetWidth, targetHeight);
        ctx.clip();
        
        // Calculate source image crop to fit the target cell
        const canvasAspect = targetWidth / targetHeight;
        const imageAspect = image.width / image.height;
        let sWidth = image.width;
        let sHeight = image.height;
        
        if (canvasAspect > imageAspect) sHeight = image.width / canvasAspect;
        else sWidth = image.height * canvasAspect;

        const finalPanX = Math.max(-1, Math.min(1, panX));
        const finalPanY = Math.max(-1, Math.min(1, panY));
        
        const sx = ((image.width - sWidth) / 2) * (1 + finalPanX);
        const sy = ((image.height - sHeight) / 2) * (1 + finalPanY);
        
        // Apply transforms to the context
        ctx.translate(targetX + targetWidth / 2, targetY + targetHeight / 2);
        if (mirror) ctx.scale(-1, 1);
        
        ctx.scale(zoom, zoom);
        ctx.translate(-(targetX + targetWidth / 2), -(targetY + targetHeight / 2));
        
        // Define filters to be applied
        const filterString = `blur(${blur}px) contrast(${contrast}%) saturate(${saturate}%) hue-rotate(${hue % 360}deg)`;

        if (pixelation > 1 && !isBurning) {
            // Use a temporary canvas for the pixelation effect to ensure crisp pixels
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            const tempWidth = Math.max(1, Math.floor(targetWidth / pixelation));
            const tempHeight = Math.max(1, Math.floor(targetHeight / pixelation));
            tempCanvas.width = tempWidth;
            tempCanvas.height = tempHeight;

            if (tempCtx) {
                // Draw the full source image into the small temp canvas, applying filters there
                tempCtx.filter = filterString;
                tempCtx.drawImage(image, 0, 0, image.width, image.height, 0, 0, tempWidth, tempHeight);
                
                // Draw the small canvas onto the main canvas, letting the browser upscale it without smoothing
                ctx.imageSmoothingEnabled = false;
                // Calculate the transformed destination rect based on pan/zoom
                const panOffsetX = -finalPanX * (targetWidth * zoom - targetWidth) / 2;
                const panOffsetY = -finalPanY * (targetHeight * zoom - targetHeight) / 2;
                ctx.drawImage(tempCanvas, targetX + panOffsetX, targetY + panOffsetY, targetWidth, targetHeight);
            }
        } else {
            // Standard drawing with filters
            ctx.filter = filterString;
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(image, sx, sy, sWidth, sHeight, targetX, targetY, targetWidth, targetHeight);
        }

        ctx.restore();
    };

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
        
        ctx.clearRect(0, 0, width, height);

        if (isBurning) {
            if (burnProgress.current < 1) {
                // ~2.5 second duration
                burnProgress.current = Math.min(1, burnProgress.current + 1 / (2.5 * 60)); 
            }
        } else {
            burnProgress.current = 0;
        }
        
        const { layout, slots } = settings;
        
        if (layout === 'single') {
            if (activeSlot) {
                const image = imagesRef.current.get(activeSlot.url);
                if (image) {
                    drawImage(image, activeSlot, 0, 0, width, height);
                }
            }
        } else { // Grid layouts
            const is1x2 = layout === 'grid1x2';
            const numCols = 2;
            const numRows = is1x2 ? 1 : 2;
            const numCells = numCols * numRows;
            const cellWidth = width / numCols;
            const cellHeight = height / numRows;

            for (let i = 0; i < numCells; i++) {
                const slot = slots[i];
                if (!slot) continue;
                
                const image = imagesRef.current.get(slot.url);
                if (image) {
                    const col = i % numCols;
                    const row = Math.floor(i / numCols);
                    const x = col * cellWidth;
                    const y = row * cellHeight;
                    drawImage(image, slot, x, y, cellWidth, cellHeight);
                }
            }
        }

        if (isBurning) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';
            const radius = burnProgress.current * (Math.max(width, height) * 0.8);
            ctx.beginPath();
            ctx.arc(width/2, height/2, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = 'destination-in';
            const ringOuterRadius = burnProgress.current * (Math.max(width, height) * 0.82);
            const ringInnerRadius = burnProgress.current * (Math.max(width, height) * 0.78);

            ctx.beginPath();
            ctx.arc(width/2, height/2, ringOuterRadius, 0, Math.PI * 2);
            ctx.arc(width/2, height/2, ringInnerRadius, 0, Math.PI * 2, true);
            ctx.fillStyle = 'white';
            ctx.fill();
            ctx.restore();
        }

        animationFrameId = requestAnimationFrame(render);
    }
    animationFrameId = requestAnimationFrame(render);

    return () => {
        cancelAnimationFrame(animationFrameId);
    }
  }, [settings, audioData, globalSettings, activeSlot, isBurning, audioReactivity]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default ImageLayer;