
import React, { useState, useEffect, useRef } from 'react';
import { AudioAnalysisData, GlobalSettings, Layer, LayerType, LangtonsAntLayerSettings } from '../types';

interface VibeDataOverlayProps {
    audioData: AudioAnalysisData;
    globalSettings: GlobalSettings;
    layers: Layer[];
}

const VibeDataOverlay: React.FC<VibeDataOverlayProps> = ({ audioData, globalSettings, layers }) => {
    const [dataPoints, setDataPoints] = useState<string[]>([]);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const updateData = () => {
            const antLayer = layers.find(l => l.type === LayerType.ANT && l.visible);
            const antCount = antLayer ? (antLayer.settings as LangtonsAntLayerSettings).antCount : 0;
            const visibleLayers = layers.filter(l => l.visible).length;

            const points = [
                `SIG_INT: ${audioData.overall.toFixed(4)}`,
                `BPM_EST: ${audioData.detectedBpm.toFixed(2)}`,
                `L_FREQ: ${audioData.low.toFixed(4)}`,
                `M_FREQ: ${audioData.mid.toFixed(4)}`,
                `H_FREQ: ${audioData.high.toFixed(4)}`,
                `ANT_POP: ${antCount}`,
                `LAYER_VIS: ${visibleLayers}`,
                `DRIFT_VEL: ${globalSettings.driftSpeed.toFixed(2)}`
            ];
            
            const shuffled = points.sort(() => 0.5 - Math.random());
            setDataPoints(shuffled.slice(0, 4));
        };
        
        const intervalId = setInterval(updateData, 2000);
        updateData();
        
        return () => clearInterval(intervalId);
    }, [audioData, globalSettings, layers]);
    
    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let frameId: number;
        const drift = (time: number) => {
            const x = Math.sin(time / 5000) * 10;
            const y = Math.cos(time / 7000) * 10;
            container.style.transform = `translate(${x}px, ${y}px)`;
            frameId = requestAnimationFrame(drift);
        };
        frameId = requestAnimationFrame(drift);

        return () => cancelAnimationFrame(frameId);
    }, []);

    return (
        <div 
            ref={containerRef}
            className="fixed bottom-4 left-4 z-50 text-white/20 font-mono text-xs space-y-1 pointer-events-none"
            style={{
                maskImage: 'linear-gradient(to top, black 50%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to top, black 50%, transparent 100%)'
            }}
        >
            {dataPoints.map((point, index) => (
                <p key={index}>{point}</p>
            ))}
        </div>
    );
};

export default VibeDataOverlay;
