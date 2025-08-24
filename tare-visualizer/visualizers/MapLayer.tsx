
import React, { useMemo, useRef, useEffect } from 'react';
import { Layer, LayerType, HtmlLayerSettings, GlobalSettings } from '../types';

interface MapLayerProps {
  layer: Layer;
  globalSettings: GlobalSettings;
  isBurning: boolean;
}

const MapLayer: React.FC<MapLayerProps> = ({ layer, globalSettings, isBurning }) => {
  if (layer.settings.type !== LayerType.HTML) return null;
  const settings = layer.settings as HtmlLayerSettings;

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const renderedStateRef = useRef({ panX: 0, panY: 0, zoom: 1 });

  const url = useMemo(() => {
    // URL only changes when user changes settings in control panel
    const span = 180 / Math.pow(2, settings.zoom);
    const halfSpan = span / 2;

    const lat = Math.max(-85, Math.min(85, settings.lat));
    const lon = Math.max(-180, Math.min(180, settings.lon));

    const bbox = [
      lon - halfSpan,
      lat - halfSpan,
      lon + halfSpan,
      lat + halfSpan,
    ].join(',');
    
    return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`;
  }, [settings.lat, settings.lon, settings.zoom]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let animationFrameId: number;

    const render = (time: number) => {
        const ease = 0.05;

        // --- Calculate Target Values ---
        
        // Target Pan (Drift Engine)
        let targetPanX = 0;
        let targetPanY = 0;
        if (globalSettings.driftSpeed > 0) {
            const driftAmount = globalSettings.driftSpeed * 0.5; // smaller drift for map
            targetPanX = Math.sin(time * 0.00005 * globalSettings.driftSpeed) * driftAmount;
            targetPanY = Math.cos(time * 0.00005 * globalSettings.driftSpeed) * driftAmount;
        }

        // Target Zoom is now fixed at 1
        const targetZoom = 1;
        
        // --- Interpolate ---
        const currentState = renderedStateRef.current;
        currentState.panX += (targetPanX - currentState.panX) * ease;
        currentState.panY += (targetPanY - currentState.panY) * ease;
        currentState.zoom += (targetZoom - currentState.zoom) * ease;
        
        // --- Apply Styles ---
        const baseFilter = 'invert(1) hue-rotate(180deg)';
        const burnFilter = 'saturate(3) contrast(2) hue-rotate(-20deg) blur(5px)';
      
        iframe.style.filter = isBurning ? burnFilter : baseFilter;
        iframe.style.pointerEvents = isBurning ? 'none' : 'auto';
        // We scale the iframe up slightly to give pan room, and then apply transforms
        iframe.style.transform = `scale(1.1) translate(${currentState.panX}%, ${currentState.panY}%) scale(${currentState.zoom})`;
        
        animationFrameId = requestAnimationFrame(render);
    }
    animationFrameId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animationFrameId);
  }, [globalSettings, isBurning]);

  const iframeContainerStyle: React.CSSProperties = {
    pointerEvents: 'auto',
    overflow: 'hidden', // Hide what's outside the pan/zoom area
  };

  const iframeStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    border: 'none',
    transition: 'filter 0.3s ease-in-out',
  };

  return (
    <div className="w-full h-full bg-black" style={iframeContainerStyle}>
      <iframe
        ref={iframeRef}
        key={url} // Reload iframe only when base settings change
        src={url}
        title={layer.name}
        style={iframeStyle}
        sandbox="allow-scripts"
      />
    </div>
  );
};

export default MapLayer;
