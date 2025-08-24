import React, { useRef, useEffect } from 'react';
import DisintegratingText from './DisintegratingText';

interface StartScreenProps {
  onStart: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;

    // Set initial state
    button.style.filter = 'blur(16px)';
    
    const handleMouseMove = (e: MouseEvent) => {
      const rect = button.getBoundingClientRect();
      const buttonCenterX = rect.left + rect.width / 2;
      const buttonCenterY = rect.top + rect.height / 2;
      const distance = Math.sqrt(
        Math.pow(buttonCenterX - e.clientX, 2) +
        Math.pow(buttonCenterY - e.clientY, 2)
      );
      
      const maxBlur = 16;
      const maxDistance = 250;
      
      const blurFactor = Math.min(1, distance / maxDistance);
      // Use a power curve to make the effect more pronounced when close
      const blurValue = Math.pow(blurFactor, 2) * maxBlur;

      requestAnimationFrame(() => {
        button.style.filter = `blur(${blurValue}px)`;
      });
    };

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-white text-black relative pitched-grid-container">
      {/* This container now holds the grid background, the perspective transform, and all content */}
      <div className="w-full h-full start-screen-grid pitched relative">
        
        {/* Title text: moved down and to the right */}
        <div className="absolute top-[25%] left-1/2" style={{ transform: 'translateX(10%)' }}>
            <DisintegratingText
                text="TARE VISUALIZER"
                font="900 6rem Manrope"
                color="#000000"
                letterSpacing="0.1em"
            />
        </div>

        {/* Start button: moved onto the grid and to the left */}
        <div className="absolute bottom-[35%] left-[25%]">
            <button
              ref={buttonRef}
              onClick={onStart}
              className="blurry-button bg-black text-white font-bold py-3 px-8 text-lg uppercase tracking-widest degraded-element"
            >
              tare
            </button>
        </div>
      </div>
    </div>
  );
};