import { useState, useCallback, useRef, useEffect } from 'react';

const useBpm = (initialBpm: number, onBpmChange: (bpm: number) => void) => {
  const [bpm, setBpm] = useState(initialBpm);
  const tapTimestamps = useRef<number[]>([]);
  const tapTimeout = useRef<number | null>(null);
  
  const setAndUpdateBpm = useCallback((newBpm: number) => {
      const clampedBpm = Math.max(40, Math.min(300, newBpm));
      setBpm(clampedBpm);
      onBpmChange(clampedBpm);
  }, [onBpmChange]);
  
  useEffect(() => {
    // Sync if initialBpm changes from props
    setBpm(initialBpm);
  }, [initialBpm]);

  const tap = useCallback(() => {
    const now = Date.now();
    
    if (tapTimeout.current) {
      clearTimeout(tapTimeout.current);
    }
    tapTimeout.current = window.setTimeout(() => {
      tapTimestamps.current = []; // Reset after 2 seconds of inactivity
    }, 2000);

    tapTimestamps.current.push(now);
    if (tapTimestamps.current.length > 4) {
      tapTimestamps.current.shift();
    }

    if (tapTimestamps.current.length > 1) {
      const intervals = [];
      for (let i = 1; i < tapTimestamps.current.length; i++) {
        intervals.push(tapTimestamps.current[i] - tapTimestamps.current[i - 1]);
      }
      const averageInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      if (averageInterval > 0) {
        setAndUpdateBpm(Math.round(60000 / averageInterval));
      }
    }
  }, [setAndUpdateBpm]);

  return { bpm, tap };
};

export default useBpm;
