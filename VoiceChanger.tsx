import { useState, useRef, useEffect } from "react";
import * as Tone from "tone";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { ArrowLeft, Power, Mic, MicOff, Volume2, Settings, Play, Square } from "lucide-react";
import { Slider } from "@/components/ui/slider";

type VoicePreset = {
  name: string;
  pitch: number;
  gain: number;
  delay: number;
  distortion: number;
};

const VOICE_PRESETS: VoicePreset[] = [
  { name: "BATMAN", pitch: -8, gain: 1.2, delay: 0.02, distortion: 0.3 },
  { name: "INTIMIDATION", pitch: -12, gain: 1.5, delay: 0.05, distortion: 0.5 },
  { name: "DISGUISE", pitch: 8, gain: 0.9, delay: 0, distortion: 0 },
  { name: "ROBOT", pitch: 0, gain: 1.0, delay: 0.1, distortion: 0.8 },
  { name: "DEMON", pitch: -16, gain: 1.3, delay: 0.08, distortion: 0.6 },
  { name: "WHISPER", pitch: 2, gain: 0.5, delay: 0, distortion: 0.1 },
  { name: "MEGAPHONE", pitch: 0, gain: 2.0, delay: 0.03, distortion: 0.4 },
  { name: "GHOST", pitch: -4, gain: 0.7, delay: 0.15, distortion: 0.2 },
];

