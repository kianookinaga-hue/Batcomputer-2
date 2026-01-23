import { useState, useRef, useEffect } from "react";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { ArrowLeft, Power, AudioLines, Mic, MicOff, Activity, Zap, AlertTriangle } from "lucide-react";

export default function AudioAnalyzer() {
  const { shutdown } = useAppContext();
  const [isRecording, setIsRecording] = useState(false);
  const [audioData, setAudioData] = useState<number[]>(new Array(64).fill(0));
  const [stressLevel, setStressLevel] = useState(0);
  const [pitchVariance, setPitchVariance] = useState(0);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [frequencyPeak, setFrequencyPeak] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number>(0);
  const historyRef = useRef<number[][]>([]);

  const startRecording = async () => {
    try {
      setError(null);
      setAnalysisResult(null);
      historyRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      source.connect(analyser);
      setIsRecording(true);
      analyze();
    } catch (err) {
      setError("Microphone access denied. Please allow microphone access.");
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    cancelAnimationFrame(animationRef.current);
    setIsRecording(false);

    performAnalysis();
  };

  const analyze = () => {
    if (!analyserRef.current) return;

    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(dataArray);

    const normalizedData = Array.from(dataArray).map(v => v / 255);
    setAudioData(normalizedData.slice(0, 64));

    historyRef.current.push(normalizedData);
    if (historyRef.current.length > 100) {
      historyRef.current.shift();
    }

    const avgVolume = normalizedData.reduce((a, b) => a + b, 0) / normalizedData.length;
    setVolumeLevel(avgVolume);

    const peakIndex = normalizedData.indexOf(Math.max(...normalizedData));
    const peakFreq = (peakIndex * (audioContextRef.current?.sampleRate || 44100)) / 512;
    setFrequencyPeak(peakFreq);

    if (historyRef.current.length > 10) {
      const recentVolumes = historyRef.current.slice(-20).map(
        arr => arr.reduce((a, b) => a + b, 0) / arr.length
      );
      const variance = calculateVariance(recentVolumes);
      setPitchVariance(Math.min(variance * 100, 1));

      const stress = calculateStress(recentVolumes, variance);
      setStressLevel(stress);
    }

    animationRef.current = requestAnimationFrame(analyze);
  };

  const calculateVariance = (arr: number[]) => {
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    return arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
  };

  const calculateStress = (volumes: number[], variance: number) => {
    const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    const highFreqEnergy = audioData.slice(32).reduce((a, b) => a + b, 0) / 32;
    
    const stressScore = (variance * 0.4 + avgVolume * 0.3 + highFreqEnergy * 0.3);
    return Math.min(Math.max(stressScore, 0), 1);
  };

  const performAnalysis = () => {
    if (historyRef.current.length < 10) {
      setAnalysisResult("Insufficient audio data for analysis. Record for at least 3 seconds.");
      return;
    }

    const avgStress = stressLevel;
    const avgVariance = pitchVariance;

    let result = "";
    if (avgStress > 0.7) {
      result = "HIGH STRESS INDICATORS DETECTED - Subject shows signs of elevated tension, rapid speech patterns, and voice tremors consistent with deception or anxiety.";
    } else if (avgStress > 0.4) {
      result = "MODERATE STRESS DETECTED - Some irregularities in vocal patterns. Subject may be nervous or uncomfortable. Recommend further questioning.";
    } else if (avgVariance > 0.5) {
      result = "IRREGULAR PATTERNS - Voice shows unusual variance which may indicate rehearsed speech or emotional instability.";
    } else {
      result = "BASELINE NORMAL - Voice patterns appear consistent and natural. No significant stress indicators detected.";
    }

    setAnalysisResult(result);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const getStressColor = () => {
    if (stressLevel > 0.7) return "#d22";
    if (stressLevel > 0.4) return "#f7c948";
    return "#4ecdc4";
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none" />

      <header className="mb-6 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#d22] flex items-center justify-center bg-black/50">
            <AudioLines className="w-6 h-6 text-[#d22]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tighter uppercase">
              <GlitchText text="AUDIO ANALYZER" />
            </h1>
            <p className="text-xs text-[#d22]/60 uppercase tracking-widest">Voice Stress Analysis</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="outline" size="sm" className="border-[#3a0000] text-[#d22]/70" data-testid="link-dashboard">
              <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
            </Button>
          </Link>
          <Button variant="outline" size="icon" onClick={shutdown} className="border-[#3a0000] text-[#d22]/70" data-testid="button-shutdown">
            <Power className="w-4 h-4" />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <TerminalCard title="Waveform Analysis">
            <div className="bg-black/50 border border-[#3a0000] p-4 h-48 flex items-end justify-between gap-1">
              {audioData.map((value, i) => (
                <div
                  key={i}
                  className="flex-1 bg-[#d22] transition-all duration-75"
                  style={{ 
                    height: `${value * 100}%`,
                    opacity: 0.3 + value * 0.7
                  }}
                />
              ))}
            </div>
          </TerminalCard>

          <TerminalCard title="Real-Time Metrics">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#3a0000]/20 border border-[#3a0000] p-4">
                <div className="flex items-center gap-2 text-xs text-[#d22]/60 uppercase mb-2">
                  <Activity className="w-3 h-3" />
                  Volume
                </div>
                <div className="text-2xl font-bold">{(volumeLevel * 100).toFixed(0)}%</div>
                <div className="mt-2 h-2 bg-[#3a0000] overflow-hidden">
                  <div className="h-full bg-[#d22] transition-all" style={{ width: `${volumeLevel * 100}%` }} />
                </div>
              </div>

              <div className="bg-[#3a0000]/20 border border-[#3a0000] p-4">
                <div className="flex items-center gap-2 text-xs text-[#d22]/60 uppercase mb-2">
                  <Zap className="w-3 h-3" />
                  Peak Freq
                </div>
                <div className="text-2xl font-bold">{frequencyPeak.toFixed(0)}</div>
                <div className="text-xs text-[#d22]/50">Hz</div>
              </div>

              <div className="bg-[#3a0000]/20 border border-[#3a0000] p-4">
                <div className="flex items-center gap-2 text-xs text-[#d22]/60 uppercase mb-2">
                  <AudioLines className="w-3 h-3" />
                  Variance
                </div>
                <div className="text-2xl font-bold">{(pitchVariance * 100).toFixed(0)}%</div>
                <div className="mt-2 h-2 bg-[#3a0000] overflow-hidden">
                  <div className="h-full bg-[#f7c948] transition-all" style={{ width: `${pitchVariance * 100}%` }} />
                </div>
              </div>

              <div className="bg-[#3a0000]/20 border border-[#3a0000] p-4">
                <div className="flex items-center gap-2 text-xs text-[#d22]/60 uppercase mb-2">
                  <AlertTriangle className="w-3 h-3" />
                  Stress
                </div>
                <div className="text-2xl font-bold" style={{ color: getStressColor() }}>
                  {(stressLevel * 100).toFixed(0)}%
                </div>
                <div className="mt-2 h-2 bg-[#3a0000] overflow-hidden">
                  <div 
                    className="h-full transition-all" 
                    style={{ width: `${stressLevel * 100}%`, backgroundColor: getStressColor() }} 
                  />
                </div>
              </div>
            </div>
          </TerminalCard>

          {analysisResult && (
            <TerminalCard title="Analysis Result" blink>
              <div className={`p-4 border ${
                stressLevel > 0.7 ? "bg-[#d22]/20 border-[#d22]" :
                stressLevel > 0.4 ? "bg-[#f7c948]/20 border-[#f7c948]" :
                "bg-[#4ecdc4]/20 border-[#4ecdc4]"
              }`}>
                <p className="text-sm leading-relaxed">{analysisResult}</p>
              </div>
            </TerminalCard>
          )}
        </div>

        <div className="space-y-6">
          <TerminalCard title="Controls">
            <div className="flex flex-col items-center py-6">
              <div className={`w-24 h-24 rounded-full border-4 flex items-center justify-center mb-4 ${
                isRecording ? "border-[#d22] bg-[#d22]/20 animate-pulse" : "border-[#3a0000] bg-[#3a0000]/20"
              }`}>
                {isRecording ? (
                  <Mic className="w-10 h-10 text-[#d22]" />
                ) : (
                  <MicOff className="w-10 h-10 text-[#d22]/50" />
                )}
              </div>

              <div className="text-center mb-4">
                <div className="text-xl font-bold uppercase">
                  {isRecording ? "RECORDING" : "STANDBY"}
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-[#3a0000]/40 border border-[#d22] text-xs text-center w-full">
                  {error}
                </div>
              )}

              {isRecording ? (
                <Button
                  onClick={stopRecording}
                  className="bg-[#3a0000] border border-[#d22] text-[#d22] px-8"
                  data-testid="button-stop"
                >
                  Stop & Analyze
                </Button>
              ) : (
                <Button
                  onClick={startRecording}
                  className="bg-[#d22]/20 border border-[#d22] text-[#d22] px-8"
                  data-testid="button-start"
                >
                  Start Recording
                </Button>
              )}
            </div>
          </TerminalCard>

          <TerminalCard title="Stress Indicators">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-2 bg-[#4ecdc4]/20 border border-[#4ecdc4]">
                <span className="text-xs uppercase">Low (0-40%)</span>
                <span className="text-xs text-[#4ecdc4]">Normal</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#f7c948]/20 border border-[#f7c948]">
                <span className="text-xs uppercase">Medium (40-70%)</span>
                <span className="text-xs text-[#f7c948]">Elevated</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-[#d22]/20 border border-[#d22]">
                <span className="text-xs uppercase">High (70-100%)</span>
                <span className="text-xs text-[#d22]">Critical</span>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Usage Notes">
            <div className="space-y-2 text-[10px] text-[#d22]/60">
              <p>Uses real microphone input with Web Audio API for frequency and amplitude analysis.</p>
              <p>Stress detection is based on voice tremor patterns, pitch variance, and volume fluctuations.</p>
              <p className="text-[#d22]/40">Disclaimer: This is a simulation tool for entertainment purposes only.</p>
            </div>
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
