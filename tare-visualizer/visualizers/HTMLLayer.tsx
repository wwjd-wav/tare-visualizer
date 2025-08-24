
import React, { useMemo, useRef, useEffect } from 'react';
import { Layer, LayerType, HtmlLayerSettings, GlobalSettings } from '../types';

interface HTMLLayerProps {
  layer: Layer;
  globalSettings: GlobalSettings;
  isBurning: boolean;
}

const HTMLLayer: React.FC<HTMLLayerProps> = ({ layer, globalSettings, isBurning }) => {
  if (layer.settings.type !== LayerType.HTML) return null;
  const settings = layer.settings as HtmlLayerSettings;
  const { url, isMapMode } = settings;

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const renderedStateRef = useRef({ panX: 0, panY: 0, zoom: 1 });

  const finalUrl = useMemo(() => {
    if (isMapMode) {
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
    }
    return url;
  }, [isMapMode, settings.lat, settings.lon, settings.zoom, url]);
  
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let animationFrameId: number;

    const render = (time: number) => {
        // Only apply drift/pan in map mode
        if (isMapMode) {
            const ease = 0.05;

            // Target Pan (Drift Engine)
            let targetPanX = 0;
            let targetPanY = 0;
            if (globalSettings.driftSpeed > 0) {
                const driftAmount = globalSettings.driftSpeed * 0.5; // smaller drift for map
                targetPanX = Math.sin(time * 0.00005 * globalSettings.driftSpeed) * driftAmount;
                targetPanY = Math.cos(time * 0.00005 * globalSettings.driftSpeed) * driftAmount;
            }
            
            const currentState = renderedStateRef.current;
            currentState.panX += (targetPanX - currentState.panX) * ease;
            currentState.panY += (targetPanY - currentState.panY) * ease;
            
            iframe.style.transform = `scale(1.1) translate(${currentState.panX}%, ${currentState.panY}%)`;
        } else {
            iframe.style.transform = 'none';
        }

        // --- Apply Styles ---
        const mapFilter = 'invert(1) hue-rotate(180deg)';
        const burnFilter = 'saturate(3) contrast(2) hue-rotate(-20deg) blur(5px)';
      
        iframe.style.filter = isBurning ? burnFilter : (isMapMode ? mapFilter : 'none');
        iframe.style.pointerEvents = isBurning ? 'none' : 'auto';
        
        animationFrameId = requestAnimationFrame(render);
    }
    animationFrameId = requestAnimationFrame(render);

    return () => cancelAnimationFrame(animationFrameId);
  }, [globalSettings, isBurning, isMapMode]);


  if (!finalUrl) return null;
  
  const iframeContainerStyle: React.CSSProperties = {
    pointerEvents: 'auto',
    overflow: 'hidden',
    width: '100%',
    height: '100%',
    backgroundColor: isMapMode ? '#000' : '#fff'
  };

  const iframeStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    border: 'none',
    transition: 'filter 0.3s ease-in-out',
  };

  return (
    <div style={iframeContainerStyle}>
      <iframe
        ref={iframeRef}
        key={finalUrl} // Reload iframe when URL changes
        src={finalUrl}
        title={layer.name}
        style={iframeStyle}
        sandbox="allow-scripts allow-forms allow-same-origin" // allow-same-origin for mapnik
      />
    </div>
  );
};

export default HTMLLayer;
