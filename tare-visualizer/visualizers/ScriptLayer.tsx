

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ScriptLayerSettings, GlobalSettings, AudioAnalysisData, ScriptParam, Layer, LayerType } from '../types';

interface CompiledScript {
    key: string;
    script: Function | null;
    params: Record<string, number>;
    state: any;
}

interface CanvasInstance {
    id: 'A' | 'B';
    canvasRef: React.RefObject<HTMLCanvasElement>;
    scriptInstance: CompiledScript | null;
    isActive: boolean;
}

interface ScriptLayerProps {
    layer: Layer;
    audioData: AudioAnalysisData;
    globalSettings: GlobalSettings;
    isBurning: boolean;
}

const ScriptLayer: React.FC<ScriptLayerProps> = ({ layer, audioData, globalSettings, isBurning }) => {
    if (layer.settings.type !== LayerType.SCRIPT) return null;
    const { settings } = layer;
    const { scriptSlots, activeSlotIndex } = settings;
    const activeSlot = scriptSlots[activeSlotIndex];
    
    const canvasARef = useRef<HTMLCanvasElement>(null);
    const canvasBRef = useRef<HTMLCanvasElement>(null);
    const transitionRef = useRef({ progress: 1, duration: 500, from: 'A', to: 'B' });

    const [canvasInstances, setCanvasInstances] = useState<[CanvasInstance, CanvasInstance]>([
        { id: 'A', canvasRef: canvasARef, scriptInstance: null, isActive: true },
        { id: 'B', canvasRef: canvasBRef, scriptInstance: null, isActive: false }
    ]);

    // This effect syncs the canvas instances with the available slots, cleaning up deleted ones.
    useEffect(() => {
        setCanvasInstances(prevInstances => {
            return prevInstances.map(instance => {
                if (instance.scriptInstance && !scriptSlots.find(s => s.id === instance.scriptInstance.key)) {
                    // This script was deleted from the main list. Clear it from the canvas instance.
                    return { ...instance, scriptInstance: null };
                }
                return instance;
            }) as [CanvasInstance, CanvasInstance];
        });
    }, [scriptSlots]);


    // Effect to handle slot changes and trigger transitions
    useEffect(() => {
        if (!activeSlot || isBurning) return;

        const currentActiveInstance = canvasInstances.find(c => c.isActive);
        if (currentActiveInstance?.scriptInstance?.key === activeSlot.id) {
            // If the active slot's params change, just update the script instance
            const newParams = (activeSlot.params || []).reduce((acc, p) => {
                acc[p.name] = p.value;
                return acc;
            }, {} as Record<string, number>);

            setCanvasInstances(prev => prev.map(c => 
                c.isActive ? { ...c, scriptInstance: { ...c.scriptInstance!, params: newParams } } : c
            ) as [CanvasInstance, CanvasInstance]);

            return;
        };

        const hiddenInstanceIndex = canvasInstances.findIndex(c => !c.isActive);
        const hiddenInstance = canvasInstances[hiddenInstanceIndex];
        
        try {
            const newScript = new Function('ctx', 'width', 'height', 'time', 'audioData', 'params', 'state', 'transition', activeSlot.jsContent);
            const newParams = (activeSlot.params || []).reduce((acc, p) => {
                acc[p.name] = p.value;
                return acc;
            }, {} as Record<string, number>);
            
            const newScriptInstance: CompiledScript = {
                key: activeSlot.id,
                script: newScript,
                params: newParams,
                state: {},
            };
            
            setCanvasInstances(prev => {
                const newInstances = [...prev];
                newInstances[hiddenInstanceIndex] = { ...hiddenInstance, scriptInstance: newScriptInstance, isActive: true };
                const activeInstanceIndex = (hiddenInstanceIndex + 1) % 2;
                newInstances[activeInstanceIndex] = { ...newInstances[activeInstanceIndex], isActive: false };
                return newInstances as [CanvasInstance, CanvasInstance];
            });

            transitionRef.current = {
                progress: 0,
                duration: globalSettings.driftSpeed > 0 ? 1000 / globalSettings.driftSpeed : 1,
                from: currentActiveInstance!.id,
                to: hiddenInstance.id,
            }
        } catch (e) {
            console.error("Error compiling new script:", e);
        }

    }, [activeSlot, globalSettings.driftSpeed, isBurning, canvasInstances]);


    // The main render loop
    useEffect(() => {
        let animationFrameId: number;

        const render = (time: number) => {
            // Update transition progress
            if (transitionRef.current.progress < 1 && !isBurning) {
                transitionRef.current.progress = Math.min(1, transitionRef.current.progress + 16.67 / transitionRef.current.duration);
            }

            canvasInstances.forEach(instance => {
                const canvas = instance.canvasRef.current;
                const scriptInstance = instance.scriptInstance;
                if (!canvas) return;

                const ctx = canvas.getContext('2d');
                if (!ctx) return;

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
                
                if (!scriptInstance || !scriptInstance.script) return;

                let shouldRender = false;
                let transitionType: 'intro' | 'outro' | 'loop' = 'loop';
                let transitionProgress = 1.0;
                
                const isTransitioning = transitionRef.current.progress < 1;

                if (isTransitioning) {
                    if (instance.id === transitionRef.current.to) {
                        shouldRender = true;
                        transitionType = 'intro';
                        transitionProgress = transitionRef.current.progress;
                    } else if (instance.id === transitionRef.current.from) {
                        shouldRender = true;
                        transitionType = 'outro';
                        transitionProgress = 1.0 - transitionRef.current.progress;
                    }
                } else { // Not transitioning
                    if (instance.isActive) {
                        shouldRender = true;
                        // transitionType and transitionProgress are already correct for 'loop'
                    }
                }

                if (shouldRender && transitionProgress > 0) {
                    try {
                        const modifiedAudioData = { ...audioData, overall: audioData.overall * layer.audioReactivity };
                        scriptInstance.script(
                            ctx,
                            width,
                            height,
                            time,
                            modifiedAudioData,
                            scriptInstance.params,
                            scriptInstance.state,
                            { progress: transitionProgress, type: transitionType }
                        );
                    } catch (e) {
                        console.error(`Error executing script ${scriptInstance.key}:`, e);
                        // Optionally draw an error on the canvas
                        ctx.fillStyle = 'red';
                        ctx.fillText('Script Error', 10, 20);
                    }
                }
                
                if (isBurning && instance.isActive) {
                    // Draw fire overlay on top of the user script
                    ctx.globalAlpha = 0.6;
                    const grad = ctx.createRadialGradient(width/2, height, 0, width/2, height, height * (1 + Math.sin(time/200) * 0.1));
                    grad.addColorStop(0, 'rgba(255, 200, 0, 0.8)');
                    grad.addColorStop(0.5, 'rgba(255, 100, 0, 0.5)');
                    grad.addColorStop(1, 'rgba(200, 0, 0, 0)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(0, 0, width, height);

                    // Draw some embers
                    ctx.fillStyle = 'rgba(255, 255, 200, 0.9)';
                    for(let i=0; i < 50; i++) {
                        const x = (Math.random() * width * 1.2 - width * 0.1);
                        const y = height - ((Math.random() * Math.random()) * height);
                        const size = Math.random() * 3;
                        ctx.fillRect(x, y, size, size);
                    }

                    ctx.globalAlpha = 1.0;
                }
            });

            animationFrameId = requestAnimationFrame(render);
        };
        animationFrameId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(animationFrameId);
    }, [canvasInstances, audioData, globalSettings, isBurning, layer]);

    const canvasStyle: React.CSSProperties = {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {canvasInstances.map(instance => (
                <canvas
                    key={instance.id}
                    ref={instance.canvasRef}
                    style={canvasStyle}
                />
            ))}
        </div>
    );
};

export default ScriptLayer;