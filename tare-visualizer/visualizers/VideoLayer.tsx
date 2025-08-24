

import React, { useRef, useEffect, useState } from 'react';
import { UserVideoLayerSettings, AudioAnalysisData, GlobalSettings, Layer, LayerType } from '../types';

interface VideoLayerProps {
  layer: Layer;
  audioData: AudioAnalysisData;
  globalSettings: GlobalSettings;
  isBurning: boolean;
}

const VideoLayer: React.FC<VideoLayerProps> = ({ layer, audioData, globalSettings, isBurning }) => {
  if (layer.settings.type !== LayerType.USER_VIDEO) return null;
  const { settings, audioReactivity } = layer;
  const { url } = settings;
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentVideo, setCurrentVideo] = useState<HTMLVideoElement | null>(null);
  const [previousVideo, setPreviousVideo] = useState<HTMLVideoElement | null>(null);
  const currentUrlRef = useRef<string | undefined>(undefined);

  // Effect to handle URL changes and create new video elements
  useEffect(() => {
    if (url === currentUrlRef.current) return;
    currentUrlRef.current = url;
    
    if (!url) {
      if (currentVideo) setPreviousVideo(currentVideo);
      setCurrentVideo(null);
      return;
    }
    
    const videoEl = document.createElement('video');
    videoEl.className = "w-full h-full object-cover absolute top-0 left-0 transition-all duration-300";
    videoEl.src = url;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.loop = true;
    videoEl.playbackRate = settings.speed;
    videoEl.crossOrigin = "anonymous";
    videoEl.style.opacity = '0';
    
    containerRef.current?.appendChild(videoEl);

    const onCanPlay = () => {
      videoEl.play().catch(e => console.error("Video play failed:", e));
      if (currentVideo) setPreviousVideo(currentVideo);
      setCurrentVideo(videoEl);
    };

    videoEl.addEventListener('canplay', onCanPlay, { once: true });
    
    return () => {
      videoEl.removeEventListener('canplay', onCanPlay);
      videoEl.remove();
    }
  }, [url]); // This effect should ONLY depend on URL. Speed/bounce are handled by other effects.

  // Effect to update playback speed and apply motion blur on the current video
  useEffect(() => {
    if (currentVideo) {
        const { speed, zoom, panX, panY } = settings;
        const audioSpeedBoost = globalSettings.audioReactivityEnabled ? audioData.overall * 0.2 * audioReactivity : 0;
        const finalSpeed = speed + audioSpeedBoost;

       if (isBurning) {
            currentVideo.playbackRate = 10;
            currentVideo.style.filter = `saturate(400%) contrast(250%) hue-rotate(-30deg) blur(8px)`;
            currentVideo.style.transform = `scale(1.2) translate(${ (Math.random() - 0.5) * 10}%, ${(Math.random() - 0.5) * 10}%)`;
       } else {
            currentVideo.playbackRate = finalSpeed;
            // Apply motion blur for slow speeds, enhanced by 2x
            const blurAmount = finalSpeed < 0.8 ? Math.max(0, (0.8 - finalSpeed) * 16) : 0;
            currentVideo.style.filter = `blur(${blurAmount}px)`;
            currentVideo.style.transform = `scale(${zoom}) translate(${panX * 50}%, ${panY * 50}%)`;
       }
    }
  }, [settings, currentVideo, isBurning, audioData.overall, globalSettings.audioReactivityEnabled, audioReactivity]);

  // Effect to handle the cross-fade animation
  useEffect(() => {
    if (!currentVideo && !previousVideo) return;
    
    let progress = 0;
    let animationFrameId: number;
    const transitionDurationMs = globalSettings.driftSpeed > 0 ? 1000 / globalSettings.driftSpeed : 1;
    
    const shouldAnimate = (currentVideo && currentVideo.style.opacity !== '1') || previousVideo;
    if (!shouldAnimate) return;

    const animate = () => {
      progress = Math.min(1, progress + 16.67 / transitionDurationMs);

      if (currentVideo) {
        currentVideo.style.opacity = `${progress}`;
      }
      if (previousVideo) {
        previousVideo.style.opacity = `${1 - progress}`;
      }

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        if (previousVideo) {
          previousVideo.remove();
          setPreviousVideo(null);
        }
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [currentVideo, previousVideo, globalSettings.driftSpeed]);

  return <div ref={containerRef} className="w-full h-full relative" />;
};

export default VideoLayer;