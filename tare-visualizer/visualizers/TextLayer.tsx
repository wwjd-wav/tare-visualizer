
import React, { useRef, useEffect, useState } from 'react';
import { TextLayerSettings, TextPreset, AudioAnalysisData, GlobalSettings, Layer, LayerType, BlendMode, LangtonsAntLayerSettings, CustomTextLayerSettings, ParticleLayerSettings } from '../types';

interface TextLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  layers: Layer[];
  isBurning: boolean;
}

const SYMBOLS_CHARS = "⏀⏁⏂⏃⏄⏅⏆⏇⏈⏉⏊⏋⏌⏍⏎⏏" + 
"⎐⎑⎒⎓⎔⎕⎛⎞⎜⎟⎝⎠⎡⎤⎢⎥⎧⎫⎨⎬⎪⎭⎩" + 
"⚀⚁⚂⚃⚄⚅" + 
"⣀⣄⣆⣇⣧⣷⣽⣿" + 
"╲╱╳";

const KATAKANA_CHARS = "アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプエェケセテネヘメレヱゲゼデベペオォコソトノホモヨョロヲゴゾドボポヴッン";


interface Symbol {
    x: number;
    y: number;
    vx: number;
    vy: number;
    char: string;
    life: number;
    initialLife: number;
    size: number;
    originY?: number; // for burn effect
}

interface MatrixLine {
    y: number;
    text: string;
    xOffset: number;
}

interface MatrixState {
    line1: MatrixLine;
    line2: MatrixLine;
}


const Bar = ({ value }: { value: number }) => (
    <div className="w-full h-1 bg-current/20 my-0.5">
        <div className="h-full bg-current" style={{ width: `${Math.min(value, 1) * 100}%`, transition: 'width 0.05s linear' }}></div>
    </div>
);

