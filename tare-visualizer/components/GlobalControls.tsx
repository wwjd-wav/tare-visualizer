
import React from 'react';
import { GlobalSettings, Vibe } from '../types';
import Slider from './Slider';
import { Icon } from './Icon';
import { VIBES } from '../services/vibeService';

interface GlobalControlsProps {
    settings: GlobalSettings;
    onUpdateSettings: (newSettings: Partial<GlobalSettings>) => void;
    onVibeChange: (vibe: Vibe) => void;
    onVibeShift: () => void;
    bpmControl: {
        bpm: number;
        tap: () => void;
    };
    onTareAudio: () => void;
    isCalibrating: boolean;
    onResetAudioReactivity: () => void;
}

const AudioReactivityControls: React.FC<Omit<GlobalControlsProps, 'onVibeChange' | 'onVibeShift'>> = ({ settings, onUpdateSettings, bpmControl, onTareAudio, isCalibrating, onResetAudioReactivity }) => {
    const { bpmMode, gain, lowMidThreshold, midHighThreshold, audioReactivityEnabled } = settings;
    const { bpm, tap } = bpmControl;
    
    const handleBpmModeToggle = () => {
        if (bpmMode === 'locked') {
            onUpdateSettings({ bpmMode: 'auto' });
        } else {
            onUpdateSettings({ bpmMode: 'locked', bpm: Math.round(bpm) });
        }
    };

    return (
        <div className="p-3 bg-white space-y-4 degraded-element">
            <div className="flex justify-between items-center">
                 <div className="flex items-center gap-2">
                    <h3 className="uppercase text-sm font-bold text-black/60 tracking-wider degraded-heading">Audio Reactivity</h3>
                    <button onClick={onTareAudio} disabled={isCalibrating} title="Automatically calibrate gain and frequency splits based on current audio input." className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 degraded-element bg-white text-black hover:bg-black hover:text-white disabled:opacity-50 disabled:cursor-wait">
                        {isCalibrating ? '...' : 'Tare'}
                    </button>
                    <button onClick={onResetAudioReactivity} title="Reset all layer audio reactivity levels to default." className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 degraded-element bg-white text-black hover:bg-black hover:text-white">
                        Reset
                    </button>
                 </div>
                <button
                    onClick={() => onUpdateSettings({ audioReactivityEnabled: !audioReactivityEnabled })}
                    className={`px-3 py-1 w-20 text-xs font-bold uppercase tracking-wider ${audioReactivityEnabled ? 'bg-black text-white' : 'bg-white text-black'} degraded-element`}
                    title={audioReactivityEnabled ? 'Disable Audio Reactivity' : 'Enable Audio Reactivity'}
                >
                    {audioReactivityEnabled ? 'On' : 'Off'}
                </button>
            </div>
            
            <div className={`transition-opacity duration-300 ${audioReactivityEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                 <div className="space-y-4">
                    {/* Frequency Splitter */}
                    <div>
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider block mb-2">Frequency Splits</label>
                        <div className="relative w-full h-1 bg-black/10 rounded-full my-2">
                            <div className="range-stacked">
                                <input
                                    type="range"
                                    min={0.05} max={0.95} step={0.01}
                                    value={lowMidThreshold}
                                    onChange={(e) => onUpdateSettings({ lowMidThreshold: Math.min(parseFloat(e.target.value), midHighThreshold - 0.01) })}
                                    title={`Low/Mid split: ${Math.round(lowMidThreshold*100)}%`}
                                />
                                <input
                                    type="range"
                                    min={0.05} max={0.95} step={0.01}
                                    value={midHighThreshold}
                                    onChange={(e) => onUpdateSettings({ midHighThreshold: Math.max(parseFloat(e.target.value), lowMidThreshold + 0.01) })} 
                                    title={`Mid/High split: ${Math.round(midHighThreshold*100)}%`}
                                />
                            </div>
                        </div>
                    </div>

                    <Slider
                        label="Gain"
                        tooltip="Master gain for audio input." 
                        min={0} max={3} step={0.05} 
                        value={gain} 
                        onChange={(v) => onUpdateSettings({ gain: v })}
                    />

                    {/* BPM Control */}
                    <div className="flex items-center justify-between">
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider">BPM</label>
                        <div className="flex items-center gap-2">
                             <button
                                onClick={tap}
                                className="bg-white hover:bg-black text-black hover:text-white font-bold py-1 px-3 uppercase text-xs tracking-widest degraded-element"
                            >
                                Tap
                            </button>
                            <button onClick={handleBpmModeToggle} title={bpmMode === 'locked' ? "Switch to Auto BPM" : "Lock BPM"} className={`px-3 py-1 w-[5rem] text-xs font-bold uppercase tracking-wider ${bpmMode === 'locked' ? 'bg-black text-white' : 'bg-white text-black'} degraded-element`}>
                                {bpmMode === 'locked' ? 'Locked' : "Auto"}
                            </button>
                        </div>
                    </div>
                 </div>
            </div>
        </div>
    );
};


const DriftControls: React.FC<{
    settings: GlobalSettings,
    onUpdateSettings: (newSettings: Partial<GlobalSettings>) => void;
}> = ({ settings, onUpdateSettings }) => {
     return (
        <div className="p-3 bg-white space-y-3 degraded-element">
             <div className="flex justify-between items-center">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider">Drift Engine</label>
            </div>
            <Slider 
                label="Drift Amount" 
                tooltip="Controls the speed of gradual, automatic parameter changes and transition durations. At 0, transitions are instant."
                min={0} max={5} step={0.1} 
                value={settings.driftSpeed} 
                onChange={(v) => onUpdateSettings({ driftSpeed: v })}
            />
        </div>
     )
}

const VibeControls: React.FC<{
    currentVibe: Vibe,
    onVibeChange: (vibe: Vibe) => void;
    onVibeShift: () => void;
}> = ({ currentVibe, onVibeChange, onVibeShift }) => {
    return (
        <div className="p-3 bg-white space-y-3 degraded-element">
             <div className="flex justify-between items-center mb-2">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider">Vibe</label>
                <button 
                    onClick={onVibeShift}
                    className="p-1 text-black/40 hover:text-black/80 focus:outline-none transition-colors duration-300 degraded-element" 
                    title="Vibe Shift: Randomize the Vibe"
                >
                    <Icon name="random" className="w-4 h-4" />
                </button>
             </div>
             <div className="grid grid-cols-3 gap-2">
                 {VIBES.map(vibe => (
                     <button
                        key={vibe}
                        onClick={() => onVibeChange(vibe)}
                        className={`py-2 px-1 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors degraded-element ${
                            currentVibe === vibe 
                                ? 'bg-black text-white' 
                                : 'bg-white hover:bg-black/5 text-black'
                        }`}
                     >
                        {vibe}
                     </button>
                 ))}
             </div>
        </div>
    )
}


const GlobalControls: React.FC<GlobalControlsProps> = (props) => {
  return (
    <div className="mb-6 space-y-2">
      <VibeControls currentVibe={props.settings.vibe} onVibeChange={props.onVibeChange} onVibeShift={props.onVibeShift} />
      <DriftControls settings={props.settings} onUpdateSettings={props.onUpdateSettings} />
      <AudioReactivityControls {...props} />
    </div>
  );
};

export default GlobalControls;