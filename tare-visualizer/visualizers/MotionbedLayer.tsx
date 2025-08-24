import React from 'react';
import { UserVideoLayerSettings, AudioAnalysisData } from '../types';

interface MotionbedLayerProps {
  settings: UserVideoLayerSettings;
  audioData: AudioAnalysisData;
}

const MotionbedLayer: React.FC<MotionbedLayerProps> = ({ settings }) => {
  const { url } = settings;

  if (!url) {
      return null; // Don't render anything if there's no URL
  }

  return (
    <video
      key={url}
      className="w-full h-full object-cover"
      src={url}
      loop={true}
      muted
      autoPlay
      playsInline
      crossOrigin="anonymous"
    />
  );
};

export default MotionbedLayer;