const DevPanel: React.FC<Omit<TextLayerProps, 'settings' | 'isBurning' | 'layer'>> = ({ audioData, globalSettings, layers }) => {
    const { low, mid, high, beat, detectedBpm } = audioData;
    const { driftSpeed, bpmMode, vibe, audioReactivityEnabled, bpm: activeBpm } = globalSettings;
    const driftEnabled = driftSpeed > 0;
    
    const audioFx = [];
    if (audioReactivityEnabled) {
      audioFx.push("SYS: Beat Detection");
      layers.forEach(l => {
        if (!l.visible || l.audioReactivity === 0) return;
        const settings = l.settings;

        switch(l.type) {
          case LayerType.BACKGROUND:
            if (settings.type === LayerType.BACKGROUND) {
                if (settings.noiseAmount > 0) audioFx.push("BKG: Noise Pulse (Overall)");
                audioFx.push("BKG: Gradient Swirl (High)");
                if (settings.vignetteStrength > 0) audioFx.push("BKG: Vignette Pulse (Overall)");
                if (settings.scanLinesStrength > 0) audioFx.push("BKG: Scanline Thick (High)");
            }
            break;
          case LayerType.IMAGE:
            audioFx.push("IMG: Pan Shake (Beat)");
            audioFx.push("IMG: Blur Pulse (High)");
            audioFx.push("IMG: Contrast/Sat Pulse (Mid)");
            break;
          case LayerType.USER_VIDEO:
            audioFx.push("VID: Speed Boost (Overall)");
            break;
          case LayerType.PARTICLE:
             if (settings.type === LayerType.PARTICLE) {
                audioFx.push("PRT: Trail Length (Overall)");
                audioFx.push("PRT: Particle Size (High)");
                if (settings.colorFromAudio) audioFx.push("PRT: Color (L/M/H)");
                
                switch(settings.behavior) {
                    case 'Spray': audioFx.push("PRT(Spray): Spawn/Life (High)"); break;
                    case 'Swarm': audioFx.push("PRT(Swarm): Speed (High)"); break;
                    case 'Cloth': audioFx.push("PRT(Cloth): Wind (Mid)"); break;
                    case 'River': audioFx.push("PRT(River): Turbulence"); break;
                }
             }
            break;
          case LayerType.SCRIPT:
            audioFx.push("SCRIPT: Raw Audio Input");
            break;
          case LayerType.TEXT:
            if (settings.type === LayerType.TEXT) {
                if (settings.preset === TextPreset.MATRIX) audioFx.push("TXT(Matrix): Glitch Jump (Beat)");
                if (settings.preset === TextPreset.HUD) audioFx.push("TXT(HUD): Scale Pulse (Beat)");
                if (settings.preset === TextPreset.SYMBOLS) audioFx.push("TXT(Symbols): Spawn (Beat)");
            }
            break;
          case LayerType.CUSTOM_TEXT:
            if(settings.type === LayerType.CUSTOM_TEXT && settings.fluidDynamics > 0) {
                audioFx.push("C-TXT: Fluid Dynamics (Low)");
            }
            break;
        }
      });
    }

    const driftFx = [];
    if (driftEnabled) {
      driftFx.push("SYS: Param Smoothing");
      layers.forEach(l => {
        if (!l.visible) return;
        switch(l.type) {
          case LayerType.IMAGE:
            driftFx.push("IMG: Pan Drift");
            break;
          case LayerType.USER_VIDEO:
            driftFx.push("VID: Crossfade Speed");
            break;
          case LayerType.SCRIPT:
            driftFx.push("SCRIPT: Crossfade Speed");
            break;
        }
      });
    }

    return (
        <div className="p-2 flex gap-x-4 font-mono text-xs w-full h-full pointer-events-none">
            {/* Column 1: Audio & System */}
            <div className="flex-shrink-0 w-48 space-y-2">
                <div>
                    <h3 className="uppercase tracking-widest border-b border-current/50 pb-1 mb-1">Audio</h3>
                    <p>Low</p><Bar value={low} />
                    <p>Mid</p><Bar value={mid} />
                    <p>High</p><Bar value={high} />
                    <p>Beat: <span className={`inline-block w-2 h-2 rounded-full transition-transform duration-75 ${beat ? 'bg-current scale-150' : 'bg-current/20 scale-100'}`}></span></p>
                </div>
                 <div>
                    <h3 className="uppercase tracking-widest border-b border-current/50 pb-1 mb-1">System</h3>
                    <p>BPM (Live): {detectedBpm > 0 ? detectedBpm.toFixed(1) : '...'}</p>
                    <p>BPM (Active): {activeBpm.toFixed(1)} [{bpmMode.toUpperCase()}]</p>
                    <p>Vibe: {vibe}</p>
                    <p>Drift: {driftEnabled ? `ON (x${driftSpeed.toFixed(1)})` : 'OFF'}</p>
                    <p>Audio FX: {audioReactivityEnabled ? 'ON' : 'OFF'}</p>
                </div>
            </div>

            {/* Column 2: FX Lists */}
            <div className="flex-grow grid grid-cols-2 gap-x-4">
                 <div className="h-full flex flex-col">
                     <h3 className="uppercase tracking-widest border-b border-current/50 pb-1 mb-1 flex-shrink-0">Audio FX ({audioFx.length})</h3>
                     <div className="space-y-0.5 opacity-70 overflow-y-auto flex-grow">
                        {audioFx.length > 0 
                            ? audioFx.map(fx => <p key={fx}>{fx}</p>)
                            : <p>None</p>
                        }
                     </div>
                </div>
                 <div className="h-full flex flex-col">
                     <h3 className="uppercase tracking-widest border-b border-current/50 pb-1 mb-1 flex-shrink-0">Drift FX ({driftFx.length})</h3>
                     <div className="space-y-0.5 opacity-70 overflow-y-auto flex-grow">
                        {driftFx.length > 0 
                            ? driftFx.map(fx => <p key={fx}>{fx}</p>)
                            : <p>None</p>
                        }
                     </div>
                </div>
            </div>
        </div>
    );
};


