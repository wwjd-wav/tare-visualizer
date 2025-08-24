
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Layer, LayerSettings, LayerType, BlendMode, ImageLayerSettings, ParticleLayerSettings, AudioAnalysisData, ImageSlot, UserVideoLayerSettings, ScriptLayerSettings, ScriptSlot, LangtonsAntLayerSettings, ScriptParam, SingleImageEffectProps, BackgroundLayerSettings, GlobalSettings, TextLayerSettings, TextPreset, ParticleBehavior, HtmlLayerSettings, CustomTextLayerSettings, IconName, FontFamily, DvdLayerSettings } from '../types';
import { LIMITED_BLEND_MODES, WEBPAGE_PRESETS, ANT_RULES, TEXT_PRESETS, PARTICLE_BEHAVIORS, CUSTOM_TEXT_FONTS } from '../constants';
import Slider from './Slider';
import { fetchImages, PixabayImage } from '../services/pixabayService';
import { listFiles, IMAGE_REPOS, VIDEO_REPOS } from '../services/githubService';
import { generateScript, generateRandomPrompt, troubleshootScript } from '../services/geminiService';
import { Icon } from './Icon';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { produce } from 'https://esm.sh/immer@10.0.3';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';


interface LayerControlsProps {
  layer: Layer;
  onUpdateLayer: (id: string, newSettings: Partial<Layer>) => void;
  onUpdateLayerSettings: <T extends LayerSettings>(id:string, newSettings: Partial<T>) => void;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  onDvdCornerHit: () => void;
}

const DvdLayerControls: React.FC<{
  settings: DvdLayerSettings;
  update: (newSettings: Partial<DvdLayerSettings>) => void;
  onCornerHit: () => void;
}> = ({ settings, update, onCornerHit }) => {
    return (
        <div className="space-y-4 p-3 bg-white degraded-element">
            <div className='text-center text-xs text-black/70 font-mono'>
                A classic screensaver, slowly succumbing to entropy. Drift speed increases the rate of chaos.
            </div>
            <Slider label="Speed" tooltip="The velocity of the logo." min={0.2} max={8} step={0.1} value={settings.speed} onChange={(v) => update({ speed: v })} />
            <Slider label="Scale" tooltip="The size of the logo." min={0.2} max={2} step={0.01} value={settings.scale} onChange={(v) => update({ scale: v })} />
            <Slider label="Chaos" tooltip="The amount of visual degradation, sparks, and color shifting." min={0} max={1} step={0.01} value={settings.chaos} onChange={(v) => update({ chaos: v })} />
            
             <div className="flex justify-between items-center">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Color on Hit</label>
                <button onClick={() => update({ changeColorOnHit: !settings.changeColorOnHit })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.changeColorOnHit ? 'bg-black text-white' : 'bg-white text-black'}`} title="Toggle whether the logo changes color upon hitting a wall.">
                    {settings.changeColorOnHit ? 'On' : 'Off'}
                </button>
            </div>
            
            <button onClick={onCornerHit} className="w-full bg-black hover:bg-black/80 text-white font-bold p-2 transition-colors uppercase text-xs tracking-wider duration-200 degraded-element">
                Hit The Corner
            </button>
        </div>
    );
};


const XYPad: React.FC<{
    value: { x: number, y: number };
    onChange: (value: { x: number, y: number }) => void;
    onReset?: () => void;
    label: string;
    title?: string;
}> = ({ value, onChange, onReset, label, title }) => {
    const padRef = useRef<HTMLDivElement>(null);

    const handlePointerMove = (e: PointerEvent) => {
        if (!padRef.current) return;
        const rect = padRef.current.getBoundingClientRect();
        let x = (e.clientX - rect.left) / rect.width;
        let y = (e.clientY - rect.top) / rect.height;
        x = Math.max(0, Math.min(1, x));
        y = Math.max(0, Math.min(1, y));
        onChange({ x: x * 2 - 1, y: y * 2 - 1 });
    };

    const handlePointerUp = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        handlePointerMove(e.nativeEvent);
        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
    };

    const xPos = ((value.x + 1) / 2) * 100;
    const yPos = ((value.y + 1) / 2) * 100;

    return (
        <div title={title} className="h-full flex flex-col">
            <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">{label}</label>
            <div ref={padRef} onPointerDown={handlePointerDown} onDoubleClick={onReset} className="w-full flex-grow bg-white cursor-crosshair relative degraded-element">
                <div
                    style={{ left: `${xPos}%`, top: `${yPos}%`, transform: 'translate(-50%, -50%)' }}
                    className="absolute w-3 h-3 bg-black rounded-sm pointer-events-none"
                ></div>
            </div>
        </div>
    );
};

const SingleImageEffectControls: React.FC<{
    settings: SingleImageEffectProps;
    update: (newSettings: Partial<SingleImageEffectProps>) => void;
}> = ({ settings, update }) => {
    return (
      <>
        <div className="h-32">
            <XYPad label="Pan (X/Y)" title="Click and drag to pan the image. Double-click to reset." value={{x: settings.panX, y: settings.panY}} onChange={v => update({ panX: v.x, panY: v.y })} onReset={() => update({panX: 0, panY: 0})} />
        </div>
        <Slider tooltip="Enlarge or shrink the image. Double-click to reset." label="Zoom" min={0.5} max={5} step={0.01} value={settings.zoom} onChange={(v) => update({ zoom: v })} onDoubleClick={() => update({ zoom: 1 })} />
        <Slider tooltip="Pixelate the image for a retro look." label="Pixelation" min={0} max={64} value={settings.pixelation} onChange={(v) => update({ pixelation: v })} />
        <Slider tooltip="Shift all colors in the image." label="Hue" min={0} max={360} value={settings.hue} onChange={(v) => update({ hue: v })} />
        <Slider tooltip="Increase or decrease the difference between light and dark areas." label="Contrast" min={0} max={200} value={settings.contrast} onChange={(v) => update({ contrast: v })} />
        <Slider tooltip="Adjust the color intensity." label="Saturate" min={0} max={200} value={settings.saturate} onChange={(v) => update({ saturate: v })} />
        <Slider tooltip="Apply a blur effect to the image." label="Blur" min={0} max={20} value={settings.blur} onChange={(v) => update({ blur: v })} />
        <div className="flex justify-between items-center">
            <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Mirror Image</label>
            <button onClick={() => update({ mirror: !settings.mirror })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.mirror ? 'bg-black text-white' : 'bg-white text-black'}`} title="Flip the image horizontally.">
                {settings.mirror ? 'On' : 'Off'}
            </button>
        </div>
      </>
    );
};


