
import React from 'react';
import { Layer, AudioAnalysisData, LayerSettings, GlobalSettings, Vibe, LayerType } from '../types';
import LayerControls from './LayerControls';
import GlobalControls from './GlobalControls';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Icon } from './Icon';

interface ControlPanelProps {
  layers: Layer[];
  selectedLayer: Layer | null;
  globalSettings: GlobalSettings;
  bpmControl: {
    bpm: number;
    tap: () => void;
  };
  onSelectLayer: (id: string) => void;
  onUpdateLayer: (id: string, newSettings: Partial<Layer>) => void;
  onUpdateLayerSettings: <T extends LayerSettings>(id: string, newSettings: Partial<T>) => void;
  onUpdateGlobalSettings: (newSettings: Partial<GlobalSettings>) => void;
  onVibeChange: (vibe: Vibe) => void;
  onVibeShift: () => void;
  audioData: AudioAnalysisData;
  onToggleAntLayer: () => void;
  onToggleDvdLayer: () => void;
  onDvdCornerHit: () => void;
  onTareAudio: () => void;
  isCalibrating: boolean;
  onBurnItAll: () => void;
  onResetAll: () => void;
  onResetAudioReactivity: () => void;
}

const SortableLayerItem: React.FC<{
    layer: Layer;
    isSelected: boolean;
    onSelect: () => void;
    onToggleVisibility: () => void;
    onUpdateLayer: (id: string, newSettings: Partial<Layer>) => void;
}> = ({ layer, isSelected, onSelect, onToggleVisibility, onUpdateLayer }) => {
    const isSortable = layer.type !== LayerType.BACKGROUND;
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: layer.id, disabled: !isSortable });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };
    return (
        <div
            ref={setNodeRef}
            style={style}
            onClick={onSelect}
            className={`py-1 px-2 mb-1 border cursor-pointer ${
                isSelected ? 'bg-black text-white border-black active-html-slot' : 'bg-white hover:bg-gray-100 text-black degraded-element'
            }`}
        >
            <div className="flex items-center">
                {isSortable ? (
                    <button {...attributes} {...listeners} onClick={e => e.stopPropagation()} className="cursor-grab p-1 text-current/50 hover:text-current" title="Drag to reorder layer">
                        <Icon name="drag" className="w-4 h-4" />
                    </button>
                ) : (
                     <div className="p-1 text-black/20"><Icon name="drag" className="w-4 h-4" /></div>
                )}
                <span className="flex-grow font-bold uppercase text-xs tracking-wider ml-2 truncate">{layer.name}</span>
                 <button onClick={(e) => { e.stopPropagation(); onToggleVisibility(); }} className="p-1 ml-auto text-current/80 hover:text-current" title={layer.visible ? 'Hide Layer' : 'Show Layer'}>
                    <Icon name={layer.visible ? "check-circle" : "circle-outline"} className="w-5 h-5" />
                </button>
            </div>
            {(isSortable || layer.type === LayerType.BACKGROUND) && (
                <div className="flex items-center mt-1">
                     <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={layer.opacity}
                        onChange={(e) => onUpdateLayer(layer.id, { opacity: parseFloat(e.target.value) })}
                        onClick={(e) => e.stopPropagation()}
                        title={`Opacity: ${Math.round(layer.opacity * 100)}%`}
                        className="w-full"
                    />
                </div>
            )}
        </div>
    );
};

const ControlPanel: React.FC<ControlPanelProps> = (props) => {
  const {
    layers,
    selectedLayer,
    onSelectLayer,
    onUpdateLayer,
    onUpdateLayerSettings,
    globalSettings,
    onUpdateGlobalSettings,
    onVibeChange,
    onVibeShift,
    bpmControl,
    audioData,
    onToggleAntLayer,
    onToggleDvdLayer,
    onDvdCornerHit,
    onTareAudio,
    isCalibrating,
    onBurnItAll,
    onResetAll,
    onResetAudioReactivity,
  } = props;
  
  const displayLayers = [...layers].reverse(); // Show background layer at the bottom of the list

  return (
    <div className="w-[380px] h-screen bg-white flex flex-col p-4 border-l border-black overflow-y-auto">
      
      <div className="flex flex-col gap-2 mb-4">
        <button
          onClick={onResetAll}
          className="w-full flex items-center justify-center gap-2 border border-black/50 text-black/50 hover:bg-black hover:text-white font-bold p-2 transition-colors uppercase text-xs tracking-wider duration-200 degraded-element"
          title="Reset all settings and layers to their initial state."
        >
          <Icon name="reset" className="w-4 h-4" />
          <span>Reset All</span>
        </button>
      </div>
      
      <div className="flex-grow">
        <GlobalControls 
            settings={globalSettings}
            onUpdateSettings={onUpdateGlobalSettings}
            onVibeChange={onVibeChange}
            onVibeShift={onVibeShift}
            bpmControl={bpmControl}
            onTareAudio={onTareAudio}
            isCalibrating={isCalibrating}
            onResetAudioReactivity={onResetAudioReactivity}
        />

        <div className="mb-6">
            <div className="flex justify-between items-center mb-3 border-b border-black/20 pb-2">
              <h2 className="text-sm font-bold text-black uppercase tracking-widest degraded-heading">Layers</h2>
              <div className="flex items-center gap-2">
                  <button 
                      onClick={onBurnItAll} 
                      className="p-1 text-black/40 hover:text-red-500 focus:outline-none transition-colors duration-300" 
                      title="Burn it all"
                  >
                      <Icon name="fire" className="w-5 h-5" />
                  </button>
                  <button 
                      onClick={onToggleAntLayer} 
                      className="p-1 text-black/40 hover:text-black/80 focus:outline-none transition-colors duration-300" 
                      title="Toggle Langton's Ant Layer"
                  >
                      <Icon name="ant" className="w-5 h-5" />
                  </button>
                  <button 
                      onClick={onToggleDvdLayer} 
                      className="p-1 text-black/40 hover:text-black/80 focus:outline-none transition-colors duration-300" 
                      title="Toggle DVD Screensaver Layer"
                  >
                      <Icon name="dvd" className="w-5 h-5" />
                  </button>
              </div>
            </div>
            {displayLayers.map(layer => (
                <SortableLayerItem
                    key={layer.id}
                    layer={layer}
                    isSelected={selectedLayer?.id === layer.id}
                    onSelect={() => onSelectLayer(layer.id)}
                    onToggleVisibility={() => onUpdateLayer(layer.id, { visible: !layer.visible })}
                    onUpdateLayer={onUpdateLayer}
                />
            ))}
        </div>

        {selectedLayer && (
            <div key={selectedLayer.id} className="flex-grow">
            <h2 className="text-sm font-bold text-black uppercase tracking-widest mb-3 border-b border-black/20 pb-2 degraded-heading">{selectedLayer.name} Controls</h2>
            <LayerControls
                layer={selectedLayer}
                onUpdateLayer={onUpdateLayer}
                onUpdateLayerSettings={onUpdateLayerSettings}
                audioData={audioData}
                globalSettings={globalSettings}
                onDvdCornerHit={onDvdCornerHit}
            />
            </div>
        )}
      </div>
    </div>
  );
};

export default ControlPanel;