export default function VoiceChanger() {
  const { shutdown } = useAppContext();
  const [isActive, setIsActive] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<VoicePreset>(VOICE_PRESETS[0]);
  const [customSettings, setCustomSettings] = useState({
    pitch: -8,
    gain: 1.2,
    delay: 0.02,
    distortion: 0.3,
  });
  const [useCustom, setUseCustom] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const micRef = useRef<Tone.UserMedia | null>(null);
  const pitchShiftRef = useRef<Tone.PitchShift | null>(null);
  const distortionRef = useRef<Tone.Distortion | null>(null);
  const gainRef = useRef<Tone.Gain | null>(null);
  const delayRef = useRef<Tone.FeedbackDelay | null>(null);
  const meterRef = useRef<Tone.Meter | null>(null);
  const animationRef = useRef<number>(0);

  const settings = useCustom ? customSettings : selectedPreset;

  const startVoice = async () => {
    try {
      setError(null);
      
      await Tone.start();
      
      const mic = new Tone.UserMedia();
      micRef.current = mic;
      
      const meter = new Tone.Meter();
      meterRef.current = meter;

      const pitchShift = new Tone.PitchShift({
        pitch: settings.pitch,
        windowSize: 0.1,
        delayTime: 0,
        feedback: 0
      });
      pitchShiftRef.current = pitchShift;

      const distortion = new Tone.Distortion(settings.distortion);
      distortionRef.current = distortion;

      const delay = new Tone.FeedbackDelay({
        delayTime: settings.delay,
        feedback: 0.2
      });
      delayRef.current = delay;

      const gain = new Tone.Gain(settings.gain);
      gainRef.current = gain;

      await mic.open();

      mic.connect(meter);
      mic.connect(pitchShift);
      pitchShift.connect(distortion);
      distortion.connect(delay);
      delay.connect(gain);
      gain.toDestination();

      setIsActive(true);
      updateAudioLevel();
    } catch (err) {
      setError("Microphone access denied. Please allow microphone access.");
      console.error(err);
    }
  };

  const stopVoice = () => {
    if (micRef.current) {
      micRef.current.close();
      micRef.current.dispose();
      micRef.current = null;
    }
    if (pitchShiftRef.current) {
      pitchShiftRef.current.dispose();
      pitchShiftRef.current = null;
    }
    if (distortionRef.current) {
      distortionRef.current.dispose();
      distortionRef.current = null;
    }
    if (delayRef.current) {
      delayRef.current.dispose();
      delayRef.current = null;
    }
    if (gainRef.current) {
      gainRef.current.dispose();
      gainRef.current = null;
    }
    if (meterRef.current) {
      meterRef.current.dispose();
      meterRef.current = null;
    }
    cancelAnimationFrame(animationRef.current);
    setIsActive(false);
    setAudioLevel(0);
  };

  const updateAudioLevel = () => {
    if (meterRef.current) {
      const level = meterRef.current.getValue();
      const normalized = typeof level === "number" 
        ? Math.max(0, Math.min(1, (level + 60) / 60))
        : 0;
      setAudioLevel(normalized);
    }
    animationRef.current = requestAnimationFrame(updateAudioLevel);
  };

  useEffect(() => {
    if (pitchShiftRef.current) {
      pitchShiftRef.current.pitch = settings.pitch;
    }
    if (distortionRef.current) {
      distortionRef.current.distortion = settings.distortion;
    }
    if (delayRef.current) {
      delayRef.current.delayTime.value = settings.delay;
    }
    if (gainRef.current) {
      gainRef.current.gain.value = settings.gain;
    }
  }, [settings]);

  useEffect(() => {
    return () => {
      stopVoice();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none" />

      <header className="mb-6 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#d22] flex items-center justify-center bg-black/50">
            <Mic className="w-6 h-6 text-[#d22]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tighter uppercase">
              <GlitchText text="VOICE CHANGER" />
            </h1>
            <p className="text-xs text-[#d22]/60 uppercase tracking-widest">Real-Time Pitch Shifting</p>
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
          <TerminalCard title="Voice Modulator">
            <div className="flex flex-col items-center py-8">
              <div className="relative mb-6">
                <div 
                  className={`w-32 h-32 rounded-full border-4 flex items-center justify-center transition-all ${
                    isActive 
                      ? "border-[#d22] bg-[#d22]/20" 
                      : "border-[#3a0000] bg-[#3a0000]/20"
                  }`}
                  style={{
                    boxShadow: isActive ? `0 0 ${audioLevel * 50}px ${audioLevel * 20}px rgba(221, 34, 34, ${audioLevel * 0.5})` : 'none'
                  }}
                >
                  {isActive ? (
                    <Volume2 className="w-16 h-16 text-[#d22] animate-pulse" />
                  ) : (
                    <MicOff className="w-16 h-16 text-[#d22]/50" />
                  )}
                </div>
                {isActive && (
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-24 h-2 bg-[#3a0000] overflow-hidden">
                    <div 
                      className="h-full bg-[#d22] transition-all"
                      style={{ width: `${audioLevel * 100}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="text-center mb-6">
                <div className="text-2xl font-bold uppercase mb-1">
                  {isActive ? "TRANSMITTING" : "STANDBY"}
                </div>
                <div className="text-sm text-[#d22]/60">
                  Preset: {useCustom ? "CUSTOM" : selectedPreset.name}
                </div>
                <div className="text-xs text-[#d22]/40 mt-1">
                  Pitch: {settings.pitch > 0 ? "+" : ""}{settings.pitch} semitones
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-[#3a0000]/40 border border-[#d22] text-sm text-center">
                  {error}
                </div>
              )}

              <div className="flex gap-4">
                {isActive ? (
                  <Button
                    onClick={stopVoice}
                    className="bg-[#3a0000] border border-[#d22] text-[#d22] px-8"
                    data-testid="button-stop"
                  >
                    <Square className="w-5 h-5 mr-2" />
                    Stop
                  </Button>
                ) : (
                  <Button
                    onClick={startVoice}
                    className="bg-[#d22]/20 border border-[#d22] text-[#d22] px-8"
                    data-testid="button-start"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Activate
                  </Button>
                )}
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Voice Presets">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {VOICE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  onClick={() => {
                    setSelectedPreset(preset);
                    setUseCustom(false);
                  }}
                  className={`p-4 border transition-colors text-center ${
                    !useCustom && selectedPreset.name === preset.name
                      ? "bg-[#d22]/20 border-[#d22]"
                      : "bg-[#3a0000]/20 border-[#3a0000] hover:bg-[#3a0000]/40"
                  }`}
                  data-testid={`preset-${preset.name.toLowerCase()}`}
                >
                  <div className="text-sm font-bold uppercase">{preset.name}</div>
                  <div className="text-[10px] text-[#d22]/50 mt-1">
                    {preset.pitch > 0 ? "+" : ""}{preset.pitch} st
                  </div>
                </button>
              ))}
            </div>
          </TerminalCard>
        </div>

        <div className="space-y-6">
          <TerminalCard title="Custom Settings">
            <div className="space-y-6">
              <Button
                onClick={() => setUseCustom(!useCustom)}
                variant="outline"
                className={`w-full ${useCustom ? "border-[#d22] bg-[#d22]/20" : "border-[#3a0000]"}`}
                data-testid="button-custom-mode"
              >
                <Settings className="w-4 h-4 mr-2" />
                {useCustom ? "Custom Mode Active" : "Enable Custom Mode"}
              </Button>

              <div className="space-y-4">
                <div>
                  <label className="text-xs text-[#d22]/60 uppercase block mb-2">
                    Pitch: {customSettings.pitch > 0 ? "+" : ""}{customSettings.pitch} semitones
                  </label>
                  <Slider
                    value={[customSettings.pitch]}
                    onValueChange={([v]) => setCustomSettings(s => ({ ...s, pitch: v }))}
                    min={-24}
                    max={24}
                    step={1}
                    disabled={!useCustom}
                    className="[&_[role=slider]]:bg-[#d22]"
                    data-testid="slider-pitch"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#d22]/60 uppercase block mb-2">
                    Gain: {customSettings.gain.toFixed(1)}x
                  </label>
                  <Slider
                    value={[customSettings.gain]}
                    onValueChange={([v]) => setCustomSettings(s => ({ ...s, gain: v }))}
                    min={0.1}
                    max={3.0}
                    step={0.1}
                    disabled={!useCustom}
                    className="[&_[role=slider]]:bg-[#d22]"
                    data-testid="slider-gain"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#d22]/60 uppercase block mb-2">
                    Delay: {(customSettings.delay * 1000).toFixed(0)}ms
                  </label>
                  <Slider
                    value={[customSettings.delay]}
                    onValueChange={([v]) => setCustomSettings(s => ({ ...s, delay: v }))}
                    min={0}
                    max={0.5}
                    step={0.01}
                    disabled={!useCustom}
                    className="[&_[role=slider]]:bg-[#d22]"
                    data-testid="slider-delay"
                  />
                </div>

                <div>
                  <label className="text-xs text-[#d22]/60 uppercase block mb-2">
                    Distortion: {(customSettings.distortion * 100).toFixed(0)}%
                  </label>
                  <Slider
                    value={[customSettings.distortion]}
                    onValueChange={([v]) => setCustomSettings(s => ({ ...s, distortion: v }))}
                    min={0}
                    max={1}
                    step={0.05}
                    disabled={!useCustom}
                    className="[&_[role=slider]]:bg-[#d22]"
                    data-testid="slider-distortion"
                  />
                </div>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Usage Notes">
            <div className="space-y-2 text-[10px] text-[#d22]/60">
              <p>Uses Tone.js PitchShift for real-time pitch modulation with your device microphone.</p>
              <p>Pitch is measured in semitones: negative values lower the voice, positive values raise it.</p>
              <p className="text-[#d22]/40">Note: Use headphones to prevent feedback loops.</p>
            </div>
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