const StockImageSearch: React.FC<{
    query: string;
    onQueryChange: (q: string) => void;
    onSelectImage: (url: string) => void;
}> = ({ query, onQueryChange, onSelectImage }) => {
    const [isSearching, setIsSearching] = useState(false);
    const [results, setResults] = useState<PixabayImage[]>([]);

    const handleSearchImages = async () => {
        if (!query) return;
        setIsSearching(true);
        const images = await fetchImages(query);
        setIsSearching(false);
        if (images.length > 0) {
            setResults(images);
        } else {
            alert(`No images found for "${query}"`);
            setResults([]);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSearchImages();
    };

    return (
        <div className="space-y-2">
            <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Stock Images (Pixabay)</label>
            <div className="flex gap-2">
                <input
                    type="text" value={query} onChange={(e) => onQueryChange(e.target.value)} onKeyDown={handleKeyDown}
                    placeholder="e.g., 'nebula' or 'forest'"
                    title="Enter search term and press Enter or click search icon."
                    className="flex-grow p-2 bg-white border border-black text-black focus:outline-none focus:ring-1 focus:ring-black"
                />
                <button onClick={handleSearchImages} disabled={isSearching} title="Search for images" className="bg-black hover:bg-black/80 text-white font-bold p-2 transition-colors duration-200 flex items-center justify-center w-10 disabled:bg-black/50 degraded-element">
                    {isSearching ? <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div> : <Icon name="search" />}
                </button>
            </div>
            {results.length > 0 && (
                 <div className="bg-white p-2 h-32 overflow-y-auto degraded-element">
                    <div className="grid grid-cols-4 gap-2">
                        {results.map(image => (
                             <div 
                                key={image.id} 
                                title={`Tags: ${image.tags}`} 
                                className="cursor-pointer group overflow-hidden" 
                                onClick={() => onSelectImage(image.largeImageURL)}
                            >
                               <img 
                                 src={image.previewURL} 
                                 className="w-full h-full object-cover group-hover:ring-2 ring-black/50" 
                                 alt={image.tags} 
                                />
                            </div>
                        ))}
                    </div>
                 </div>
            )}
        </div>
    );
}


const GitHubAssetSelector: React.FC<{
    type: 'image' | 'video';
    selectedRepo: string;
    selectedUrl: string;
    onRepoChange: (repo: string) => void;
    onAssetSelect: (url: string) => void;
}> = ({ type, selectedRepo, selectedUrl, onRepoChange, onAssetSelect }) => {
    const [assets, setAssets] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const repos = type === 'image' ? IMAGE_REPOS : VIDEO_REPOS;

    useEffect(() => {
        const fetchAssets = async () => {
            if (!selectedRepo) {
                setAssets([]);
                return;
            };
            setIsLoading(true);
            const files = await listFiles(selectedRepo, type);
            setAssets(files);
            setIsLoading(false);
        };
        fetchAssets();
    }, [selectedRepo, type]);

    return (
        <div className="space-y-3">
            <div title={`Select a GitHub repository to browse ${type}s.`}>
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">My Images (GitHub Repo)</label>
                <select
                    value={selectedRepo}
                    onChange={e => onRepoChange(e.target.value)}
                    className="w-full p-2 bg-white border border-black text-black uppercase text-xs"
                >
                    <option value="">-- Select a repository --</option>
                    {repos.map(repo => <option key={repo} value={repo}>{repo}</option>)}
                </select>
            </div>
            <div className="bg-white p-2 h-32 overflow-y-auto degraded-element">
                {isLoading && <div className="flex justify-center items-center h-full"><div className="w-6 h-6 border-2 border-t-transparent border-black rounded-full animate-spin"></div></div>}
                {!isLoading && assets.length === 0 && <div className="text-center text-black/50 pt-10 font-mono text-sm">No {type}s found or no repository selected.</div>}
                <div className="grid grid-cols-4 gap-2">
                    {assets.map(assetUrl => (
                        <div key={assetUrl} title={`Select ${assetUrl.split('/').pop()}`} className={`cursor-pointer overflow-hidden transition-all duration-150 bg-black ${selectedUrl === assetUrl ? 'ring-2 ring-black' : 'ring-0 ring-transparent hover:ring-2 hover:ring-black/50'}`} onClick={() => onAssetSelect(assetUrl)}>
                           {type === 'image' ? (
                                <img src={assetUrl} className="w-full h-full object-cover" alt={assetUrl.split('/').pop()} />
                            ) : (
                                <video src={`${assetUrl}#t=0.1`} className="w-full h-full object-cover" preload="metadata" muted playsInline />
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


const ImageSlotControls: React.FC<{
    slot: ImageSlot,
    updateSlot: (newSlotSettings: Partial<ImageSlot>) => void;
}> = ({ slot, updateSlot }) => {
    
    return (
        <div className="space-y-4 p-3 bg-white relative degraded-element">
            <div className="space-y-4">
                <GitHubAssetSelector 
                    type="image"
                    selectedRepo={slot.repo}
                    selectedUrl={slot.source === 'user' ? slot.url : ''}
                    onRepoChange={(repo) => updateSlot({ repo })}
                    onAssetSelect={(url) => updateSlot({ url, source: 'user' })}
                />
                 <StockImageSearch 
                    query={slot.query}
                    onQueryChange={(q) => updateSlot({ query: q })}
                    onSelectImage={(url) => updateSlot({ url, source: 'stock' })}
                 />
                <hr className="border-black/10" />
                <SingleImageEffectControls settings={slot} update={updateSlot} />
            </div>
        </div>
    )
}

const ImageLayerControls: React.FC<{
  settings: ImageLayerSettings;
  update: (newSettings: Partial<ImageLayerSettings>) => void;
}> = ({ settings, update }) => {
    const [editingSlotIndex, setEditingSlotIndex] = useState(settings.activeSlotIndex ?? 0);

    const updateSlot = (slotIndex: number, newSlotSettings: Partial<ImageSlot>) => {
        const newSlots = produce(settings.slots, draft => {
            draft[slotIndex] = {...draft[slotIndex], ...newSlotSettings};
        })
        update({ slots: newSlots });
    };

    return (
        <div className="space-y-4">
           <div className="p-3 degraded-element bg-white">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Layout</label>
                <div className="flex w-full degraded-element overflow-hidden">
                    <button 
                        onClick={() => update({ layout: 'single', activeSlotIndex: settings.activeSlotIndex ?? 0 })}
                        title="Single Image Layout"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${settings.layout === 'single' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        Single
                    </button>
                    <button 
                        onClick={() => update({ layout: 'grid1x2', activeSlotIndex: null })}
                        title="1x2 Grid Layout"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors border-l border-r border-black/20 ${settings.layout === 'grid1x2' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        1x2
                    </button>
                    <button 
                        onClick={() => update({ layout: 'grid2x2', activeSlotIndex: null })}
                        title="2x2 Grid Layout"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${settings.layout === 'grid2x2' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        2x2
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                {settings.slots.map((slot, index) => {
                    const isEditing = editingSlotIndex === index;
                    const isLive = settings.layout === 'single' && settings.activeSlotIndex === index;
                    return (
                        <div 
                            key={slot.id} 
                            onClick={() => setEditingSlotIndex(index)} 
                            className={`cursor-pointer degraded-element p-1 bg-white transition-shadow ${isEditing ? 'ring-2 ring-black' : 'ring-1 ring-transparent hover:ring-black/50'}`}
                        >
                            <div className="aspect-video bg-black/5 flex items-center justify-center relative overflow-hidden">
                                {slot.url ? (
                                    <img src={slot.url} alt={`Slot ${index + 1}`} className="w-full h-full object-cover" />
                                ) : (
                                    <Icon name="plus" className="w-8 h-8 text-black/20" />
                                )}
                                {isLive && (
                                    <div className="absolute top-1.5 right-1.5 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider shadow-lg">Live</div>
                                )}
                            </div>
                            <div className="flex items-center justify-between mt-1.5 px-1">
                                <span className="text-xs font-bold uppercase tracking-wider text-black/60">Slot {index + 1}</span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        update({ layout: 'single', activeSlotIndex: index });
                                    }}
                                    disabled={isLive || settings.layout !== 'single'}
                                    className="text-[9px] font-bold uppercase tracking-wider px-2 py-1 leading-none degraded-element bg-white text-black hover:bg-black hover:text-white disabled:bg-black/50 disabled:cursor-not-allowed disabled:text-white"
                                    title={settings.layout !== 'single' ? "Set layout to 'Single' to activate a slot" : "Make this slot live"}
                                >
                                    Activate
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <hr className="border-black/10"/>
          
            <h3 className="uppercase text-xs font-bold text-black/60 tracking-wider -mb-2 degraded-heading">
              Editing Slot {editingSlotIndex + 1}
            </h3>
            <ImageSlotControls 
                slot={settings.slots[editingSlotIndex]} 
                updateSlot={(newSettings) => updateSlot(editingSlotIndex, newSettings)} 
            />
        </div>
    );
};


const UserVideoLayerControls: React.FC<{
    settings: UserVideoLayerSettings,
    update: (newSettings: Partial<UserVideoLayerSettings>) => void;
}> = ({ settings, update }) => {
    return (
        <div className="space-y-4">
            <div className="p-3 bg-white degraded-element">
                <GitHubAssetSelector
                    type="video"
                    selectedRepo={settings.repo}
                    selectedUrl={settings.url}
                    onRepoChange={(repo) => update({ repo })}
                    onAssetSelect={(url) => update({ url })}
                />
            </div>
            <div className="p-3 bg-white degraded-element space-y-4">
                <Slider 
                    label="Playback Speed" 
                    tooltip="Control the video playback speed. A blur effect is added at slow speeds."
                    min={0.2} max={3} step={0.05} 
                    value={settings.speed} 
                    onChange={(v) => update({ speed: v })} 
                />
                <div className="h-32">
                    <XYPad label="Pan (X/Y)" title="Click and drag to pan the video. Double-click to reset." value={{x: settings.panX, y: settings.panY}} onChange={v => update({ panX: v.x, panY: v.y })} onReset={() => update({panX: 0, panY: 0})} />
                </div>
                <Slider tooltip="Enlarge or shrink the video. Double-click to reset." label="Zoom" min={0.5} max={5} step={0.01} value={settings.zoom} onChange={(v) => update({ zoom: v })} onDoubleClick={() => update({ zoom: 1 })} />
            </div>
        </div>
    );
}

const DEFAULT_BEHAVIOR_SETTINGS: { [K in ParticleBehavior]: Partial<ParticleLayerSettings> } = {
    Spray: {
        spawnRate: 4,
        lifespan: 100,
        gravity: 0.05,
        bounce: false,
        perlinStrength: 0.5,
    },
    Swarm: {
        spawnRate: 400, // this is swarm size
        sizeVariance: 2,
        swarmCohesion: 0.01,
        perlinStrength: 1.0,
    },
    Cloth: {
        gravity: 0.5,
        stiffness: 0.2,
        iterations: 4,
        perlinStrength: 0.5,
    },
    River: {
        spawnRate: 10,
        flowSpeed: 1,
        rockSize: 150,
        eddyStrength: 0.1,
        rockPositionX: 0.5,
        rockPositionY: 0.5,
        perlinStrength: 0.2,
    }
};

const ParticleLayerControls: React.FC<{
  settings: ParticleLayerSettings;
  update: (newSettings: Partial<ParticleLayerSettings>) => void;
}> = ({ settings, update }) => {

    const handleBehaviorChange = (behavior: ParticleBehavior) => {
        const preservedSettings = {
            size: settings.size,
            trail: settings.trail,
            color: settings.color,
            colorFromAudio: settings.colorFromAudio,
            shape: settings.shape,
            connectParticles: settings.connectParticles,
        };
        update({
            ...preservedSettings,
            behavior,
            ...DEFAULT_BEHAVIOR_SETTINGS[behavior],
        });
    };

    const renderCommonControls = () => (
        <>
            <Slider tooltip="The base size of each particle." label="Size" min={1} max={20} value={settings.size} onChange={(v) => update({ size: v })} />
            <div className="flex flex-col mb-4">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color</label>
                <input type="color" value={settings.color} disabled={settings.colorFromAudio} onChange={(e) => update({ color: e.target.value })} className="w-full h-10 p-0 border border-black bg-white disabled:opacity-50" title="Set a fixed color for particles."/>
            </div>
            <div className="flex justify-between items-center">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Color From Audio</label>
                <button onClick={() => update({ colorFromAudio: !settings.colorFromAudio })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.colorFromAudio ? 'bg-black text-white' : 'bg-white text-black'}`} title="Let audio frequencies control particle color.">
                    {settings.colorFromAudio ? 'On' : 'Off'}
                </button>
            </div>
            <div title="The shape of each particle.">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Shape</label>
                <select value={settings.shape} onChange={(e) => update({ shape: e.target.value as 'circle' | 'square' })} className="w-full p-2 bg-white border border-black text-black uppercase text-xs">
                    <option value="circle">Circle</option>
                    <option value="square">Square</option>
                </select>
            </div>
        </>
    );

    const renderBehaviorControls = () => {
        switch (settings.behavior) {
            case 'Spray':
                return <>
                    <Slider tooltip="How many particles are created per frame." label="Spawn Rate" min={1} max={50} value={settings.spawnRate} onChange={(v) => update({ spawnRate: v })} />
                    <Slider tooltip="How long each particle lives, in frames." label="Lifespan" min={20} max={500} value={settings.lifespan} onChange={(v) => update({ lifespan: v })} />
                    <Slider tooltip="Vertical force applied to particles. Negative values go up." label="Gravity" min={-0.5} max={0.5} step={0.01} value={settings.gravity} onChange={(v) => update({ gravity: v })} />
                    <Slider tooltip="Strength of the underlying flow field." label="Flow Strength" min={0} max={5} step={0.1} value={settings.perlinStrength} onChange={(v) => update({ perlinStrength: v })} />
                     <div className="flex justify-between items-center">
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Bounce</label>
                        <button onClick={() => update({ bounce: !settings.bounce })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.bounce ? 'bg-black text-white' : 'bg-white text-black'}`} title="Particles bounce off the edges of the screen.">
                            {settings.bounce ? 'On' : 'Off'}
                        </button>
                    </div>
                    {renderCommonControls()}
                </>
            case 'Swarm':
                 return <>
                    <Slider tooltip="How many particles are in the swarm." label="Swarm Size" min={50} max={1000} step={1} value={settings.spawnRate} onChange={(v) => update({ spawnRate: v })} />
                    <Slider tooltip="How tightly particles follow their swarm targets." label="Swarm Cohesion" min={0.001} max={0.05} step={0.001} value={settings.swarmCohesion ?? 0.01} onChange={(v) => update({ swarmCohesion: v })} />
                    <Slider tooltip="Strength of the underlying flow field affecting the swarm." label="Flow Strength" min={0} max={5} step={0.1} value={settings.perlinStrength} onChange={(v) => update({ perlinStrength: v })} />
                    <Slider tooltip="How much the size of each particle can vary." label="Size Variance" min={0} max={20} value={settings.sizeVariance} onChange={(v) => update({ sizeVariance: v })} />
                    <Slider tooltip="The base size of each particle." label="Size" min={1} max={20} value={settings.size} onChange={(v) => update({ size: v })} />
                    <p className="text-xs text-black/60 font-mono text-center">Swarm color is derived from the background layer. Edit background colors to change it.</p>
                     <div className="flex justify-between items-center">
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Color From Audio</label>
                        <button onClick={() => update({ colorFromAudio: !settings.colorFromAudio })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.colorFromAudio ? 'bg-black text-white' : 'bg-white text-black'}`} title="Let audio frequencies control particle color.">
                            {settings.colorFromAudio ? 'On' : 'Off'}
                        </button>
                    </div>
                     <div title="The shape of each particle.">
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Shape</label>
                        <select value={settings.shape} onChange={(e) => update({ shape: e.target.value as 'circle' | 'square' })} className="w-full p-2 bg-white border border-black text-black uppercase text-xs">
                            <option value="circle">Circle</option>
                            <option value="square">Square</option>
                        </select>
                    </div>
                </>
            case 'Cloth':
                 return <>
                    <Slider tooltip="Vertical force applied to the cloth." label="Gravity" min={0} max={1.5} step={0.01} value={settings.gravity} onChange={(v) => update({ gravity: v })} />
                    <Slider tooltip="Strength of the wind-like flow field." label="Flow Strength" min={0} max={1} step={0.1} value={settings.perlinStrength} onChange={(v) => update({ perlinStrength: v })} />
                    <Slider tooltip="The tautness of the cloth fibers." label="Stiffness" min={0.01} max={1} step={0.01} value={settings.stiffness ?? 0.2} onChange={(v) => update({ stiffness: v })} />
                    <Slider tooltip="Simulation accuracy. Higher is more stable but slower." label="Iterations" min={1} max={10} step={1} value={settings.iterations ?? 4} onChange={(v) => update({ iterations: v })} />
                    {renderCommonControls()}
                </>
            case 'River':
                return <>
                    <div className="h-32 mb-4">
                       <XYPad 
                            label="Rock Position"
                            title="Click and drag to move the rock. Double-click to reset."
                            value={{ 
                                x: ((settings.rockPositionX ?? 0.5) * 2) - 1, 
                                y: ((settings.rockPositionY ?? 0.5) * 2) - 1 
                            }}
                            onChange={v => update({ 
                                rockPositionX: (v.x + 1) / 2, 
                                rockPositionY: (v.y + 1) / 2 
                            })}
                             onReset={() => update({ rockPositionX: 0.5, rockPositionY: 0.5 })}
                        />
                    </div>
                    <p className='text-xs text-black/60 font-mono mb-4 -mt-2 text-center'>Note: Particle count is fixed at 600 for continuous flow. Spawn rate is ignored.</p>
                    <Slider tooltip="The speed of the water flow from top to bottom." label="Flow Speed" min={0.1} max={5} step={0.1} value={settings.flowSpeed ?? 1} onChange={(v) => update({ flowSpeed: v })} />
                    <Slider tooltip="The size of the rock deflecting the flow." label="Rock Size" min={10} max={500} step={1} value={settings.rockSize ?? 150} onChange={(v) => update({ rockSize: v })} />
                    <Slider tooltip="How strong the swirling eddies are behind the rock." label="Eddy Strength" min={0} max={3.0} step={0.01} value={settings.eddyStrength ?? 0.1} onChange={(v) => update({ eddyStrength: v })} />
                    <Slider tooltip="The strength of random turbulence in the water." label="Turbulence" min={0} max={5} step={0.1} value={settings.perlinStrength ?? 0.2} onChange={(v) => update({ perlinStrength: v })} />
                    {renderCommonControls()}
                </>
            default:
                return null;
        }
    };

    return (
        <div className="space-y-4">
            <div className="p-3 bg-white degraded-element">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Behavior</label>
                <div className="grid grid-cols-2 gap-2">
                    {PARTICLE_BEHAVIORS.map(behavior => (
                        <button
                            key={behavior}
                            onClick={() => handleBehaviorChange(behavior)}
                            className={`py-2 px-1 text-xs font-bold uppercase tracking-wider rounded-sm transition-colors degraded-element ${
                                settings.behavior === behavior
                                ? 'bg-black text-white'
                                : 'bg-white hover:bg-black/5 text-black'
                            }`}
                            title={`Switch to ${behavior} behavior`}
                        >
                            {behavior}
                        </button>
                    ))}
                </div>
            </div>
             <div className="p-3 bg-white degraded-element space-y-4">
                <Slider tooltip="How quickly old frames fade, creating motion trails. Lower is longer." label="Trail" min={0} max={1} step={0.01} value={settings.trail} onChange={(v) => update({ trail: v })} />
                 <div className="flex justify-between items-center">
                    <label className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Connect Particles</label>
                    <button onClick={() => update({ connectParticles: !settings.connectParticles })} className={`px-4 py-1 text-xs font-bold uppercase tracking-wider degraded-element ${settings.connectParticles ? 'bg-black text-white' : 'bg-white text-black'}`} title="Visually connect nearby particles.">
                        {settings.connectParticles ? 'On' : 'Off'}
                    </button>
                </div>
            </div>
            <div className="p-3 space-y-4 bg-white degraded-element">
                {renderBehaviorControls()}
            </div>
        </div>
    );
};


const ScriptPreviewCanvas: React.FC<{
    jsContent: string;
    params: ScriptParam[];
}> = ({ jsContent, params }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const stateRef = useRef<any>({});
    const compiledScriptRef = useRef<Function | null>(null);

    const paramValues = useMemo(() => {
        return params.reduce((acc, p) => {
            acc[p.name] = p.value;
            return acc;
        }, {} as Record<string, number>);
    }, [params]);

    useEffect(() => {
        try {
            compiledScriptRef.current = new Function('ctx', 'width', 'height', 'time', 'audioData', 'params', 'state', 'transition', jsContent);
        } catch (e) {
            console.error("Script compilation error:", e);
            compiledScriptRef.current = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
                ctx.fillStyle = '#ff0000';
                ctx.font = '12px monospace';
                ctx.fillText('Script Error. Check console.', 10, 20);
            };
        }
    }, [jsContent]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvas.offsetWidth * dpr;
        canvas.height = canvas.offsetHeight * dpr;
        ctx.scale(dpr, dpr);
        
        stateRef.current = {}; // Reset state for new script

        let animationFrameId: number;
        const mockAudioData = { low: 0.1, mid: 0.1, high: 0.1, overall: 0.1, beat: false, detectedBpm: 120 };
        const transition = { progress: 1.0, type: 'loop' };

        const render = (time: number) => {
            const { width, height } = canvas;
            ctx.clearRect(0, 0, width, height);
            
            if (compiledScriptRef.current) {
                try {
                    compiledScriptRef.current(ctx, width / dpr, height / dpr, time, mockAudioData, paramValues, stateRef.current, transition);
                } catch (e) {
                    console.error("Error executing preview script:", e);
                    ctx.fillStyle = '#ff0000';
                    ctx.font = '12px monospace';
                    ctx.fillText('Script Error. Check console.', 10, 20);
                }
            }
            animationFrameId = requestAnimationFrame(render);
        };
        render(0);

        return () => {
            cancelAnimationFrame(animationFrameId);
        };
    }, [jsContent, paramValues]);

    return (
        <div className="h-48 my-2 border border-black/20 bg-black">
            <canvas ref={canvasRef} className="w-full h-full" />
        </div>
    );
};

const SortableScriptSlotItem: React.FC<{
    slot: ScriptSlot;
    onSelect: () => void;
}> = ({ slot, onSelect }) => {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: slot.id });
    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };
    return (
        <div ref={setNodeRef} style={style} className="w-full">
            <div className="flex items-center gap-1 p-2 w-full cursor-pointer" onClick={onSelect}>
                <button {...attributes} {...listeners} className="cursor-grab p-1 text-current/50 hover:text-current" title="Drag to re-order slots"><Icon name="drag" /></button>
                <p className="font-bold text-sm truncate flex-grow">{slot.prompt}</p>
            </div>
        </div>
    );
};

const ScriptLayerControls: React.FC<{
  settings: ScriptLayerSettings;
  update: (newSettings: Partial<ScriptLayerSettings>) => void;
  globalSettings: GlobalSettings;
}> = ({ settings, update, globalSettings }) => {
  const [currentPrompt, setCurrentPrompt] = useState('Generative crystalline structures that grow based on a cellular automaton.');
  const [isLoading, setIsLoading] = useState(false);
  const [isTroubleshooting, setIsTroubleshooting] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [editingSlotIndex, setEditingSlotIndex] = useState(settings.activeSlotIndex);
  
  const sensors = useSensors(useSensor(PointerSensor));
  const { isListening, transcript, startListening, stopListening, isSupported } = useSpeechRecognition();
  
  useEffect(() => {
    // Ensure editingSlotIndex is valid, e.g., after a slot is deleted
    if (editingSlotIndex >= settings.scriptSlots.length) {
        setEditingSlotIndex(Math.max(0, settings.scriptSlots.length - 1));
    }
  }, [settings.scriptSlots, editingSlotIndex]);

  useEffect(() => {
    if (transcript) {
        setCurrentPrompt(prev => prev ? `${prev} ${transcript}` : transcript);
    }
  }, [transcript]);

  const editingSlot = settings.scriptSlots[editingSlotIndex];

  const handleGenerate = async (prompt: string, indexToReplace?: number) => {
    if (!prompt) return;
    if(indexToReplace !== undefined) setIsTroubleshooting(true);
    else setIsLoading(true);

    try {
        const { jsContent, params } = indexToReplace !== undefined 
            ? await troubleshootScript(prompt)
            : await generateScript(prompt);
      
      const newSlot: ScriptSlot = {
        id: `script-slot-${Date.now()}`,
        prompt: prompt,
        jsContent,
        params,
      };

      if (indexToReplace !== undefined) {
          const newSlots = produce(settings.scriptSlots, draft => {
              draft[indexToReplace] = newSlot;
          });
          update({ scriptSlots: newSlots });
      } else {
          const newSlots = [newSlot, ...settings.scriptSlots.filter(s => s.prompt !== "Initial empty slot.")].slice(0, 8);
          update({ scriptSlots: newSlots });
          setEditingSlotIndex(0); // Select the newly created slot
      }

    } catch (error) {
      alert('Failed to generate script content. Check the browser console for more details.');
      console.error(error);
    } finally {
      setIsLoading(false);
      setIsTroubleshooting(false);
    }
  };

  const handleRandomize = async () => {
    setIsRandomizing(true);
    try {
        const randomPrompt = await generateRandomPrompt();
        setCurrentPrompt(randomPrompt);
    } catch (error) {
        console.error("Failed to get random prompt:", error);
    } finally {
        setIsRandomizing(false);
    }
  };
  
  const updateParam = (paramName: string, value: number) => {
    const newSlots = produce(settings.scriptSlots, draft => {
        const slot = draft[editingSlotIndex];
        if (slot && slot.params) {
            const param = slot.params.find(p => p.name === paramName);
            if (param) {
                param.value = value;
            }
        }
    });
    update({ scriptSlots: newSlots });
  };
  
  const handleDelete = (indexToDelete: number) => {
      const newSlots = settings.scriptSlots.filter((_, i) => i !== indexToDelete);
      let newActiveIndex = settings.activeSlotIndex;

      if (newSlots.length === 0){
          const emptySlot: ScriptSlot = { id: 'script-slot-1', prompt: "Initial empty slot.", jsContent: `// Empty Slot` };
          update({ scriptSlots: [emptySlot], activeSlotIndex: 0});
          setEditingSlotIndex(0);
          return;
      }

      if(newActiveIndex === indexToDelete) {
          newActiveIndex = Math.max(0, indexToDelete -1);
      } else if (newActiveIndex > indexToDelete) {
          newActiveIndex -= 1;
      }
      
      update({ scriptSlots: newSlots, activeSlotIndex: newActiveIndex });
  }

  const handleDragEnd = (event: any) => {
    const {active, over} = event;
    if (active.id !== over.id) {
        const oldIndex = settings.scriptSlots.findIndex(s => s.id === active.id);
        const newIndex = settings.scriptSlots.findIndex(s => s.id === over.id);
        const newSlots = arrayMove(settings.scriptSlots, oldIndex, newIndex);
        
        const activeId = settings.scriptSlots[settings.activeSlotIndex].id;
        const newActiveIndex = newSlots.findIndex(s => s.id === activeId);
        const editingId = editingSlot?.id;
        const newEditingIndex = newSlots.findIndex(s => s.id === editingId);
        
        update({ scriptSlots: newSlots, activeSlotIndex: newActiveIndex });
        setEditingSlotIndex(newEditingIndex);
    }
  };
  
  return (
    <div className="space-y-4">
      <div className="p-3 bg-white degraded-element">
        <div className="flex justify-between items-center mb-1">
          <label htmlFor="script-prompt" className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">AI Prompt</label>
          {isRandomizing && <div className="text-xs text-black/60 animate-pulse font-mono">Finding inspiration...</div>}
        </div>
        <p className="text-xs text-black/50 mb-2 font-mono">Describe a visual and generate it into a new slot.</p>
        <div className="relative">
            <textarea
              id="script-prompt"
              value={currentPrompt}
              onChange={(e) => setCurrentPrompt(e.target.value)}
              placeholder="e.g., 'Swirling blue and purple particles'"
              className="w-full h-24 p-2 bg-white border border-black text-black focus:outline-none focus:ring-1 focus:ring-black resize-y pr-10 font-mono text-sm"
            />
            {isSupported && (
                 <button 
                    onClick={isListening ? stopListening : startListening}
                    title={isListening ? "Stop voice input" : "Start voice input"}
                    className={`absolute right-2 top-2 p-1 ${isListening ? 'bg-red-500 animate-pulse' : 'bg-black hover:bg-black/80'} degraded-element`}
                >
                    <Icon name="microphone" className="w-5 h-5 text-white" />
                </button>
            )}
        </div>

        <div className="mt-2 flex gap-2">
            <button onClick={handleRandomize} disabled={isRandomizing || isLoading} title="Generate a random, creative prompt." className="flex-shrink-0 text-black hover:bg-black hover:text-white font-bold p-2 transition-colors duration-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed degraded-element">
                {isRandomizing ? <div className="w-5 h-5 border-2 border-t-transparent border-current rounded-full animate-spin"></div> : <Icon name="random" className="w-5 h-5" />}
            </button>
            <button onClick={() => handleGenerate(currentPrompt)} disabled={isLoading || !currentPrompt || isRandomizing || isTroubleshooting} className="w-full bg-black hover:bg-black/80 text-white font-bold p-2 transition-colors duration-200 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed degraded-element">
              {isLoading ? (
                <><div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin mr-2"></div> Generating...</>
              ) : (
                <><Icon name="sparkles" className="w-5 h-5 mr-2" /> Generate</>
              )}
            </button>
        </div>
      </div>
      
      <div className="p-3 bg-white degraded-element">
        <div className='flex justify-between items-center mb-2'>
            <h3 className="uppercase text-xs font-bold text-black/60 tracking-wider degraded-heading">Saved Slots</h3>
            {isTroubleshooting && <div className="text-xs text-blue-500 animate-pulse font-mono">Troubleshooting...</div>}
        </div>
         <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={settings.scriptSlots.map(s => s.id)} strategy={verticalListSortingStrategy}>
                 {settings.scriptSlots.map((slot, index) => {
                    const isEditing = editingSlotIndex === index;
                    const isLive = settings.activeSlotIndex === index;
                    return (
                        <div key={slot.id} className={`transition-all duration-200 mb-1 degraded-element ${isEditing ? 'bg-black text-white active-html-slot' : 'bg-white text-black'}`}>
                            <div className="flex items-center gap-1 w-full">
                                <SortableScriptSlotItem slot={slot} onSelect={() => setEditingSlotIndex(index)} />
                                {isLive && <div className="text-xs uppercase tracking-widest text-green-400 font-bold px-2">Live</div>}
                            </div>
                            {isEditing && (
                                <div className="p-2 border-t border-current/20 space-y-3">
                                    <ScriptPreviewCanvas jsContent={slot.jsContent} params={slot.params || []} />
                                    
                                    <div className="flex gap-2">
                                        {!isLive && (
                                            <button onClick={() => update({ activeSlotIndex: index })} className="flex-grow font-bold py-1.5 px-3 text-xs uppercase tracking-wider transition-colors z-10 bg-black text-white degraded-element hover:bg-black/80">
                                                Activate
                                            </button>
                                        )}
                                        <button onClick={() => handleGenerate(slot.prompt, index)} className="p-2 text-current/80 hover:text-current degraded-element" title="Troubleshoot: Ask AI to try a new approach for this prompt."><Icon name="wrench" className="w-4 h-4" /></button>
                                        <button onClick={() => handleDelete(index)} className="p-2 text-current/80 hover:text-current degraded-element" title="Delete this slot"><Icon name="trash" className="w-4 h-4" /></button>
                                    </div>
                                    
                                    {slot.params && slot.params.length > 0 && (
                                        <div className="pt-2 mt-2 border-t border-current/20 space-y-2">
                                            {slot.params.map(param => (
                                                <Slider 
                                                    key={param.name}
                                                    label={param.name.replace(/_/g, ' ')}
                                                    tooltip={param.tooltip || 'Controls ' + param.name}
                                                    min={param.min}
                                                    max={param.max}
                                                    step={param.step}
                                                    value={param.value}
                                                    onChange={(v) => updateParam(param.name, v)}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                 })}
            </SortableContext>
        </DndContext>
      </div>
    </div>
  );
};

const LangtonsAntLayerControls: React.FC<{
  settings: LangtonsAntLayerSettings;
  update: (newSettings: Partial<LangtonsAntLayerSettings>) => void;
}> = ({ settings, update }) => {

  const addAnt = () => {
    if (settings.antCount < 10) {
      update({ antCount: settings.antCount + 1 });
    }
  };

  const resetAnts = () => {
    update({ antCount: 0 });
    // This will trigger a reset in the visualizer component
    setTimeout(() => update({ antCount: 1 }), 50);
  };

  return (
    <div className="space-y-4 p-3 bg-white degraded-element">
      <div className='text-center text-xs text-black/70 font-mono'>
        A multi-agent system creating complex patterns based on simple rules.
      </div>
       <div title="The rule the ants follow. Different rules create vastly different patterns.">
            <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Rule Set</label>
            <select value={settings.rule} onChange={(e) => update({ rule: e.target.value })} className="w-full p-2 bg-white border border-black text-black uppercase text-xs">
                {Object.entries(ANT_RULES).map(([name, rule]) => (
                    <option key={rule} value={rule}>{name} ({rule})</option>
                ))}
            </select>
        </div>
      <Slider 
        label="Speed (Steps/Frame)" 
        tooltip="How many steps each ant takes per frame."
        min={1} 
        max={100} 
        value={settings.speed} 
        onChange={(v) => update({ speed: v })} 
      />
      <div className="flex gap-2">
        <button onClick={addAnt} disabled={settings.antCount >= 10} className="w-full bg-black hover:bg-black/80 text-white font-bold p-2 transition-colors uppercase text-xs tracking-wider duration-200 disabled:opacity-50 disabled:cursor-not-allowed degraded-element">
            Add Ant ({settings.antCount}/10)
        </button>
        <button onClick={resetAnts} className="w-full border-black bg-white text-black hover:bg-black hover:text-white font-bold p-2 uppercase text-xs tracking-wider transition-colors duration-200 degraded-element">
            Reset
        </button>
      </div>
    </div>
  );
};


const BackgroundLayerControls: React.FC<{
  settings: BackgroundLayerSettings;
  update: (newSettings: Partial<BackgroundLayerSettings>) => void;
}> = ({ settings, update }) => {
    return (
        <div className="space-y-4 p-3 bg-white degraded-element">
            <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col items-center">
                    <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color 1</label>
                    <input type="color" value={settings.color1} onChange={e => update({ color1: e.target.value })} className="w-full h-8 p-0 bg-white border border-black" />
                </div>
                <div className="flex flex-col items-center">
                    <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color 2</label>
                    <input type="color" value={settings.color2} onChange={e => update({ color2: e.target.value })} className="w-full h-8 p-0 bg-white border border-black" />
                </div>
                 <div className="flex flex-col items-center">
                    <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color 3</label>
                    <input type="color" value={settings.color3} onChange={e => update({ color3: e.target.value })} className="w-full h-8 p-0 bg-white border border-black" />
                </div>
            </div>
             <Slider 
                label="Gradient Angle" 
                tooltip="The angle of the color gradient."
                min={0} max={360} value={settings.gradientAngle} 
                onChange={(v) => update({ gradientAngle: v })} 
            />
            <Slider 
                label="Noise Amount" 
                tooltip="The amount of static-like noise."
                min={0} max={0.5} step={0.01} value={settings.noiseAmount} 
                onChange={(v) => update({ noiseAmount: v })} 
            />
            <Slider 
                label="Vignette Strength" 
                tooltip="The darkness of the edges."
                min={0} max={5} step={0.01} value={settings.vignetteStrength} 
                onChange={(v) => update({ vignetteStrength: v })} 
            />
             <div>
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Vignette Shape</label>
                <div className="flex w-full degraded-element overflow-hidden">
                    <button 
                        onClick={() => update({ vignetteShape: 'circle' })}
                        title="Circular Vignette"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${settings.vignetteShape === 'circle' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        Circle
                    </button>
                    <button 
                        onClick={() => update({ vignetteShape: 'square' })}
                        title="Square Vignette"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors border-l border-black/20 ${settings.vignetteShape === 'square' ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        Square
                    </button>
                </div>
            </div>
            <Slider 
                label="Scan Lines Strength" 
                tooltip="Adds a retro CRT-style scan line overlay."
                min={0} max={2} step={0.01} value={settings.scanLinesStrength} 
                onChange={(v) => update({ scanLinesStrength: v })} 
            />
        </div>
    );
}

const TextLayerControls: React.FC<{
  settings: TextLayerSettings;
  update: (newSettings: Partial<TextLayerSettings>) => void;
}> = ({ settings, update }) => {
    return (
        <div className="space-y-4">
            <div className="p-3 bg-white degraded-element">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Preset</label>
                <div className="grid grid-cols-3 gap-1">
                    {TEXT_PRESETS.map((preset) => (
                        <button
                            key={preset}
                            onClick={() => update({ preset })}
                            title={`Set preset to: ${preset}`}
                            className={`py-1 px-2 text-xs font-mono rounded-sm transition-colors duration-150 degraded-element ${
                                settings.preset === preset
                                ? 'bg-black text-white'
                                : 'bg-white hover:bg-black/5 text-black'
                            }`}
                        >
                            {preset}
                        </button>
                    ))}
                </div>
            </div>
            <div className="p-3 space-y-4 bg-white degraded-element">
                <Slider label="Font Size" tooltip="Controls the size of the text." min={8} max={48} step={1} value={settings.fontSize} onChange={(v) => update({ fontSize: v })} />
                
                {settings.preset === TextPreset.HUD ? (
                    <Slider label="Zoom" tooltip="Controls the zoom level of the HUD. Double-click to reset." min={0.1} max={1.2} step={0.01} value={settings.zoom ?? 1} onChange={(v) => update({ zoom: v })} onDoubleClick={() => update({ zoom: 1 })} />
                ) : settings.preset === TextPreset.ANALOG || settings.preset === TextPreset.MATRIX || settings.preset === TextPreset.SYMBOLS ? (
                    <Slider label="Speed" tooltip="Controls animation speed for applicable presets." min={0.2} max={5} step={0.1} value={settings.speed ?? 1} onChange={(v) => update({ speed: v })} />
                ) : null}

                {settings.preset === TextPreset.MATRIX && (
                    <Slider label="Glitch Factor" tooltip="Controls the chance of glitched characters appearing." min={0} max={0.5} step={0.01} value={settings.glitchFactor ?? 0.01} onChange={(v) => update({ glitchFactor: v })} />
                )}
                <div className="flex flex-col">
                    <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color</label>
                    <input type="color" value={settings.color} onChange={(e) => update({ color: e.target.value })} className="w-full h-10 p-0 border border-black bg-white" title="Set a color for the text."/>
                </div>
            </div>
        </div>
    );
};

const MapLocationSearch: React.FC<{
  settings: HtmlLayerSettings;
  update: (newSettings: Partial<HtmlLayerSettings>) => void;
}> = ({ settings, update }) => {
    const [query, setQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSearch = async () => {
        if (!query) return;
        setIsSearching(true);
        setError(null);
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`);
            if (!response.ok) {
                throw new Error('Network response was not ok');
            }
            const data = await response.json();
            if (data && data.length > 0) {
                const { lat, lon } = data[0];
                update({
                    lat: parseFloat(lat),
                    lon: parseFloat(lon),
                    zoom: 13, // Reset zoom to a reasonable level for a new location
                });
                setQuery(''); // Clear input on success
            } else {
                setError(`Location not found: "${query}"`);
            }
        } catch (err) {
            console.error("Geocoding search failed:", err);
            setError("Failed to fetch location data.");
        } finally {
            setIsSearching(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };
    
    return (
        <div className="space-y-2 mt-4 pt-4 border-t border-black/10">
            <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Location Search</label>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="e.g. Tokyo, Japan"
                    className="flex-grow p-2 bg-white border border-black text-black focus:outline-none focus:ring-1 focus:ring-black font-mono text-sm"
                    disabled={isSearching}
                />
                <button
                    onClick={handleSearch}
                    disabled={isSearching || !query}
                    title="Search for location"
                    className="bg-black hover:bg-black/80 text-white font-bold p-2 transition-colors duration-200 flex items-center justify-center w-10 disabled:bg-black/50 degraded-element"
                >
                    {isSearching ? <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div> : <Icon name="search" />}
                </button>
            </div>
            {error && <p className="text-xs text-red-500 font-mono">{error}</p>}
             <p className="text-xs text-black/50 font-mono">
                Current: {settings.lat.toFixed(4)}, {settings.lon.toFixed(4)}
             </p>
             <Slider label="Map Zoom" tooltip="Adjust the map zoom level." min={1} max={18} step={1} value={settings.zoom} onChange={(v) => update({ zoom: v })} />
        </div>
    );
};


const HtmlLayerControls: React.FC<{
  settings: HtmlLayerSettings;
  update: (newSettings: Partial<HtmlLayerSettings>) => void;
}> = ({ settings, update }) => {
    const [currentUrl, setCurrentUrl] = useState(settings.url);

    useEffect(() => {
        setCurrentUrl(settings.url);
    }, [settings.url]);
    
    const handleUrlChange = () => {
        if (currentUrl.startsWith('http://') || currentUrl.startsWith('https://')) {
            update({ url: currentUrl });
        } else {
            alert('Please enter a valid URL starting with http:// or https://');
            setCurrentUrl(settings.url); // reset to original
        }
    };

    const handlePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newUrl = e.target.value;
        if(newUrl){
            setCurrentUrl(newUrl);
            update({ url: newUrl });
        }
    };
    
    const presetExists = WEBPAGE_PRESETS.some(p => p.url === settings.url);
    
    return (
        <div className="space-y-4 p-3 bg-white degraded-element">
            <div>
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Mode</label>
                <div className="flex w-full degraded-element overflow-hidden">
                    <button 
                        onClick={() => update({ isMapMode: false })}
                        title="Webpage Mode"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 ${!settings.isMapMode ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        <Icon name="preview" className="w-4 h-4"/> Web
                    </button>
                    <button 
                        onClick={() => update({ isMapMode: true })}
                        title="Map Mode"
                        className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider transition-colors border-l border-black/20 flex items-center justify-center gap-2 ${settings.isMapMode ? 'bg-black text-white' : 'bg-white text-black hover:bg-black/5'}`}
                    >
                        <Icon name="map" className="w-4 h-4"/> Map
                    </button>
                </div>
            </div>
            
            {!settings.isMapMode && (
                <div className="space-y-4 mt-4 pt-4 border-t border-black/10">
                    <div>
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Presets</label>
                        <select
                            value={presetExists ? settings.url : ""}
                            onChange={handlePresetChange}
                            className="w-full p-2 bg-white border border-black text-black uppercase text-xs"
                        >
                            <option value="">-- Custom URL --</option>
                            {WEBPAGE_PRESETS.map(preset => (
                                <option key={preset.url} value={preset.url}>
                                    {preset.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Webpage URL</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={currentUrl}
                                onChange={(e) => setCurrentUrl(e.target.value)}
                                onBlur={handleUrlChange}
                                onKeyDown={(e) => e.key === 'Enter' && handleUrlChange()}
                                placeholder="https://example.com"
                                className="flex-grow p-2 bg-white border border-black text-black focus:outline-none focus:ring-1 focus:ring-black font-mono text-sm"
                            />
                        </div>
                    </div>
                    <p className="text-xs text-black/50 font-mono">Note: Not all websites allow being embedded. Look for 'X-Frame-Options' errors in the console.</p>
                </div>
            )}

            {settings.isMapMode && (
                 <MapLocationSearch settings={settings} update={update} />
            )}
        </div>
    );
};

const CustomTextLayerControls: React.FC<{
  settings: CustomTextLayerSettings;
  update: (newSettings: Partial<CustomTextLayerSettings>) => void;
}> = ({ settings, update }) => {
    return (
        <div className="space-y-4 p-3 bg-white degraded-element">
            <div>
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Display Text</label>
                <textarea
                    value={settings.text}
                    onChange={(e) => update({ text: e.target.value })}
                    className="w-full h-24 p-2 bg-white border border-black text-black focus:outline-none focus:ring-1 focus:ring-black resize-y font-mono text-sm"
                    placeholder="Type your text here..."
                />
            </div>
            <div>
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 block degraded-heading">Font Family</label>
                <select
                    value={settings.fontFamily}
                    onChange={(e) => update({ fontFamily: e.target.value as FontFamily })}
                    className="w-full p-2 bg-white border border-black text-black"
                    style={{ fontFamily: `'${settings.fontFamily}', sans-serif`}}
                >
                    {CUSTOM_TEXT_FONTS.map(font => (
                        <option key={font} value={font} style={{ fontFamily: `'${font}', sans-serif`, fontSize: '1rem' }}>
                            {font}
                        </option>
                    ))}
                </select>
            </div>
            <Slider label="Font Size" tooltip="The size of the text." min={10} max={250} step={1} value={settings.fontSize} onChange={(v) => update({ fontSize: v })} />
            <Slider label="Structural Integrity" tooltip="At 1, text is solid. At 0, it dissolves into particles." min={0} max={1} step={0.01} value={settings.structuralIntegrity} onChange={(v) => update({ structuralIntegrity: v })} />
            <Slider label="Gravitational Anomaly" tooltip="Pushes (negative) or pulls (positive) text particles from/to the center. Double-click to reset to 0." min={-1} max={1} step={0.01} value={settings.gravitationalAnomaly} onChange={(v) => update({ gravitationalAnomaly: v })} onDoubleClick={() => update({ gravitationalAnomaly: 0 })} />
            <Slider label="Trails" tooltip="Creates ghosting trails. Lower values mean longer trails." min={0.01} max={1} step={0.01} value={settings.temporalEchoes} onChange={(v) => update({ temporalEchoes: v })} />
            <Slider label="Fluid Dynamics" tooltip="Applies a turbulent flow field to the text particles." min={0} max={1} step={0.01} value={settings.fluidDynamics} onChange={(v) => update({ fluidDynamics: v })} />
             <div className="flex flex-col">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-1 degraded-heading">Color</label>
                <input type="color" value={settings.color} onChange={(e) => update({ color: e.target.value })} className="w-full h-10 p-0 border border-black bg-white" title="Set a color for the text."/>
            </div>
        </div>
    );
};


const LayerControls: React.FC<LayerControlsProps> = ({ layer, onUpdateLayer, onUpdateLayerSettings, globalSettings, audioData, onDvdCornerHit }) => {
  const updateSettings = useCallback(<T extends LayerSettings,>(newSettings: Partial<T>) => {
    onUpdateLayerSettings(layer.id, newSettings);
  }, [layer.id, onUpdateLayerSettings]);
  
  const blendModesToShow = LIMITED_BLEND_MODES;

  return (
    <div className="space-y-4">
        <div>
            <Slider tooltip="Adjust the transparency of this layer." label="Opacity" min={0} max={1} step={0.01} value={layer.opacity} onChange={(v) => onUpdateLayer(layer.id, { opacity: v })} />
        </div>
        
        {layer.type !== LayerType.HTML && (
          <div>
              <Slider 
                  tooltip="The strength of this layer's reaction to audio. At 0, it is disabled." 
                  label="Audio Reactivity" 
                  min={0} max={2} step={0.05} 
                  value={layer.audioReactivity} 
                  onChange={(v) => onUpdateLayer(layer.id, { audioReactivity: v })}
                  audioReactiveValue={globalSettings.audioReactivityEnabled ? layer.audioReactivity * audioData.overall : 0}
              />
          </div>
        )}

        {layer.type !== LayerType.BACKGROUND && layer.type !== LayerType.HTML && (
            <div className="p-3 bg-white degraded-element">
                <label className="uppercase text-xs font-bold text-black/60 tracking-wider mb-2 block degraded-heading">Blend Mode</label>
                <div className="grid grid-cols-4 gap-1">
                    {blendModesToShow.map((mode) => (
                    <button
                        key={mode}
                        onClick={() => onUpdateLayer(layer.id, { blendMode: mode })}
                        title={`Set blend mode to: ${mode}`}
                        className={`py-1 px-2 text-xs font-mono rounded-sm transition-colors duration-150 degraded-element ${
                        layer.blendMode === mode
                            ? 'bg-black text-white'
                            : 'bg-white hover:bg-black/5 text-black'
                        }`}
                    >
                        {mode}
                    </button>
                    ))}
                </div>
            </div>
        )}
        <hr className="border-black/10 my-4" />


      {layer.settings.type === LayerType.BACKGROUND && (
        <BackgroundLayerControls settings={layer.settings as BackgroundLayerSettings} update={updateSettings} />
      )}
      {layer.settings.type === LayerType.IMAGE && (
        <ImageLayerControls settings={layer.settings as ImageLayerSettings} update={updateSettings} />
      )}
      {layer.settings.type === LayerType.USER_VIDEO && (
        <UserVideoLayerControls settings={layer.settings as UserVideoLayerSettings} update={updateSettings} />
      )}
      {layer.settings.type === LayerType.PARTICLE && (
        <ParticleLayerControls settings={layer.settings as ParticleLayerSettings} update={updateSettings} />
      )}
      {layer.settings.type === LayerType.SCRIPT && (
        <ScriptLayerControls settings={layer.settings as ScriptLayerSettings} update={updateSettings} globalSettings={globalSettings} />
      )}
      {layer.settings.type === LayerType.ANT && (
        <LangtonsAntLayerControls 
            settings={layer.settings as LangtonsAntLayerSettings} 
            update={updateSettings}
        />
      )}
      {layer.settings.type === LayerType.DVD && (
        <DvdLayerControls
            settings={layer.settings as DvdLayerSettings}
            update={updateSettings}
            onCornerHit={onDvdCornerHit}
        />
      )}
      {layer.settings.type === LayerType.TEXT && (
        <TextLayerControls settings={layer.settings as TextLayerSettings} update={updateSettings} />
      )}
      {layer.settings.type === LayerType.HTML && (
        <HtmlLayerControls settings={layer.settings as HtmlLayerSettings} update={updateSettings} />
      )}
       {layer.settings.type === LayerType.CUSTOM_TEXT && (
        <CustomTextLayerControls settings={layer.settings as CustomTextLayerSettings} update={updateSettings} />
      )}
    </div>
  );
};

export default LayerControls;
