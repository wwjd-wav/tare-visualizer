
import { useState, useRef, useCallback, useEffect } from 'react';
import { AudioAnalysisData, GlobalSettings } from '../types';

interface AudioAnalysisSettings {
  gain: number;
  lowMidThreshold: number;
  midHighThreshold: number;
  enabled: boolean;
}

const useAudioAnalysis = (
  settings: AudioAnalysisSettings, 
  onUpdateSettings: (newSettings: Partial<GlobalSettings>) => void
) => {
  const { gain, lowMidThreshold, midHighThreshold, enabled } = settings;
  const [audioData, setAudioData] = useState<Omit<AudioAnalysisData, 'detectedBpm'>>({ low: 0, mid: 0, high: 0, overall: 0, beat: false });
  const [detectedBpm, setDetectedBpm] = useState(120);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const animationFrameId = useRef<number>(0);

  // Beat detection refs
  const beatTimestamps = useRef<number[]>([]);
  const lastBeatTime = useRef(0);
  const beatCooldown = 80; // ms, to handle fast rolls in electronic music
  const beatHistory = useRef(new Array(60).fill(0)); // Store last ~1 second of energy values for dynamic threshold
  const historyIndex = useRef(0);


  const processFrequencies = useCallback(() => {
    if (!analyserRef.current || !dataArrayRef.current || !enabled) {
        if (!enabled) {
            setAudioData({ low: 0, mid: 0, high: 0, overall: 0, beat: false });
        }
        if (enabled) { // restart if it was disabled
             animationFrameId.current = requestAnimationFrame(processFrequencies);
        }
        return;
    };
    
    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    const dataArray = dataArrayRef.current;
    const bufferLength = analyserRef.current.frequencyBinCount;
    
    const currentGain = gain || 1;
    
    // Create a temporary array to apply gain without modifying the original dataArray
    const gainedDataArray = new Uint8Array(bufferLength);
    for (let i = 0; i < bufferLength; i++) {
        gainedDataArray[i] = Math.min(255, dataArray[i] * currentGain);
    }

    // --- VISUAL FREQUENCY BANDS ---
    const lowEnd = Math.floor(bufferLength * lowMidThreshold);
    const midEnd = Math.max(lowEnd + 1, Math.floor(bufferLength * midHighThreshold));
    
    const lowSum = gainedDataArray.slice(0, lowEnd).reduce((a, b) => a + b, 0);
    const midSum = gainedDataArray.slice(lowEnd, midEnd).reduce((a, b) => a + b, 0);
    const highSum = gainedDataArray.slice(midEnd).reduce((a, b) => a + b, 0);
    
    const rawLowForVisuals = lowSum / (lowEnd * 255) || 0;
    const rawMid = midSum / ((midEnd - lowEnd) * 255) || 0;
    const rawHigh = highSum / ((bufferLength - midEnd) * 255) || 0;

    // Boost high and mid bands for better perceptual reactivity for visuals
    const low = rawLowForVisuals;
    const mid = Math.min(1.0, rawMid * 1.5);
    const high = Math.min(1.0, rawHigh * 2.5);
    const overall = (low + mid + high) / 3.0;

    let beat = false;
    const now = Date.now();
    
    // --- BEAT DETECTION LOGIC ---
    // Use a specific frequency range for kick drums common in electronic music (e.g., 60-120Hz)
    const sampleRate = audioContextRef.current?.sampleRate || 44100;
    const kickStartBin = Math.floor(60 * bufferLength / (sampleRate / 2));
    const kickEndBin = Math.floor(120 * bufferLength / (sampleRate / 2));
    const kickSum = gainedDataArray.slice(kickStartBin, kickEndBin + 1).reduce((a, b) => a + b, 0);
    const kickEnergy = kickSum / ((kickEndBin - kickStartBin + 1) * 255) || 0;
    
    const currentHistoryIndex = historyIndex.current;
    const E_avg = beatHistory.current.reduce((a, b) => a + b, 0) / beatHistory.current.length;
    const variance = beatHistory.current.map(e => (e - E_avg) ** 2).reduce((a, b) => a + b, 0) / beatHistory.current.length;
    
    // C is a multiplier for the threshold. Higher for low-variance (compressed) audio.
    const C = -0.0025714 * variance + 1.25; // Lowered constant to increase sensitivity
    const dynamicThreshold = Math.max(0.025, C * E_avg); // Lowered minimum threshold

    if (kickEnergy > dynamicThreshold && (now - lastBeatTime.current) > beatCooldown) {
        beat = true;
        lastBeatTime.current = now;

        // BPM detection logic
        beatTimestamps.current.push(now);
        if (beatTimestamps.current.length > 10) { // Keep last 10 beats
            beatTimestamps.current.shift();
        }
        if (beatTimestamps.current.length > 1) {
            const intervals = [];
            for (let i = 1; i < beatTimestamps.current.length; i++) {
                intervals.push(beatTimestamps.current[i] - beatTimestamps.current[i - 1]);
            }
            const averageInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
            // Interval constraint for BPM between 60 (1000ms) and 240 (250ms)
            if (averageInterval > 250 && averageInterval < 1000) {
                const newBpm = Math.round(60000 / averageInterval);
                // Simple smoothing
                setDetectedBpm(prev => Math.round(prev * 0.9 + newBpm * 0.1));
            }
        }
    }

    // Update energy history buffer with kick energy
    beatHistory.current[currentHistoryIndex] = kickEnergy;
    historyIndex.current = (currentHistoryIndex + 1) % beatHistory.current.length;
    // --- END BEAT DETECTION LOGIC ---

    setAudioData({ low, mid, high, overall: Math.min(1, overall), beat });
    
    animationFrameId.current = requestAnimationFrame(processFrequencies);
  }, [gain, lowMidThreshold, midHighThreshold, enabled]);

  useEffect(() => {
    if(enabled) {
       animationFrameId.current = requestAnimationFrame(processFrequencies);
    } else {
       cancelAnimationFrame(animationFrameId.current);
    }
    return () => cancelAnimationFrame(animationFrameId.current);
  }, [enabled, processFrequencies])


  const startAudio = useCallback(async () => {
    if (audioContextRef.current) return;

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = context;
    
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    // Increase FFT size for more frequency bins, decrease smoothing for faster response.
    analyser.fftSize = 2048; 
    analyser.smoothingTimeConstant = 0.1;
    analyserRef.current = analyser;
    
    source.connect(analyser);
    
    dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
    
    if (enabled) {
        animationFrameId.current = requestAnimationFrame(processFrequencies);
    }
  }, [processFrequencies, enabled]);

  const calibrate = useCallback(() => {
    return new Promise<void>((resolve) => {
        if (!analyserRef.current || !dataArrayRef.current) {
            resolve();
            return;
        };

        const calibrationDuration = 2000; // 2 seconds
        const sampleRate = 100; // ms
        const samples: Uint8Array[] = [];

        const intervalId = setInterval(() => {
            if (analyserRef.current && dataArrayRef.current) {
                const currentSample = new Uint8Array(dataArrayRef.current.length);
                analyserRef.current.getByteFrequencyData(currentSample);
                samples.push(currentSample);
            }
        }, sampleRate);

        setTimeout(() => {
            clearInterval(intervalId);
            if (samples.length === 0) {
                resolve();
                return;
            }

            // --- Calculate new Gain ---
            let maxVal = 0;
            samples.forEach(sample => {
                sample.forEach(val => {
                    if (val > maxVal) maxVal = val;
                });
            });

            const targetMax = 220; // Target peak value (out of 255)
            const newGain = maxVal > 0 ? targetMax / maxVal : 1;

            // --- Calculate new Thresholds ---
            const bufferLength = samples[0].length;
            const avgEnergy = new Array(bufferLength).fill(0);
            samples.forEach(sample => {
                for (let i = 0; i < bufferLength; i++) {
                    avgEnergy[i] += sample[i];
                }
            });
            for (let i = 0; i < bufferLength; i++) {
                avgEnergy[i] /= samples.length;
            }

            const totalEnergy = avgEnergy.reduce((sum, val) => sum + val, 0);
            let cumulativeEnergy = 0;
            let lowMidIndex = Math.floor(bufferLength * 0.25);
            let midHighIndex = Math.floor(bufferLength * 0.60);

            for (let i = 0; i < bufferLength; i++) {
                cumulativeEnergy += avgEnergy[i];
                if (cumulativeEnergy / totalEnergy >= 0.33 && lowMidIndex === Math.floor(bufferLength * 0.25)) {
                    lowMidIndex = i;
                }
                if (cumulativeEnergy / totalEnergy >= 0.66 && midHighIndex === Math.floor(bufferLength * 0.60)) {
                    midHighIndex = i;
                    break;
                }
            }

            const newLowMidThreshold = Math.max(0.05, lowMidIndex / bufferLength);
            const newMidHighThreshold = Math.min(0.95, midHighIndex / bufferLength);

            onUpdateSettings({
                gain: parseFloat(newGain.toFixed(2)),
                lowMidThreshold: parseFloat(newLowMidThreshold.toFixed(2)),
                midHighThreshold: parseFloat(newMidHighThreshold.toFixed(2)),
            });

            resolve();

        }, calibrationDuration);
    });
  }, [onUpdateSettings]);

  const stopAudio = useCallback(() => {
    cancelAnimationFrame(animationFrameId.current);
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    audioContextRef.current = null;
  }, []);

  const fullAudioData: AudioAnalysisData = { ...audioData, detectedBpm };

  return { audioData: fullAudioData, startAudio, stopAudio, calibrate };
};

export default useAudioAnalysis;
