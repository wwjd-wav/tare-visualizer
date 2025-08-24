import React from 'react';

interface SliderProps {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  tooltip?: string;
  audioReactiveValue?: number; // New prop for visualization, 0-1
  onDoubleClick?: () => void;
}

const Slider: React.FC<SliderProps> = ({ label, min, max, step = 1, value, onChange, tooltip, audioReactiveValue = 0, onDoubleClick }) => {
  const thumbPositionPercent = ((value - min) / (max - min)) * 100;
  
  // The line represents the deviation from the current value.
  const reactiveWidthPx = Math.min(audioReactiveValue * 40, 40); // Max width of 40px

  return (
    <div className="flex flex-col" title={tooltip} onDoubleClick={onDoubleClick}>
      <div className="flex justify-between items-baseline mb-1">
        <label className="uppercase text-xs font-bold text-current/60 tracking-wider">{label}</label>
        <span className="text-sm font-mono text-current/80">{value.toFixed(step < 1 ? 2 : 0)}</span>
      </div>
      <div className="relative flex items-center h-[14px]"> {/* Container to center elements */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="w-full"
        />
        {/* The visualizer element */}
        {audioReactiveValue > 0.01 && (
          <div
            className="absolute h-1 bg-current pointer-events-none rounded-sm"
            style={{
              left: `${thumbPositionPercent}%`,
              width: `${reactiveWidthPx}px`,
              transform: `translateX(-50%)`,
              transition: 'width 50ms linear' // Fast transition for "bouncing" feel
            }}
          ></div>
        )}
      </div>
    </div>
  );
};

export default Slider;