// Helper function to convert HSL to RGB
// h, s, l are in the set [0, 1]
function hslToRgb(h: number, s: number, l: number): [number, number, number] {
    let r, g, b;

    if (s === 0) {
        r = g = b = l; // achromatic
    } else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }

    return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

// Helper function to convert an RGB component to a 2-digit hex string
function componentToHex(c: number): string {
    const hex = c.toString(16);
    return hex.length == 1 ? "0" + hex : hex;
}

// Helper function to convert RGB to Hex string
function rgbToHex(r: number, g: number, b: number): string {
    return "#" + componentToHex(r) + componentToHex(g) + componentToHex(b).toUpperCase();
}


const TextLayer: React.FC<TextLayerProps> = (props) => {
    const { layer, audioData, globalSettings, isBurning } = props;
    if (layer.settings.type !== LayerType.TEXT) return null;
    const { settings, audioReactivity } = layer;
    const { preset, fontSize, color, speed } = settings;
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frameCount = useRef(0);
    const burnInitialized = useRef(false);
    
    // Matrix preset refs
    const matrixState = useRef<MatrixState | null>(null);

    // HUD preset refs
    const plurRef = useRef('');
    const wwjdRef = useRef('');

    const symbolsRef = useRef<Symbol[]>([]);
    
    const generateMatrixString = (length: number) => {
        let result = '';
        for (let i = 0; i < length; i++) {
            result += KATAKANA_CHARS[Math.floor(Math.random() * KATAKANA_CHARS.length)];
        }
        return result;
    };


    useEffect(() => {
        if (preset === TextPreset.DEV_PANEL && !isBurning) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        let animationFrameId: number;

        const resizeCanvas = () => {
            const parent = canvas.parentElement;
            if (parent) {
                const dpr = window.devicePixelRatio || 1;
                canvas.width = parent.offsetWidth * dpr;
                canvas.height = parent.offsetHeight * dpr;
                ctx.scale(dpr, dpr);

                const width = canvas.width / dpr;
                const height = canvas.height / dpr;
                
                if (preset === TextPreset.MATRIX) {
                    const lineLength = Math.ceil(width / (fontSize * 0.6)) + 10;
                    matrixState.current = {
                        line1: { y: height * 0.45, text: generateMatrixString(lineLength), xOffset: 0 },
                        line2: { y: height * 0.45 + fontSize * 1.2, text: generateMatrixString(lineLength), xOffset: 0 }
                    }
                }
                symbolsRef.current = [];
                burnInitialized.current = false;
            }
        };
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        const render = () => {
            frameCount.current++;
            const width = canvas.width / (window.devicePixelRatio || 1);
            const height = canvas.height / (window.devicePixelRatio || 1);
            ctx.clearRect(0, 0, width, height);
            ctx.font = `${fontSize}px 'Roboto Mono', monospace`;

            if (isBurning) {
                 if (!burnInitialized.current) {
                    // Populate with all visible text characters
                    ctx.save();
                    // Draw the current text state to a temporary canvas to get pixel data
                    const tempCanvas = document.createElement('canvas');
                    tempCanvas.width = canvas.width;
                    tempCanvas.height = canvas.height;
                    const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });
                    if(tempCtx) {
                        tempCtx.font = ctx.font;
                        tempCtx.fillStyle = '#FFFFFF';
                        tempCtx.textBaseline = 'top';
                        // Draw current frame content to temp canvas
                        if(preset === TextPreset.DEV_PANEL) {
                            // This is an HTML element, we can't read it. So we just make a grid.
                            for (let y = 0; y < height; y += fontSize * 1.5) {
                                tempCtx.fillText("BURNING_DATA_STREAM_".repeat(5), 0, y);
                            }
                        } else {
                            // Render one frame of the canvas preset to the temp context
                            // This is a simplified proxy. We'll capture what we can.
                            ctx.fillStyle = color;
                            switch(preset) {
                                case TextPreset.MATRIX: if(matrixState.current) tempCtx.fillText(matrixState.current.line1.text, 0, matrixState.current.line1.y); break;
                                case TextPreset.HUD: tempCtx.fillText(`0x${(Math.random()).toString(16).substring(2,8)}`, width/2, height/2); break;
                                case TextPreset.ANALOG: for(let i=0; i < 20; i++) tempCtx.fillText(`LOG_ENTRY_${i}`, 10, i * fontSize * 1.5); break;
                                case TextPreset.SYMBOLS: symbolsRef.current.forEach(s => tempCtx.fillText(s.char, s.x, s.y)); break;
                            }
                        }

                        const imageData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
                        const dpr = window.devicePixelRatio || 1;
                        for(let y = 0; y < imageData.height; y += 4 * dpr) {
                            for(let x = 0; x < imageData.width; x += 4 * dpr) {
                                if (imageData.data[(y * imageData.width + x) * 4 + 3] > 0) {
                                     symbolsRef.current.push({
                                        x: x/dpr, y: y/dpr, originY: y/dpr,
                                        vx: (Math.random() - 0.5) * 2, vy: (Math.random() * -2) - 1,
                                        char: KATAKANA_CHARS[Math.floor(Math.random() * KATAKANA_CHARS.length)],
                                        life: 100 + Math.random() * 100, initialLife: 200, size: fontSize
                                    });
                                }
                            }
                        }
                    }
                    ctx.restore();
                    burnInitialized.current = true;
                }

                ctx.shadowColor = 'rgba(255,100,0,0.7)';
                ctx.shadowBlur = 10;
                symbolsRef.current.forEach((s, index) => {
                    s.x += s.vx;
                    s.y += s.vy;
                    s.vy += 0.05; // gravity
                    s.life -= 1.5;

                    if (s.life <= 0) {
                        symbolsRef.current.splice(index, 1);
                    } else {
                        const alpha = s.life / s.initialLife;
                        const r = 255;
                        const g = Math.floor(100 + (1 - s.y / height) * 155);
                        const b = 0;
                        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
                        ctx.font = `${s.size}px 'Roboto Mono', monospace`;
                        ctx.fillText(s.char, s.x, s.y);
                    }
                });
                ctx.shadowBlur = 0;

            } else {
                 if (burnInitialized.current) {
                    symbolsRef.current = [];
                    burnInitialized.current = false;
                 }
                 switch(preset) {
                    case TextPreset.MATRIX:
                        if (!matrixState.current) break;

                        ctx.font = `bold ${fontSize}px 'Roboto Mono', monospace`;
                        ctx.fillStyle = color;
                        ctx.textBaseline = 'middle';

                        // Glitch position on beat
                        if (audioData.beat && Math.random() < audioReactivity) {
                            matrixState.current.line1.y = Math.random() * height;
                            matrixState.current.line2.y = matrixState.current.line1.y + fontSize * 1.2;
                        }

                        // Update and draw line 1
                        matrixState.current.line1.xOffset -= (speed ?? 1);
                        if (matrixState.current.line1.xOffset < -fontSize * 0.6) {
                            matrixState.current.line1.xOffset = 0;
                            matrixState.current.line1.text = matrixState.current.line1.text.substring(1) + generateMatrixString(1);
                        }
                        ctx.fillText(matrixState.current.line1.text, matrixState.current.line1.xOffset, matrixState.current.line1.y);

                        // Update and draw line 2
                        matrixState.current.line2.xOffset -= (speed ?? 1);
                        if (matrixState.current.line2.xOffset < -fontSize * 0.6) {
                            matrixState.current.line2.xOffset = 0;
                            matrixState.current.line2.text = matrixState.current.line2.text.substring(1) + generateMatrixString(1);
                        }
                        ctx.fillText(matrixState.current.line2.text, matrixState.current.line2.xOffset, matrixState.current.line2.y);
                        break;


                    case TextPreset.HUD:
                        const zoom = settings.zoom ?? 1;
                        ctx.save();
                        ctx.translate(width / 2, height / 2);
    
                        const scalePulse = audioData.beat ? 1 + (0.05 * audioReactivity) : 1;
                        ctx.scale(zoom * scalePulse, zoom * scalePulse);
                        
                        ctx.translate(-width / 2, -height / 2);
    
                        ctx.strokeStyle = color;
                        ctx.fillStyle = color;
                        ctx.globalAlpha = 0.8;
                        const p = 20; // padding
                        const lineLength = 30;
                        const beatPulse = audioData.beat ? 5 * audioReactivity : 0;
                        
                        // Corners
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        // tl
                        ctx.moveTo(p + beatPulse, p + lineLength); ctx.lineTo(p + beatPulse, p + beatPulse); ctx.lineTo(p + lineLength, p + beatPulse);
                        // tr
                        ctx.moveTo(width - p - beatPulse, p + lineLength); ctx.lineTo(width - p - beatPulse, p + beatPulse); ctx.lineTo(width - lineLength, p + beatPulse);
                        // bl
                        ctx.moveTo(p + beatPulse, height - p - lineLength); ctx.lineTo(p + beatPulse, height - p - beatPulse); ctx.lineTo(p + lineLength, height - p - beatPulse);
                        // br
                        ctx.moveTo(width - p - beatPulse, height - p - lineLength); ctx.lineTo(width - p - beatPulse, height - p - beatPulse); ctx.lineTo(width - lineLength, height - p - beatPulse);
                        ctx.stroke();
    
                        // New HUD Data
                        ctx.font = `bold ${fontSize}px 'Roboto Mono', monospace`;
                        ctx.textBaseline = 'top';

                        // --- Top-Left (Stacked) ---
                        ctx.textAlign = 'left';
                        // 1. NRG
                        const nrgValue = (1 + audioData.overall * 4).toFixed(3);
                        ctx.fillText(`NRG: ${nrgValue} GHz`, p + 10, p + 5);
                        
                        // 2. CLR
                        const hue = audioData.high; // Hue is 0-1 in HSL
                        const [r, g, b] = hslToRgb(hue, 1, 0.5);
                        const hexColor = rgbToHex(r, g, b);
                        const clrYPos = p + fontSize + 10;
                        const clrText = `CLR: ${hexColor}`;
                        ctx.fillStyle = color; // Reset text color
                        ctx.fillText(clrText, p + 10, clrYPos);
                        ctx.fillStyle = hexColor;
                        const textWidth = ctx.measureText(clrText).width;
                        ctx.fillRect(p + 10 + textWidth + 5, clrYPos, fontSize, fontSize);
                        
                        // --- Top-Right ---
                        ctx.fillStyle = color; // Reset text color
                        ctx.textAlign = 'right';
                        if (frameCount.current % 5 === 0) { // update every 5 frames
                            plurRef.current = `yes.${Math.floor(Math.random() * 900) + 100}`;
                        }
                        ctx.fillText(`PLUR: ${plurRef.current}`, width - p - 10, p + 5);

                        // --- Bottom-Left ---
                        ctx.textAlign = 'left';
                        ctx.textBaseline = 'bottom';
                        ctx.fillText(`AUDFX: ${layer.audioReactivity.toFixed(2)}`, p + 10, height - p - 5);
    
                        // --- Bottom-Right ---
                        ctx.textAlign = 'right';
                        if (frameCount.current % 3 === 0) { // update every 3 frames
                            const symbols = "✝️✡️☪️🕉️☯️☦️🔯🕎☮️";
                            let symbolStream = '';
                            for (let i = 0; i < 3; i++) {
                                symbolStream += symbols[Math.floor(Math.random() * symbols.length)];
                            }
                            wwjdRef.current = `get googy ${symbolStream}`;
                        }
                        ctx.fillText(wwjdRef.current, width - p - 10, height - p - 5);
                        
                        // --- Center (Empty) ---
                        // No text here per user request.
                        
                        ctx.restore();
                        break;
                    
                    case TextPreset.ANALOG:
                        ctx.textBaseline = 'alphabetic';
                        const lines = [
                            `[${Date.now()}] SIG_OVERALL: ${audioData.overall.toFixed(4)}`,
                            `[${Date.now() - 10}] SIG_LOW: ${audioData.low.toFixed(4)}`,
                            `[${Date.now() - 20}] SIG_HIGH: ${audioData.high.toFixed(4)}`,
                            `[${Date.now() - 35}] BEAT_DETECT: ${audioData.beat}`,
                            `[${Date.now() - 55}] SYSTEM_OK`,
                        ];
                        const scrollOffset = (frameCount.current * (speed ?? 1)) % (fontSize * 1.5);
                        ctx.shadowColor = color;
                        ctx.shadowBlur = 8;
                        ctx.fillStyle = color;
                        for(let i=0; i < height / (fontSize * 1.5) + 2; i++) {
                             ctx.fillText(lines[i % lines.length], 10, i * fontSize * 1.5 - scrollOffset);
                        }
                         // Scanlines
                        ctx.shadowBlur = 0;
                        ctx.fillStyle = 'rgba(0,0,0,0.2)';
                        for (let y = 0; y < height; y += 4) {
                            ctx.fillRect(0, y, width, 1);
                        }
                        break;

                    case TextPreset.SYMBOLS:
                        ctx.textBaseline = 'alphabetic';
                        ctx.fillStyle = `rgba(0, 0, 0, ${0.1 / (speed ?? 1)})`;
                        ctx.fillRect(0, 0, width, height);

                        if (audioData.beat && symbolsRef.current.length < 150 && Math.random() < audioReactivity) {
                            for(let i=0; i < 5 * audioReactivity; i++) {
                                    symbolsRef.current.push({
                                    x: Math.random() * width,
                                    y: Math.random() * height,
                                    vx: (Math.random() - 0.5) * 2 * (speed ?? 1),
                                    vy: (Math.random() - 0.5) * 2 * (speed ?? 1),
                                    char: SYMBOLS_CHARS[Math.floor(Math.random() * SYMBOLS_CHARS.length)],
                                    life: 100 + Math.random() * 100,
                                    initialLife: 200,
                                    size: fontSize * (1 + Math.random())
                                });
                            }
                        }
                        
                        if (audioData.beat && symbolsRef.current.length > 2 && Math.random() < 0.5 * audioReactivity) {
                            ctx.strokeStyle = `rgba(255,255,255, 0.2)`;
                            ctx.lineWidth = 0.5;
                            ctx.beginPath();
                            const p1 = symbolsRef.current[Math.floor(Math.random() * symbolsRef.current.length)];
                            const p2 = symbolsRef.current[Math.floor(Math.random() * symbolsRef.current.length)];
                            ctx.moveTo(p1.x, p1.y);
                            ctx.lineTo(p2.x, p2.y);
                            ctx.stroke();
                        }

                        symbolsRef.current.forEach((s, index) => {
                            s.x += s.vx;
                            s.y += s.vy;
                            s.life--;

                            if (s.life <= 0 || s.x < 0 || s.x > width || s.y < 0 || s.y > height) {
                                symbolsRef.current.splice(index, 1);
                            } else {
                                const alpha = s.life / s.initialLife;
                                ctx.fillStyle = color;
                                ctx.globalAlpha = alpha;
                                ctx.font = `${s.size}px 'Roboto Mono', monospace`;
                                ctx.fillText(s.char, s.x, s.y);
                                ctx.globalAlpha = 1;
                            }
                        });
                        break;
                }
            }
            animationFrameId = requestAnimationFrame(render);
        };
        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', resizeCanvas);
        };
    }, [settings, audioData, globalSettings, isBurning, layer, props.layers]);

    if (preset === TextPreset.DEV_PANEL && !isBurning) {
        return <div style={{ fontSize: `${fontSize}px`, color: color }}><DevPanel audioData={props.audioData} globalSettings={props.globalSettings} layers={props.layers} /></div>;
    }

    return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

export default TextLayer;
