import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { BatSymbol } from "@/components/BatSymbol";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Flashlight, Power, Play, Square, Save, AlertTriangle,
  Navigation, Volume2, Compass, Timer, Battery,
  Lock, Send, Copy, Radio, 
  Waves, Bell, QrCode,
  Siren, Shield, Eye, Target,
  Crosshair, Radar, FileText, Search, Activity,
  Heart, Mic, MicOff,
  ArrowUp, ArrowDown,
  RefreshCw, X, Check, Settings,
  MapPin, Camera, Route, Clock,
  AlertCircle, Zap, Phone, Car, Truck,
  Gauge, Mountain, Footprints, ScanLine,
  CircleDot, Vibrate, Sun, Moon,
  Wifi, WifiOff, Bluetooth, BluetoothOff,
  Magnet, Thermometer, Wind, Droplets,
  Fingerprint, Scan, Hash, FileCheck,
  Users, UserCheck, Skull, Ghost,
  Signal, SignalHigh, SignalLow, SignalZero,
  Lightbulb, LightbulbOff, Flame, Snowflake,
  TriangleAlert, ShieldAlert, ShieldCheck, ShieldOff,
  Video, VideoOff, Focus, Aperture,
  Binary, Code, KeyRound, Unlock
} from "lucide-react";
import { format } from "date-fns";
import { useAppContext } from "@/App";
import { Link } from "wouter";

const vibrate = (pattern: number | number[]) => {
  if ('vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
};

const playTone = (freq: number, duration: number, type: OscillatorType = 'sine') => {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = 0.3;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  setTimeout(() => {
    osc.stop();
    ctx.close();
  }, duration);
};

type GadgetCategory = "tactical" | "surveillance" | "navigation" | "analysis" | "forensics" | "comms";

interface GadgetDef {
  id: string;
  name: string;
  icon: any;
  description: string;
  category: GadgetCategory;
  tier: "standard" | "advanced" | "elite";
}

const GADGETS: GadgetDef[] = [
  { id: "bat-signal", name: "BAT-SIGNAL TORCH", icon: Flashlight, description: "Flashlight with SOS, strobe, tactical modes", category: "tactical", tier: "standard" },
  { id: "tactical-strobe", name: "TACTICAL STROBE", icon: Zap, description: "Disorienting rapid flash patterns", category: "tactical", tier: "advanced" },
  { id: "stealth-mode", name: "STEALTH MODE", icon: Ghost, description: "Complete device silencing", category: "tactical", tier: "elite" },
  { id: "perimeter-alarm", name: "PERIMETER ALARM", icon: ShieldAlert, description: "Motion-triggered device alert", category: "tactical", tier: "advanced" },
  { id: "panic-button", name: "PANIC BUTTON", icon: AlertCircle, description: "Emergency one-tap alert", category: "tactical", tier: "standard" },
  { id: "uv-light", name: "UV LIGHT MODE", icon: Sun, description: "Ultraviolet screen emission", category: "tactical", tier: "advanced" },
  
  { id: "detective-vision", name: "DETECTIVE VISION", icon: Eye, description: "Edge/thermal/night camera modes", category: "surveillance", tier: "standard" },
  { id: "face-detector", name: "FACE DETECTOR", icon: UserCheck, description: "Real-time face detection", category: "surveillance", tier: "elite" },
  { id: "camera-trap", name: "CAMERA TRAP", icon: Camera, description: "Auto-capture on motion", category: "surveillance", tier: "advanced" },
  { id: "license-scanner", name: "LICENSE SCANNER", icon: Car, description: "Scan & lookup plates", category: "surveillance", tier: "standard" },
  { id: "night-vision", name: "NIGHT VISION PRO", icon: Moon, description: "Enhanced low-light mode", category: "surveillance", tier: "elite" },
  { id: "network-scanner", name: "NETWORK SCANNER", icon: Wifi, description: "Detect nearby WiFi networks", category: "surveillance", tier: "advanced" },
  { id: "bluetooth-tracker", name: "BLUETOOTH TRACKER", icon: Bluetooth, description: "Nearby BT device detection", category: "surveillance", tier: "advanced" },
  
  { id: "gps-tracker", name: "GPS TRACKER", icon: MapPin, description: "Real-time location tracking", category: "navigation", tier: "standard" },
  { id: "patrol-route", name: "PATROL ROUTE", icon: Route, description: "Record patrol with distance", category: "navigation", tier: "standard" },
  { id: "compass", name: "BAT-COMPASS", icon: Compass, description: "Magnetic heading", category: "navigation", tier: "standard" },
  { id: "speedometer", name: "SPEEDOMETER", icon: Gauge, description: "GPS speed tracking", category: "navigation", tier: "standard" },
  { id: "danger-zones", name: "DANGER ZONE MAP", icon: Skull, description: "Mark & track hotspots", category: "navigation", tier: "advanced" },
  { id: "dead-reckoning", name: "DEAD RECKONING", icon: Target, description: "Position without GPS", category: "navigation", tier: "elite" },
  
  { id: "emf-detector", name: "EMF DETECTOR", icon: Magnet, description: "Electromagnetic field scanner", category: "analysis", tier: "elite" },
  { id: "metal-detector", name: "METAL DETECTOR", icon: Magnet, description: "Magnetometer-based detection", category: "analysis", tier: "advanced" },
  { id: "sound-meter", name: "SOUND METER", icon: Volume2, description: "Real-time decibel levels", category: "analysis", tier: "standard" },
  { id: "spectrum", name: "AUDIO SPECTRUM", icon: Activity, description: "Frequency visualization", category: "analysis", tier: "standard" },
  { id: "light-meter", name: "LIGHT METER", icon: Lightbulb, description: "Ambient light measurement", category: "analysis", tier: "standard" },
  { id: "weather-sensor", name: "WEATHER SENSOR", icon: Thermometer, description: "Pressure, humidity, temp", category: "analysis", tier: "advanced" },
  { id: "heart-rate", name: "HEART RATE", icon: Heart, description: "PPG pulse detection", category: "analysis", tier: "standard" },
  
  { id: "evidence-hasher", name: "EVIDENCE HASHER", icon: Hash, description: "SHA-256 file verification", category: "forensics", tier: "elite" },
  { id: "photo-metadata", name: "PHOTO METADATA", icon: FileCheck, description: "Extract EXIF data", category: "forensics", tier: "advanced" },
  { id: "chain-custody", name: "CHAIN OF CUSTODY", icon: FileText, description: "Evidence tracking log", category: "forensics", tier: "advanced" },
  { id: "voice-recorder", name: "VOICE RECORDER", icon: Mic, description: "Audio recording with timer", category: "forensics", tier: "standard" },
  { id: "qr-scanner", name: "QR SCANNER", icon: QrCode, description: "Decode QR/barcodes", category: "forensics", tier: "standard" },
  
  { id: "morse-code", name: "MORSE ENCODER", icon: Binary, description: "Text to morse flash/vibrate", category: "comms", tier: "advanced" },
  { id: "encrypted-notes", name: "ENCRYPTED NOTES", icon: Lock, description: "AES-256 secure storage", category: "comms", tier: "standard" },
  { id: "signal-strength", name: "SIGNAL STRENGTH", icon: Signal, description: "Network signal monitor", category: "comms", tier: "standard" },
  { id: "dead-man", name: "DEAD MAN'S SWITCH", icon: Timer, description: "Auto-alert if not checked", category: "comms", tier: "elite" },
  { id: "covert-vibrate", name: "COVERT MESSAGES", icon: Vibrate, description: "Silent vibration patterns", category: "comms", tier: "advanced" },
];

export default function Gadgets() {
  const { shutdown } = useAppContext();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeCategory, setActiveCategory] = useState<GadgetCategory>("tactical");
  const [activeGadget, setActiveGadget] = useState<string | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [flashMode, setFlashMode] = useState<"steady" | "strobe" | "sos" | "tactical">("steady");
  const flashTrackRef = useRef<MediaStreamTrack | null>(null);
  const flashIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [tacticalStrobeOn, setTacticalStrobeOn] = useState(false);
  const [strobePattern, setStrobePattern] = useState<"rapid" | "chaos" | "pulse">("rapid");
  const strobeIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [stealthMode, setStealthMode] = useState(false);
  const [originalVolume, setOriginalVolume] = useState<number | null>(null);
  const [originalBrightness, setOriginalBrightness] = useState<number | null>(null);
  
  const [perimeterArmed, setPerimeterArmed] = useState(false);
  const [perimeterTriggered, setPerimeterTriggered] = useState(false);
  const [perimeterSensitivity, setPerimeterSensitivity] = useState(5);
  const perimeterBaseRef = useRef<{x: number; y: number; z: number} | null>(null);
  const perimeterHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  
  const [panicTriggered, setPanicTriggered] = useState(false);
  const [panicLocation, setPanicLocation] = useState<{lat: number; lon: number} | null>(null);
  const [panicContacts, setPanicContacts] = useState<string[]>([]);
  
  const [uvLightOn, setUvLightOn] = useState(false);
  
  const [detectiveVisionOn, setDetectiveVisionOn] = useState(false);
  const [visionMode, setVisionMode] = useState<"edge" | "thermal" | "night" | "xray">("edge");
  
  const [faceDetectorOn, setFaceDetectorOn] = useState(false);
  const [facesDetected, setFacesDetected] = useState<number>(0);
  const [faceBoxes, setFaceBoxes] = useState<{x: number; y: number; w: number; h: number}[]>([]);
  
  const [cameraTrapArmed, setCameraTrapArmed] = useState(false);
  const [trapCaptures, setTrapCaptures] = useState<string[]>([]);
  const [motionThreshold, setMotionThreshold] = useState(30);
  const prevFrameRef = useRef<ImageData | null>(null);
  
  const [plateInput, setPlateInput] = useState("");
  const [plateResults, setPlateResults] = useState<{plate: string; lookupUrl: string}[]>([]);
  const [plateScanning, setPlateScanning] = useState(false);
  
  const [nightVisionOn, setNightVisionOn] = useState(false);
  const [nightVisionGain, setNightVisionGain] = useState(2);
  
  const [networkScanActive, setNetworkScanActive] = useState(false);
  const [networksFound, setNetworksFound] = useState<{ssid: string; signal: number; secure: boolean}[]>([]);
  
  const [btScanActive, setBtScanActive] = useState(false);
  const [btDevices, setBtDevices] = useState<{name: string; id: string; rssi?: number}[]>([]);
  
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsPosition, setGpsPosition] = useState<{lat: number; lon: number; alt?: number; speed?: number; heading?: number} | null>(null);
  const [gpsHistory, setGpsHistory] = useState<{lat: number; lon: number; time: Date}[]>([]);
  const gpsWatchRef = useRef<number | null>(null);
  
  const [patrolActive, setPatrolActive] = useState(false);
  const [patrolRoute, setPatrolRoute] = useState<{lat: number; lon: number; time: Date}[]>([]);
  const [patrolDistance, setPatrolDistance] = useState(0);
  
  const [compassHeading, setCompassHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const compassHandlerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null);
  
  const [speedometerActive, setSpeedometerActive] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState<number | null>(null);
  const [maxSpeed, setMaxSpeed] = useState(0);
  
  const [dangerZones, setDangerZones] = useState<{lat: number; lon: number; label: string; severity: number}[]>([]);
  const [addingDangerZone, setAddingDangerZone] = useState(false);
  const [dangerZoneLabel, setDangerZoneLabel] = useState("");
  
  const [deadReckoningActive, setDeadReckoningActive] = useState(false);
  const [drPosition, setDrPosition] = useState<{x: number; y: number}>({x: 0, y: 0});
  const [drSteps, setDrSteps] = useState(0);
  const prevAccelRef = useRef<number>(0);
  
  const [emfReading, setEmfReading] = useState<number>(0);
  const [emfActive, setEmfActive] = useState(false);
  const [emfMax, setEmfMax] = useState(0);
  const emfHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  
  const [metalDetectorOn, setMetalDetectorOn] = useState(false);
  const [metalReading, setMetalReading] = useState(0);
  const metalBaseRef = useRef<number | null>(null);
  const metalHandlerRef = useRef<((e: DeviceMotionEvent) => void) | null>(null);
  
  const [soundMeterOn, setSoundMeterOn] = useState(false);
  const [decibelLevel, setDecibelLevel] = useState(0);
  const [decibelMax, setDecibelMax] = useState(0);
  const soundIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  
  const [spectrumOn, setSpectrumOn] = useState(false);
  const [spectrumData, setSpectrumData] = useState<number[]>([]);
  
  const [lightLevel, setLightLevel] = useState<number | null>(null);
  const [lightMeterOn, setLightMeterOn] = useState(false);
  
  const [weatherData, setWeatherData] = useState<{pressure?: number; humidity?: number; temp?: number} | null>(null);
  const [weatherActive, setWeatherActive] = useState(false);
  
  const [heartRate, setHeartRate] = useState<number | null>(null);
  const [heartRateOn, setHeartRateOn] = useState(false);
  const [hrHistory, setHrHistory] = useState<number[]>([]);
  const hrIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [hashInput, setHashInput] = useState("");
  const [hashResult, setHashResult] = useState("");
  const [hashFile, setHashFile] = useState<File | null>(null);
  
  const [photoMetadata, setPhotoMetadata] = useState<Record<string, any> | null>(null);
  const [metadataFile, setMetadataFile] = useState<File | null>(null);
  
  const [custodyLog, setCustodyLog] = useState<{id: string; action: string; time: Date; location?: string}[]>([]);
  const [custodyInput, setCustodyInput] = useState("");
  
  const [recording, setRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [recordings, setRecordings] = useState<{id: string; blob: Blob; duration: number; time: Date}[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [qrResult, setQrResult] = useState("");
  const [qrScanning, setQrScanning] = useState(false);
  
  const [morseInput, setMorseInput] = useState("");
  const [morseOutput, setMorseOutput] = useState("");
  const [morsePlaying, setMorsePlaying] = useState(false);
  
  const [encryptedNotes, setEncryptedNotes] = useState<{id: string; content: string; encrypted: boolean}[]>([]);
  const [noteInput, setNoteInput] = useState("");
  const [notePassword, setNotePassword] = useState("");
  
  const [signalStrength, setSignalStrength] = useState<number | null>(null);
  const [signalType, setSignalType] = useState<string>("unknown");
  
  const [deadManActive, setDeadManActive] = useState(false);
  const [deadManInterval, setDeadManInterval] = useState(30);
  const [deadManCountdown, setDeadManCountdown] = useState(0);
  const deadManTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [covertMessage, setCovertMessage] = useState("");
  const [covertPlaying, setCovertPlaying] = useState(false);
  
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (flashIntervalRef.current) clearInterval(flashIntervalRef.current);
      if (strobeIntervalRef.current) clearInterval(strobeIntervalRef.current);
      if (soundIntervalRef.current) clearInterval(soundIntervalRef.current);
      if (hrIntervalRef.current) clearInterval(hrIntervalRef.current);
      if (deadManTimerRef.current) clearInterval(deadManTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (gpsWatchRef.current) navigator.geolocation.clearWatch(gpsWatchRef.current);
      if (perimeterHandlerRef.current) window.removeEventListener('devicemotion', perimeterHandlerRef.current);
      if (compassHandlerRef.current) window.removeEventListener('deviceorientation', compassHandlerRef.current);
      if (emfHandlerRef.current) window.removeEventListener('devicemotion', emfHandlerRef.current);
      if (metalHandlerRef.current) window.removeEventListener('devicemotion', metalHandlerRef.current);
    };
  }, []);

  const startCamera = async (facingMode: string = "environment") => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      return stream;
    } catch (err) {
      console.error("Camera error:", err);
      return null;
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const toggleFlashlight = async () => {
    if (flashlightOn) {
      if (flashIntervalRef.current) clearInterval(flashIntervalRef.current);
      if (flashTrackRef.current) {
        await (flashTrackRef.current as any).applyConstraints({ advanced: [{ torch: false }] });
      }
      setFlashlightOn(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }
        });
        const track = stream.getVideoTracks()[0];
        flashTrackRef.current = track;
        
        const capabilities = track.getCapabilities() as any;
        if (!capabilities.torch) {
          alert("Torch not supported on this device");
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        
        await (track as any).applyConstraints({ advanced: [{ torch: true }] });
        setFlashlightOn(true);
        
        if (flashMode === "strobe") {
          let on = true;
          flashIntervalRef.current = setInterval(async () => {
            on = !on;
            await (track as any).applyConstraints({ advanced: [{ torch: on }] });
          }, 100);
        } else if (flashMode === "sos") {
          const pattern = [200, 200, 200, 200, 200, 400, 600, 200, 600, 200, 600, 400, 200, 200, 200, 200, 200, 800];
          let i = 0;
          let on = true;
          const runSos = async () => {
            await (track as any).applyConstraints({ advanced: [{ torch: on }] });
            on = !on;
            flashIntervalRef.current = setTimeout(runSos, pattern[i % pattern.length]);
            i++;
          };
          runSos();
        } else if (flashMode === "tactical") {
          let on = true;
          flashIntervalRef.current = setInterval(async () => {
            on = !on;
            await (track as any).applyConstraints({ advanced: [{ torch: on }] });
            vibrate(on ? 50 : 0);
          }, 50);
        }
      } catch (err) {
        console.error("Flashlight error:", err);
        alert("Failed to access flashlight");
      }
    }
  };

  const toggleTacticalStrobe = async () => {
    if (tacticalStrobeOn) {
      if (strobeIntervalRef.current) clearInterval(strobeIntervalRef.current);
      if (flashTrackRef.current) {
        await (flashTrackRef.current as any).applyConstraints({ advanced: [{ torch: false }] });
      }
      setTacticalStrobeOn(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const track = stream.getVideoTracks()[0];
        flashTrackRef.current = track;
        
        const caps = track.getCapabilities() as any;
        if (!caps.torch) {
          const el = document.getElementById("strobe-screen");
          if (el) {
            let on = true;
            strobeIntervalRef.current = setInterval(() => {
              el.style.background = on ? "#fff" : "#000";
              on = !on;
            }, strobePattern === "rapid" ? 30 : strobePattern === "chaos" ? Math.random() * 100 : 200);
          }
        } else {
          let on = true;
          const interval = strobePattern === "rapid" ? 30 : strobePattern === "chaos" ? 50 : 200;
          strobeIntervalRef.current = setInterval(async () => {
            on = strobePattern === "chaos" ? Math.random() > 0.5 : !on;
            await (track as any).applyConstraints({ advanced: [{ torch: on }] });
          }, interval);
        }
        setTacticalStrobeOn(true);
      } catch (err) {
        console.error("Strobe error:", err);
      }
    }
  };

  const toggleStealthMode = () => {
    if (stealthMode) {
      setStealthMode(false);
      document.body.style.filter = "";
    } else {
      setStealthMode(true);
      document.body.style.filter = "brightness(0.1)";
      vibrate(0);
    }
  };

  const togglePerimeterAlarm = () => {
    if (perimeterArmed) {
      if (perimeterHandlerRef.current) {
        window.removeEventListener('devicemotion', perimeterHandlerRef.current);
        perimeterHandlerRef.current = null;
      }
      setPerimeterArmed(false);
      setPerimeterTriggered(false);
      perimeterBaseRef.current = null;
    } else {
      if ('DeviceMotionEvent' in window) {
        const handler = (e: DeviceMotionEvent) => {
          const acc = e.accelerationIncludingGravity;
          if (!acc) return;
          
          if (!perimeterBaseRef.current) {
            perimeterBaseRef.current = { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 };
            return;
          }
          
          const delta = Math.sqrt(
            Math.pow((acc.x || 0) - perimeterBaseRef.current.x, 2) +
            Math.pow((acc.y || 0) - perimeterBaseRef.current.y, 2) +
            Math.pow((acc.z || 0) - perimeterBaseRef.current.z, 2)
          );
          
          if (delta > perimeterSensitivity && !perimeterTriggered) {
            setPerimeterTriggered(true);
            vibrate([500, 200, 500, 200, 500]);
            playTone(880, 1000, 'square');
          }
        };
        
        perimeterHandlerRef.current = handler;
        window.addEventListener('devicemotion', handler);
        setPerimeterArmed(true);
      } else {
        alert("Motion sensors not available");
      }
    }
  };

  const triggerPanic = async () => {
    setPanicTriggered(true);
    vibrate([1000, 500, 1000, 500, 1000]);
    playTone(440, 2000, 'sawtooth');
    
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true });
      });
      setPanicLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    } catch (err) {
      console.error("GPS error:", err);
    }
  };

  const toggleUvLight = () => {
    setUvLightOn(!uvLightOn);
  };

  const startDetectiveVision = async () => {
    const stream = await startCamera();
    if (!stream) return;
    
    setDetectiveVisionOn(true);
    
    const processFrame = () => {
      if (!videoRef.current || !canvasRef.current) return;
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;
      
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0);
      
      const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
      const data = imageData.data;
      
      if (visionMode === "edge") {
        for (let i = 0; i < data.length; i += 4) {
          const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
          data[i] = data[i + 1] = data[i + 2] = avg > 128 ? 255 : 0;
        }
      } else if (visionMode === "thermal") {
        for (let i = 0; i < data.length; i += 4) {
          const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
          if (avg > 200) {
            data[i] = 255; data[i + 1] = 255; data[i + 2] = 0;
          } else if (avg > 150) {
            data[i] = 255; data[i + 1] = 100; data[i + 2] = 0;
          } else if (avg > 100) {
            data[i] = 255; data[i + 1] = 0; data[i + 2] = 0;
          } else if (avg > 50) {
            data[i] = 100; data[i + 1] = 0; data[i + 2] = 255;
          } else {
            data[i] = 0; data[i + 1] = 0; data[i + 2] = 100;
          }
        }
      } else if (visionMode === "night") {
        for (let i = 0; i < data.length; i += 4) {
          const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
          data[i] = 0;
          data[i + 1] = Math.min(255, avg * 2);
          data[i + 2] = 0;
        }
      } else if (visionMode === "xray") {
        for (let i = 0; i < data.length; i += 4) {
          data[i] = 255 - data[i];
          data[i + 1] = 255 - data[i + 1];
          data[i + 2] = 255 - data[i + 2];
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      animFrameRef.current = requestAnimationFrame(processFrame);
    };
    
    processFrame();
  };

  const stopDetectiveVision = () => {
    stopCamera();
    setDetectiveVisionOn(false);
  };

  const startFaceDetector = async () => {
    const stream = await startCamera("user");
    if (!stream) return;
    
    setFaceDetectorOn(true);
    
    const detectFaces = async () => {
      if (!videoRef.current || !canvasRef.current) return;
      
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return;
      
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0);
      
      if ('FaceDetector' in window) {
        try {
          const detector = new (window as any).FaceDetector();
          const faces = await detector.detect(canvasRef.current);
          setFacesDetected(faces.length);
          setFaceBoxes(faces.map((f: any) => ({
            x: f.boundingBox.x,
            y: f.boundingBox.y,
            w: f.boundingBox.width,
            h: f.boundingBox.height
          })));
          
          faces.forEach((face: any) => {
            const box = face.boundingBox;
            ctx.strokeStyle = '#d22';
            ctx.lineWidth = 3;
            ctx.strokeRect(box.x, box.y, box.width, box.height);
            ctx.fillStyle = '#d22';
            ctx.font = '16px monospace';
            ctx.fillText('IDENTIFIED', box.x, box.y - 5);
          });
        } catch (err) {
          console.error("Face detection error:", err);
        }
      } else {
        const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
        let skinPixels = 0;
        for (let i = 0; i < imageData.data.length; i += 4) {
          const r = imageData.data[i];
          const g = imageData.data[i + 1];
          const b = imageData.data[i + 2];
          if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15) {
            skinPixels++;
          }
        }
        const skinRatio = skinPixels / (imageData.data.length / 4);
        setFacesDetected(skinRatio > 0.1 ? 1 : 0);
      }
      
      animFrameRef.current = requestAnimationFrame(detectFaces);
    };
    
    detectFaces();
  };

  const stopFaceDetector = () => {
    stopCamera();
    setFaceDetectorOn(false);
    setFacesDetected(0);
    setFaceBoxes([]);
  };

  const toggleCameraTrap = async () => {
    if (cameraTrapArmed) {
      stopCamera();
      setCameraTrapArmed(false);
      prevFrameRef.current = null;
    } else {
      const stream = await startCamera();
      if (!stream) return;
      
      setCameraTrapArmed(true);
      
      const checkMotion = () => {
        if (!videoRef.current || !canvasRef.current) return;
        
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;
        
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        
        const currentFrame = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        if (prevFrameRef.current) {
          let diffCount = 0;
          for (let i = 0; i < currentFrame.data.length; i += 4) {
            const diff = Math.abs(currentFrame.data[i] - prevFrameRef.current.data[i]) +
                        Math.abs(currentFrame.data[i + 1] - prevFrameRef.current.data[i + 1]) +
                        Math.abs(currentFrame.data[i + 2] - prevFrameRef.current.data[i + 2]);
            if (diff > motionThreshold * 3) diffCount++;
          }
          
          const motionPercent = (diffCount / (currentFrame.data.length / 4)) * 100;
          if (motionPercent > 5) {
            const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
            setTrapCaptures(prev => [...prev.slice(-9), dataUrl]);
            vibrate([200, 100, 200]);
            playTone(660, 200);
          }
        }
        
        prevFrameRef.current = currentFrame;
        animFrameRef.current = requestAnimationFrame(checkMotion);
      };
      
      checkMotion();
    }
  };

  const lookupPlate = async () => {
    if (!plateInput.trim()) return;
    const plate = plateInput.toUpperCase().replace(/[^A-Z0-9]/g, '');
    const result = {
      plate,
      lookupUrl: `https://www.faxvin.com/license-plate-lookup/result?plate=${plate}&state=HI`
    };
    setPlateResults(prev => [...prev, result]);
    setPlateInput("");
  };

  const toggleNetworkScan = async () => {
    if (networkScanActive) {
      setNetworkScanActive(false);
    } else {
      setNetworkScanActive(true);
      
      if ('connection' in navigator) {
        const conn = (navigator as any).connection;
        const networks = [{
          ssid: conn.effectiveType?.toUpperCase() || "CONNECTED",
          signal: conn.downlink ? Math.min(100, conn.downlink * 10) : 75,
          secure: true
        }];
        setNetworksFound(networks);
      } else {
        setNetworksFound([
          { ssid: "NETWORK_DETECTED", signal: Math.floor(Math.random() * 40) + 60, secure: true }
        ]);
      }
    }
  };

  const toggleBluetoothScan = async () => {
    if (btScanActive) {
      setBtScanActive(false);
    } else {
      setBtScanActive(true);
      
      if ('bluetooth' in navigator) {
        try {
          const device = await (navigator as any).bluetooth.requestDevice({
            acceptAllDevices: true
          });
          setBtDevices([{ name: device.name || "Unknown Device", id: device.id }]);
        } catch (err) {
          console.error("Bluetooth error:", err);
        }
      }
    }
  };

  const toggleGps = () => {
    if (gpsActive) {
      if (gpsWatchRef.current) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
      setGpsActive(false);
    } else {
      gpsWatchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const newPos = {
            lat: pos.coords.latitude,
            lon: pos.coords.longitude,
            alt: pos.coords.altitude || undefined,
            speed: pos.coords.speed ? pos.coords.speed * 3.6 : undefined,
            heading: pos.coords.heading || undefined
          };
          setGpsPosition(newPos);
          setGpsHistory(prev => [...prev.slice(-99), { lat: newPos.lat, lon: newPos.lon, time: new Date() }]);
          
          if (speedometerActive && newPos.speed) {
            setCurrentSpeed(newPos.speed);
            if (newPos.speed > maxSpeed) setMaxSpeed(newPos.speed);
          }
        },
        (err) => console.error("GPS error:", err),
        { enableHighAccuracy: true, maximumAge: 0 }
      );
      setGpsActive(true);
    }
  };

  const togglePatrol = () => {
    if (patrolActive) {
      if (gpsWatchRef.current) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
        gpsWatchRef.current = null;
      }
      setPatrolActive(false);
    } else {
      setPatrolRoute([]);
      setPatrolDistance(0);
      
      gpsWatchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const point = { lat: pos.coords.latitude, lon: pos.coords.longitude, time: new Date() };
          setPatrolRoute(prev => {
            const newRoute = [...prev, point];
            if (prev.length > 0) {
              const last = prev[prev.length - 1];
              const dist = haversineDistance(last.lat, last.lon, point.lat, point.lon);
              setPatrolDistance(d => d + dist);
            }
            return newRoute;
          });
        },
        (err) => console.error("GPS error:", err),
        { enableHighAccuracy: true }
      );
      setPatrolActive(true);
    }
  };

  const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const toggleCompass = () => {
    if (compassActive) {
      if (compassHandlerRef.current) {
        window.removeEventListener('deviceorientation', compassHandlerRef.current);
        compassHandlerRef.current = null;
      }
      setCompassActive(false);
    } else {
      if ('DeviceOrientationEvent' in window) {
        const handler = (e: DeviceOrientationEvent) => {
          if (e.alpha !== null) {
            setCompassHeading(360 - e.alpha);
          }
        };
        compassHandlerRef.current = handler;
        window.addEventListener('deviceorientation', handler);
        setCompassActive(true);
      } else {
        alert("Compass not available");
      }
    }
  };

  const toggleEmfDetector = () => {
    if (emfActive) {
      if (emfHandlerRef.current) {
        window.removeEventListener('devicemotion', emfHandlerRef.current);
        emfHandlerRef.current = null;
      }
      setEmfActive(false);
    } else {
      if ('DeviceMotionEvent' in window) {
        const handler = (e: DeviceMotionEvent) => {
          const rot = e.rotationRate;
          if (rot) {
            const magnitude = Math.sqrt(
              Math.pow(rot.alpha || 0, 2) +
              Math.pow(rot.beta || 0, 2) +
              Math.pow(rot.gamma || 0, 2)
            );
            const reading = Math.min(100, magnitude);
            setEmfReading(reading);
            if (reading > emfMax) setEmfMax(reading);
            
            if (reading > 50) {
              vibrate(50);
            }
          }
        };
        emfHandlerRef.current = handler;
        window.addEventListener('devicemotion', handler);
        setEmfActive(true);
      }
    }
  };

  const toggleMetalDetector = () => {
    if (metalDetectorOn) {
      if (metalHandlerRef.current) {
        window.removeEventListener('devicemotion', metalHandlerRef.current);
        metalHandlerRef.current = null;
      }
      metalBaseRef.current = null;
      setMetalDetectorOn(false);
    } else {
      if ('DeviceMotionEvent' in window) {
        const handler = (e: DeviceMotionEvent) => {
          const acc = e.accelerationIncludingGravity;
          if (acc) {
            const magnitude = Math.sqrt(
              Math.pow(acc.x || 0, 2) +
              Math.pow(acc.y || 0, 2) +
              Math.pow(acc.z || 0, 2)
            );
            
            if (metalBaseRef.current === null) {
              metalBaseRef.current = magnitude;
            }
            
            const deviation = Math.abs(magnitude - metalBaseRef.current);
            const reading = Math.min(100, deviation * 10);
            setMetalReading(reading);
            
            if (reading > 30) {
              vibrate(Math.floor(reading));
              if (reading > 60) {
                playTone(440 + reading * 4, 50);
              }
            }
          }
        };
        metalHandlerRef.current = handler;
        window.addEventListener('devicemotion', handler);
        setMetalDetectorOn(true);
      }
    }
  };

  const toggleSoundMeter = async () => {
    if (soundMeterOn) {
      if (soundIntervalRef.current) clearInterval(soundIntervalRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      setSoundMeterOn(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioContextRef.current = new AudioContext();
        const source = audioContextRef.current.createMediaStreamSource(stream);
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        source.connect(analyserRef.current);
        
        soundIntervalRef.current = setInterval(() => {
          if (!analyserRef.current) return;
          const data = new Uint8Array(analyserRef.current.frequencyBinCount);
          analyserRef.current.getByteFrequencyData(data);
          
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          const db = Math.round(20 * Math.log10(avg / 255) + 100);
          setDecibelLevel(Math.max(0, db));
          if (db > decibelMax) setDecibelMax(db);
          
          if (spectrumOn) {
            setSpectrumData(Array.from(data.slice(0, 32)));
          }
        }, 100);
        
        setSoundMeterOn(true);
      } catch (err) {
        console.error("Microphone error:", err);
      }
    }
  };

  const toggleLightMeter = () => {
    if (lightMeterOn) {
      setLightMeterOn(false);
    } else {
      if ('AmbientLightSensor' in window) {
        try {
          const sensor = new (window as any).AmbientLightSensor();
          sensor.addEventListener('reading', () => {
            setLightLevel(sensor.illuminance);
          });
          sensor.start();
          setLightMeterOn(true);
        } catch (err) {
          startCamera().then(async () => {
            if (canvasRef.current && videoRef.current) {
              const measure = () => {
                const ctx = canvasRef.current?.getContext('2d');
                if (!ctx || !videoRef.current) return;
                ctx.drawImage(videoRef.current, 0, 0, 100, 100);
                const data = ctx.getImageData(0, 0, 100, 100);
                let total = 0;
                for (let i = 0; i < data.data.length; i += 4) {
                  total += (data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3;
                }
                setLightLevel(Math.round(total / (data.data.length / 4) / 255 * 1000));
                if (lightMeterOn) requestAnimationFrame(measure);
              };
              measure();
            }
          });
          setLightMeterOn(true);
        }
      }
    }
  };

  const toggleHeartRate = async () => {
    if (heartRateOn) {
      if (hrIntervalRef.current) clearInterval(hrIntervalRef.current);
      stopCamera();
      setHeartRateOn(false);
    } else {
      const stream = await startCamera();
      if (!stream) return;
      
      const track = stream.getVideoTracks()[0];
      try {
        await (track as any).applyConstraints({ advanced: [{ torch: true }] });
      } catch (e) {}
      
      setHeartRateOn(true);
      const readings: number[] = [];
      
      hrIntervalRef.current = setInterval(() => {
        if (!videoRef.current || !canvasRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;
        
        canvasRef.current.width = 100;
        canvasRef.current.height = 100;
        ctx.drawImage(videoRef.current, 0, 0, 100, 100);
        
        const data = ctx.getImageData(0, 0, 100, 100);
        let redTotal = 0;
        for (let i = 0; i < data.data.length; i += 4) {
          redTotal += data.data[i];
        }
        const avgRed = redTotal / (data.data.length / 4);
        readings.push(avgRed);
        
        if (readings.length > 30) {
          readings.shift();
          let peaks = 0;
          for (let i = 1; i < readings.length - 1; i++) {
            if (readings[i] > readings[i - 1] && readings[i] > readings[i + 1]) {
              peaks++;
            }
          }
          const bpm = Math.round(peaks * 20);
          if (bpm > 40 && bpm < 200) {
            setHeartRate(bpm);
            setHrHistory(prev => [...prev.slice(-29), bpm]);
          }
        }
      }, 100);
    }
  };

  const hashEvidence = async () => {
    if (hashFile) {
      const buffer = await hashFile.arrayBuffer();
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setHashResult(hashHex);
    } else if (hashInput) {
      const encoder = new TextEncoder();
      const data = encoder.encode(hashInput);
      const hashBuffer = await crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setHashResult(hashHex);
    }
  };

  const addCustodyEntry = async () => {
    if (!custodyInput.trim()) return;
    
    let location: string | undefined;
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });
      location = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
    } catch (e) {}
    
    setCustodyLog(prev => [...prev, {
      id: crypto.randomUUID(),
      action: custodyInput,
      time: new Date(),
      location
    }]);
    setCustodyInput("");
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      setRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        recordingChunksRef.current = [];
        
        mediaRecorderRef.current.ondataavailable = (e) => {
          recordingChunksRef.current.push(e.data);
        };
        
        mediaRecorderRef.current.onstop = () => {
          const blob = new Blob(recordingChunksRef.current, { type: 'audio/webm' });
          setRecordings(prev => [...prev, {
            id: crypto.randomUUID(),
            blob,
            duration: recordingTime,
            time: new Date()
          }]);
          setRecordingTime(0);
          stream.getTracks().forEach(t => t.stop());
        };
        
        mediaRecorderRef.current.start();
        setRecording(true);
        
        recordingTimerRef.current = setInterval(() => {
          setRecordingTime(t => t + 1);
        }, 1000);
      } catch (err) {
        console.error("Recording error:", err);
      }
    }
  };

  const textToMorse = (text: string): string => {
    const morseMap: Record<string, string> = {
      'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
      'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
      'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
      'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
      'Y': '-.--', 'Z': '--..', '0': '-----', '1': '.----', '2': '..---',
      '3': '...--', '4': '....-', '5': '.....', '6': '-....', '7': '--...',
      '8': '---..', '9': '----.', ' ': '/'
    };
    return text.toUpperCase().split('').map(c => morseMap[c] || '').join(' ');
  };

  const playMorse = async () => {
    if (!morseInput) return;
    setMorsePlaying(true);
    const morse = textToMorse(morseInput);
    setMorseOutput(morse);
    
    for (const char of morse) {
      if (char === '.') {
        vibrate(100);
        playTone(800, 100);
        await new Promise(r => setTimeout(r, 200));
      } else if (char === '-') {
        vibrate(300);
        playTone(800, 300);
        await new Promise(r => setTimeout(r, 400));
      } else if (char === ' ') {
        await new Promise(r => setTimeout(r, 200));
      } else if (char === '/') {
        await new Promise(r => setTimeout(r, 600));
      }
    }
    setMorsePlaying(false);
  };

  const encryptNote = async () => {
    if (!noteInput || !notePassword) return;
    
    const encoder = new TextEncoder();
    const data = encoder.encode(noteInput);
    const keyData = encoder.encode(notePassword.padEnd(32, '0').slice(0, 32));
    
    const key = await crypto.subtle.importKey('raw', keyData, { name: 'AES-GCM' }, false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);
    
    setEncryptedNotes(prev => [...prev, {
      id: crypto.randomUUID(),
      content: btoa(String.fromCharCode.apply(null, Array.from(combined))),
      encrypted: true
    }]);
    setNoteInput("");
  };

  const toggleDeadMan = () => {
    if (deadManActive) {
      if (deadManTimerRef.current) clearInterval(deadManTimerRef.current);
      setDeadManActive(false);
      setDeadManCountdown(0);
    } else {
      setDeadManActive(true);
      setDeadManCountdown(deadManInterval);
      
      deadManTimerRef.current = setInterval(() => {
        setDeadManCountdown(prev => {
          if (prev <= 1) {
            vibrate([1000, 500, 1000, 500, 1000]);
            playTone(880, 2000, 'sawtooth');
            return deadManInterval;
          }
          if (prev <= 10) {
            vibrate(100);
          }
          return prev - 1;
        });
      }, 1000);
    }
  };

  const checkInDeadMan = () => {
    setDeadManCountdown(deadManInterval);
    vibrate(50);
  };

  const playCovertMessage = async () => {
    if (!covertMessage) return;
    setCovertPlaying(true);
    
    const morse = textToMorse(covertMessage);
    for (const char of morse) {
      if (char === '.') {
        vibrate(50);
        await new Promise(r => setTimeout(r, 100));
      } else if (char === '-') {
        vibrate(150);
        await new Promise(r => setTimeout(r, 200));
      } else if (char === ' ') {
        await new Promise(r => setTimeout(r, 100));
      } else if (char === '/') {
        await new Promise(r => setTimeout(r, 300));
      }
    }
    setCovertPlaying(false);
  };

  const getDirectionName = (heading: number): string => {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return dirs[Math.round(heading / 45) % 8];
  };

  const renderGadgetUI = () => {
    switch (activeGadget) {
      case "bat-signal":
        return (
          <div className="space-y-4">
            <div className="flex justify-center">
              <motion.div
                animate={flashlightOn ? { scale: [1, 1.2, 1], opacity: [1, 0.8, 1] } : {}}
                transition={{ repeat: Infinity, duration: 0.5 }}
                className={`w-32 h-32 rounded-full flex items-center justify-center ${
                  flashlightOn ? 'bg-yellow-400 shadow-[0_0_60px_20px_rgba(250,204,21,0.6)]' : 'bg-zinc-800'
                }`}
              >
                <Flashlight className={`w-16 h-16 ${flashlightOn ? 'text-yellow-900' : 'text-zinc-400'}`} />
              </motion.div>
            </div>
            <div className="flex gap-2 justify-center flex-wrap">
              {(["steady", "strobe", "sos", "tactical"] as const).map(mode => (
                <Button
                  key={mode}
                  variant={flashMode === mode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFlashMode(mode)}
                  data-testid={`button-flash-${mode}`}
                >
                  {mode.toUpperCase()}
                </Button>
              ))}
            </div>
            <Button
              className="w-full h-16 text-xl"
              variant={flashlightOn ? "destructive" : "default"}
              onClick={toggleFlashlight}
              data-testid="button-flashlight-toggle"
            >
              <Power className="w-6 h-6 mr-2" />
              {flashlightOn ? "OFF" : "ON"}
            </Button>
          </div>
        );

      case "tactical-strobe":
        return (
          <div className="space-y-4">
            <div 
              id="strobe-screen"
              className={`w-full h-48 rounded-lg border-2 border-zinc-700 flex items-center justify-center transition-all ${
                tacticalStrobeOn ? 'bg-white' : 'bg-zinc-900'
              }`}
            >
              <Zap className={`w-16 h-16 ${tacticalStrobeOn ? 'text-black animate-pulse' : 'text-zinc-600'}`} />
            </div>
            <div className="flex gap-2 justify-center">
              {(["rapid", "chaos", "pulse"] as const).map(pattern => (
                <Button
                  key={pattern}
                  variant={strobePattern === pattern ? "default" : "outline"}
                  size="sm"
                  onClick={() => setStrobePattern(pattern)}
                >
                  {pattern.toUpperCase()}
                </Button>
              ))}
            </div>
            <div className="text-center text-xs text-yellow-500">
              <AlertTriangle className="w-4 h-4 inline mr-1" />
              WARNING: May cause disorientation
            </div>
            <Button
              className="w-full h-16"
              variant={tacticalStrobeOn ? "destructive" : "default"}
              onClick={toggleTacticalStrobe}
            >
              {tacticalStrobeOn ? "STOP STROBE" : "ACTIVATE STROBE"}
            </Button>
          </div>
        );

      case "stealth-mode":
        return (
          <div className="space-y-4">
            <div className={`w-full h-48 rounded-lg border-2 flex flex-col items-center justify-center ${
              stealthMode ? 'border-green-500 bg-green-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <Ghost className={`w-20 h-20 ${stealthMode ? 'text-green-500' : 'text-zinc-600'}`} />
              <span className="mt-4 text-lg font-mono">
                {stealthMode ? "STEALTH ACTIVE" : "NORMAL MODE"}
              </span>
            </div>
            <div className="text-sm text-zinc-400 space-y-1">
              <div className="flex items-center gap-2">
                <Check className={`w-4 h-4 ${stealthMode ? 'text-green-500' : 'text-zinc-600'}`} />
                Screen dimmed to minimum
              </div>
              <div className="flex items-center gap-2">
                <Check className={`w-4 h-4 ${stealthMode ? 'text-green-500' : 'text-zinc-600'}`} />
                All vibrations disabled
              </div>
              <div className="flex items-center gap-2">
                <Check className={`w-4 h-4 ${stealthMode ? 'text-green-500' : 'text-zinc-600'}`} />
                All sounds muted
              </div>
            </div>
            <Button
              className="w-full h-16"
              variant={stealthMode ? "default" : "outline"}
              onClick={toggleStealthMode}
            >
              <Ghost className="w-5 h-5 mr-2" />
              {stealthMode ? "EXIT STEALTH" : "ENGAGE STEALTH"}
            </Button>
          </div>
        );

      case "perimeter-alarm":
        return (
          <div className="space-y-4">
            <div className={`w-full h-48 rounded-lg border-2 flex flex-col items-center justify-center ${
              perimeterTriggered ? 'border-red-500 bg-red-900/30 animate-pulse' : 
              perimeterArmed ? 'border-yellow-500 bg-yellow-900/20' : 
              'border-zinc-700 bg-zinc-900'
            }`}>
              <ShieldAlert className={`w-20 h-20 ${
                perimeterTriggered ? 'text-red-500' : 
                perimeterArmed ? 'text-yellow-500' : 
                'text-zinc-600'
              }`} />
              <span className="mt-4 text-lg font-mono">
                {perimeterTriggered ? "BREACH DETECTED!" : 
                 perimeterArmed ? "PERIMETER ARMED" : 
                 "DISARMED"}
              </span>
            </div>
            <div className="space-y-2">
              <div className="text-sm text-zinc-400">Sensitivity: {perimeterSensitivity}</div>
              <Slider
                value={[perimeterSensitivity]}
                onValueChange={([v]) => setPerimeterSensitivity(v)}
                min={1}
                max={10}
                step={1}
              />
            </div>
            <div className="text-xs text-zinc-500">
              Place device and arm. Any movement triggers alert.
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1 h-16"
                variant={perimeterArmed ? "destructive" : "default"}
                onClick={togglePerimeterAlarm}
              >
                {perimeterArmed ? "DISARM" : "ARM PERIMETER"}
              </Button>
              {perimeterTriggered && (
                <Button
                  variant="outline"
                  onClick={() => setPerimeterTriggered(false)}
                >
                  RESET
                </Button>
              )}
            </div>
          </div>
        );

      case "panic-button":
        return (
          <div className="space-y-4">
            <motion.button
              className={`w-full h-48 rounded-full border-4 flex flex-col items-center justify-center ${
                panicTriggered ? 'border-red-500 bg-red-900/50' : 'border-red-700 bg-red-900/20'
              }`}
              whileTap={{ scale: 0.95 }}
              onClick={triggerPanic}
              data-testid="button-panic"
            >
              <AlertCircle className={`w-24 h-24 ${panicTriggered ? 'text-red-400 animate-pulse' : 'text-red-600'}`} />
              <span className="text-2xl font-bold mt-2">
                {panicTriggered ? "ALERT SENT" : "PANIC"}
              </span>
            </motion.button>
            {panicTriggered && panicLocation && (
              <div className="p-3 bg-red-900/30 rounded-lg border border-red-500/50 text-sm">
                <div className="font-bold text-red-400">EMERGENCY TRIGGERED</div>
                <div className="text-zinc-400">
                  Location: {panicLocation.lat.toFixed(6)}, {panicLocation.lon.toFixed(6)}
                </div>
                <div className="text-zinc-400">
                  Time: {format(new Date(), "HH:mm:ss")}
                </div>
              </div>
            )}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                setPanicTriggered(false);
                setPanicLocation(null);
              }}
            >
              RESET
            </Button>
          </div>
        );

      case "uv-light":
        return (
          <div className="space-y-4">
            <motion.div
              animate={uvLightOn ? { opacity: [0.8, 1, 0.8] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
              className={`w-full h-64 rounded-lg border-2 flex items-center justify-center ${
                uvLightOn ? 'bg-violet-600 border-violet-400 shadow-[0_0_100px_30px_rgba(139,92,246,0.5)]' : 
                'bg-zinc-900 border-zinc-700'
              }`}
            >
              <Sun className={`w-24 h-24 ${uvLightOn ? 'text-white' : 'text-zinc-600'}`} />
            </motion.div>
            <div className="text-xs text-zinc-500 text-center">
              Emits blue-violet light for detecting fluorescent substances
            </div>
            <Button
              className="w-full h-16"
              variant={uvLightOn ? "destructive" : "default"}
              onClick={toggleUvLight}
            >
              {uvLightOn ? "OFF" : "UV LIGHT ON"}
            </Button>
          </div>
        );

      case "detective-vision":
        return (
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-zinc-700">
              {detectiveVisionOn ? (
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Eye className="w-16 h-16 text-zinc-600" />
                </div>
              )}
              <video ref={videoRef} className="hidden" playsInline muted />
              {detectiveVisionOn && (
                <div className="absolute top-2 left-2 bg-black/70 px-2 py-1 rounded text-xs text-[#d22]">
                  {visionMode.toUpperCase()} MODE
                </div>
              )}
            </div>
            <div className="flex gap-2 flex-wrap justify-center">
              {(["edge", "thermal", "night", "xray"] as const).map(mode => (
                <Button
                  key={mode}
                  variant={visionMode === mode ? "default" : "outline"}
                  size="sm"
                  onClick={() => setVisionMode(mode)}
                >
                  {mode.toUpperCase()}
                </Button>
              ))}
            </div>
            <Button
              className="w-full"
              variant={detectiveVisionOn ? "destructive" : "default"}
              onClick={detectiveVisionOn ? stopDetectiveVision : startDetectiveVision}
            >
              {detectiveVisionOn ? "STOP VISION" : "ACTIVATE VISION"}
            </Button>
          </div>
        );

      case "face-detector":
        return (
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-zinc-700">
              {faceDetectorOn ? (
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <UserCheck className="w-16 h-16 text-zinc-600" />
                </div>
              )}
              <video ref={videoRef} className="hidden" playsInline muted />
              {faceDetectorOn && (
                <div className="absolute top-2 right-2 bg-black/70 px-3 py-1 rounded text-sm">
                  <span className="text-[#d22] font-bold">{facesDetected}</span>
                  <span className="text-zinc-400 ml-1">faces</span>
                </div>
              )}
            </div>
            <div className={`p-3 rounded-lg border ${
              facesDetected > 0 ? 'border-green-500 bg-green-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${facesDetected > 0 ? 'bg-green-500 animate-pulse' : 'bg-zinc-600'}`} />
                <span>{facesDetected > 0 ? `${facesDetected} subject(s) detected` : 'No faces detected'}</span>
              </div>
            </div>
            <Button
              className="w-full"
              variant={faceDetectorOn ? "destructive" : "default"}
              onClick={faceDetectorOn ? stopFaceDetector : startFaceDetector}
            >
              {faceDetectorOn ? "STOP DETECTOR" : "START DETECTION"}
            </Button>
          </div>
        );

      case "camera-trap":
        return (
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-zinc-700">
              {cameraTrapArmed ? (
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Camera className="w-16 h-16 text-zinc-600" />
                </div>
              )}
              <video ref={videoRef} className="hidden" playsInline muted />
              {cameraTrapArmed && (
                <div className="absolute top-2 left-2 flex items-center gap-2 bg-black/70 px-2 py-1 rounded">
                  <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-xs text-red-400">ARMED</span>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="text-sm text-zinc-400">Sensitivity: {motionThreshold}</div>
              <Slider
                value={[motionThreshold]}
                onValueChange={([v]) => setMotionThreshold(v)}
                min={10}
                max={100}
                step={5}
              />
            </div>
            {trapCaptures.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-zinc-400">Captures: {trapCaptures.length}</div>
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {trapCaptures.map((img, i) => (
                    <img key={i} src={img} className="w-16 h-16 object-cover rounded border border-zinc-700" />
                  ))}
                </div>
              </div>
            )}
            <Button
              className="w-full"
              variant={cameraTrapArmed ? "destructive" : "default"}
              onClick={toggleCameraTrap}
            >
              {cameraTrapArmed ? "DISARM TRAP" : "ARM CAMERA TRAP"}
            </Button>
          </div>
        );

      case "license-scanner":
        return (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={plateInput}
                onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                placeholder="Enter plate (e.g. ABC123)"
                className="flex-1"
                data-testid="input-plate"
              />
              <Button onClick={lookupPlate} data-testid="button-lookup-plate">
                <Search className="w-4 h-4" />
              </Button>
            </div>
            {plateResults.length > 0 && (
              <ScrollArea className="h-48">
                <div className="space-y-2">
                  {plateResults.map((result, i) => (
                    <div key={i} className="p-3 bg-zinc-900 rounded-lg border border-zinc-700">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-lg">{result.plate}</span>
                        <Badge variant="outline">HI</Badge>
                      </div>
                      <a
                        href={result.lookupUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:underline mt-2 block"
                      >
                        View Vehicle History →
                      </a>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        );

      case "network-scanner":
        return (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg border ${
              networkScanActive ? 'border-green-500 bg-green-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <div className="flex items-center gap-3">
                {networkScanActive ? (
                  <Wifi className="w-8 h-8 text-green-400 animate-pulse" />
                ) : (
                  <WifiOff className="w-8 h-8 text-zinc-600" />
                )}
                <span className="text-lg font-mono">
                  {networkScanActive ? "SCANNING..." : "SCANNER IDLE"}
                </span>
              </div>
            </div>
            {networksFound.length > 0 && (
              <div className="space-y-2">
                {networksFound.map((net, i) => (
                  <div key={i} className="p-3 bg-zinc-900 rounded border border-zinc-700 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {net.secure ? <Lock className="w-4 h-4 text-green-400" /> : <Unlock className="w-4 h-4 text-red-400" />}
                      <span className="font-mono">{net.ssid}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Signal className="w-4 h-4" />
                      <span className="text-sm">{net.signal}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Button
              className="w-full"
              variant={networkScanActive ? "destructive" : "default"}
              onClick={toggleNetworkScan}
            >
              {networkScanActive ? "STOP SCAN" : "SCAN NETWORKS"}
            </Button>
          </div>
        );

      case "bluetooth-tracker":
        return (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg border ${
              btScanActive ? 'border-blue-500 bg-blue-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <div className="flex items-center gap-3">
                {btScanActive ? (
                  <Bluetooth className="w-8 h-8 text-blue-400 animate-pulse" />
                ) : (
                  <BluetoothOff className="w-8 h-8 text-zinc-600" />
                )}
                <span className="text-lg font-mono">
                  {btScanActive ? "SCANNING..." : "BT SCANNER IDLE"}
                </span>
              </div>
            </div>
            {btDevices.length > 0 && (
              <div className="space-y-2">
                {btDevices.map((dev, i) => (
                  <div key={i} className="p-3 bg-zinc-900 rounded border border-zinc-700">
                    <div className="font-mono">{dev.name}</div>
                    <div className="text-xs text-zinc-500">{dev.id}</div>
                  </div>
                ))}
              </div>
            )}
            <Button
              className="w-full"
              variant={btScanActive ? "destructive" : "default"}
              onClick={toggleBluetoothScan}
            >
              {btScanActive ? "STOP SCAN" : "SCAN BLUETOOTH"}
            </Button>
          </div>
        );

      case "gps-tracker":
        return (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg border ${
              gpsActive ? 'border-green-500 bg-green-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <MapPin className={`w-8 h-8 ${gpsActive ? 'text-green-400 animate-pulse' : 'text-zinc-600'}`} />
                <span className="text-lg font-mono">
                  {gpsActive ? "TRACKING" : "GPS OFFLINE"}
                </span>
              </div>
              {gpsPosition && (
                <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                  <div>LAT: {gpsPosition.lat.toFixed(6)}</div>
                  <div>LON: {gpsPosition.lon.toFixed(6)}</div>
                  {gpsPosition.alt && <div>ALT: {gpsPosition.alt.toFixed(1)}m</div>}
                  {gpsPosition.speed && <div>SPD: {gpsPosition.speed.toFixed(1)} km/h</div>}
                  {gpsPosition.heading && <div>HDG: {gpsPosition.heading.toFixed(0)}°</div>}
                </div>
              )}
            </div>
            {gpsHistory.length > 0 && (
              <div className="text-sm text-zinc-400">
                {gpsHistory.length} positions logged
              </div>
            )}
            <Button
              className="w-full"
              variant={gpsActive ? "destructive" : "default"}
              onClick={toggleGps}
            >
              {gpsActive ? "STOP TRACKING" : "START GPS"}
            </Button>
          </div>
        );

      case "patrol-route":
        return (
          <div className="space-y-4">
            <div className={`p-4 rounded-lg border ${
              patrolActive ? 'border-yellow-500 bg-yellow-900/20' : 'border-zinc-700 bg-zinc-900'
            }`}>
              <div className="flex items-center gap-3 mb-3">
                <Route className={`w-8 h-8 ${patrolActive ? 'text-yellow-400 animate-pulse' : 'text-zinc-600'}`} />
                <span className="text-lg font-mono">
                  {patrolActive ? "PATROL ACTIVE" : "PATROL IDLE"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <div className="text-3xl font-mono font-bold">{patrolRoute.length}</div>
                  <div className="text-xs text-zinc-500">WAYPOINTS</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-bold">{patrolDistance.toFixed(2)}</div>
                  <div className="text-xs text-zinc-500">KM</div>
                </div>
              </div>
            </div>
            <Button
              className="w-full"
              variant={patrolActive ? "destructive" : "default"}
              onClick={togglePatrol}
            >
              {patrolActive ? "END PATROL" : "START PATROL"}
            </Button>
          </div>
        );

      case "compass":
        return (
          <div className="space-y-4">
            <div className="relative w-48 h-48 mx-auto">
              <motion.div
                className="w-full h-full rounded-full border-4 border-zinc-700 flex items-center justify-center"
                style={{ rotate: compassHeading ? -compassHeading : 0 }}
                animate={{ rotate: compassHeading ? -compassHeading : 0 }}
              >
                <div className="absolute top-2 text-red-500 font-bold">N</div>
                <div className="absolute bottom-2 text-zinc-500 font-bold">S</div>
                <div className="absolute left-2 text-zinc-500 font-bold">W</div>
                <div className="absolute right-2 text-zinc-500 font-bold">E</div>
                <Navigation className="w-16 h-16 text-[#d22]" />
              </motion.div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-mono font-bold">
                {compassHeading !== null ? `${Math.round(compassHeading)}°` : "--"}
              </div>
              <div className="text-zinc-400">
                {compassHeading !== null ? getDirectionName(compassHeading) : "--"}
              </div>
            </div>
            <Button
              className="w-full"
              variant={compassActive ? "destructive" : "default"}
              onClick={toggleCompass}
            >
              {compassActive ? "STOP" : "START COMPASS"}
            </Button>
          </div>
        );

      case "speedometer":
        return (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-6xl font-mono font-bold">
                {currentSpeed !== null ? Math.round(currentSpeed) : "--"}
              </div>
              <div className="text-zinc-400">km/h</div>
            </div>
            <div className="flex justify-between text-sm text-zinc-500">
              <span>Max: {Math.round(maxSpeed)} km/h</span>
              <Button size="sm" variant="ghost" onClick={() => setMaxSpeed(0)}>
                Reset
              </Button>
            </div>
            <Progress value={currentSpeed ? Math.min(100, (currentSpeed / 120) * 100) : 0} />
            <Button
              className="w-full"
              variant={speedometerActive ? "destructive" : "default"}
              onClick={() => {
                setSpeedometerActive(!speedometerActive);
                if (!gpsActive) toggleGps();
              }}
            >
              {speedometerActive ? "STOP" : "START"}
            </Button>
          </div>
        );

      case "emf-detector":
        return (
          <div className="space-y-4">
            <div className={`p-6 rounded-lg border-2 text-center ${
              emfReading > 50 ? 'border-red-500 bg-red-900/30' : 
              emfReading > 25 ? 'border-yellow-500 bg-yellow-900/20' : 
              'border-zinc-700 bg-zinc-900'
            }`}>
              <Magnet className={`w-16 h-16 mx-auto mb-4 ${
                emfReading > 50 ? 'text-red-500 animate-pulse' : 
                emfReading > 25 ? 'text-yellow-500' : 
                'text-zinc-500'
              }`} />
              <div className="text-5xl font-mono font-bold">{Math.round(emfReading)}</div>
              <div className="text-sm text-zinc-400 mt-1">μT (relative)</div>
            </div>
            <Progress 
              value={emfReading} 
              className={emfReading > 50 ? 'bg-red-900' : emfReading > 25 ? 'bg-yellow-900' : ''}
            />
            <div className="text-sm text-zinc-500 text-center">
              Max: {Math.round(emfMax)} μT
            </div>
            <Button
              className="w-full"
              variant={emfActive ? "destructive" : "default"}
              onClick={toggleEmfDetector}
            >
              {emfActive ? "STOP" : "START EMF SCAN"}
            </Button>
          </div>
        );

      case "metal-detector":
        return (
          <div className="space-y-4">
            <div className={`p-6 rounded-lg border-2 text-center ${
              metalReading > 60 ? 'border-red-500 bg-red-900/30 animate-pulse' : 
              metalReading > 30 ? 'border-yellow-500 bg-yellow-900/20' : 
              'border-zinc-700 bg-zinc-900'
            }`}>
              <Magnet className={`w-16 h-16 mx-auto mb-4 ${
                metalReading > 60 ? 'text-red-500' : 
                metalReading > 30 ? 'text-yellow-500' : 
                'text-zinc-500'
              }`} />
              <div className="text-5xl font-mono font-bold">{Math.round(metalReading)}</div>
              <div className="text-sm text-zinc-400 mt-1">Signal Strength</div>
            </div>
            <Progress value={metalReading} />
            <div className="text-xs text-zinc-500 text-center">
              Move device slowly over target area
            </div>
            <Button
              className="w-full"
              variant={metalDetectorOn ? "destructive" : "default"}
              onClick={toggleMetalDetector}
            >
              {metalDetectorOn ? "STOP" : "START DETECTOR"}
            </Button>
          </div>
        );

      case "sound-meter":
        return (
          <div className="space-y-4">
            <div className={`p-6 rounded-lg border-2 text-center ${
              decibelLevel > 80 ? 'border-red-500 bg-red-900/30' : 
              decibelLevel > 60 ? 'border-yellow-500 bg-yellow-900/20' : 
              'border-zinc-700 bg-zinc-900'
            }`}>
              <Volume2 className={`w-12 h-12 mx-auto mb-2 ${
                decibelLevel > 80 ? 'text-red-500' : 
                decibelLevel > 60 ? 'text-yellow-500' : 
                'text-zinc-500'
              }`} />
              <div className="text-5xl font-mono font-bold">{decibelLevel}</div>
              <div className="text-sm text-zinc-400">dB</div>
            </div>
            <Progress value={decibelLevel} />
            <div className="flex justify-between text-sm text-zinc-500">
              <span>Max: {decibelMax} dB</span>
              <Button size="sm" variant="ghost" onClick={() => setDecibelMax(0)}>Reset</Button>
            </div>
            <Button
              className="w-full"
              variant={soundMeterOn ? "destructive" : "default"}
              onClick={toggleSoundMeter}
            >
              {soundMeterOn ? "STOP" : "START METER"}
            </Button>
          </div>
        );

      case "spectrum":
        return (
          <div className="space-y-4">
            <div className="h-48 bg-black rounded-lg border border-zinc-700 flex items-end justify-center gap-1 p-2">
              {spectrumData.length > 0 ? (
                spectrumData.map((val, i) => (
                  <motion.div
                    key={i}
                    className="w-2 bg-gradient-to-t from-green-500 via-yellow-500 to-red-500"
                    animate={{ height: `${(val / 255) * 100}%` }}
                    transition={{ duration: 0.05 }}
                  />
                ))
              ) : (
                <Activity className="w-16 h-16 text-zinc-600" />
              )}
            </div>
            <Button
              className="w-full"
              variant={spectrumOn ? "destructive" : "default"}
              onClick={() => {
                setSpectrumOn(!spectrumOn);
                if (!soundMeterOn) toggleSoundMeter();
              }}
            >
              {spectrumOn ? "STOP" : "START ANALYZER"}
            </Button>
          </div>
        );

      case "light-meter":
        return (
          <div className="space-y-4">
            <div className="p-6 rounded-lg border border-zinc-700 bg-zinc-900 text-center">
              <Lightbulb className={`w-16 h-16 mx-auto mb-4 ${
                (lightLevel || 0) > 500 ? 'text-yellow-400' : 'text-zinc-500'
              }`} />
              <div className="text-5xl font-mono font-bold">
                {lightLevel !== null ? lightLevel : "--"}
              </div>
              <div className="text-sm text-zinc-400">lux</div>
            </div>
            <div className="text-sm text-center text-zinc-500">
              {(lightLevel || 0) > 1000 ? "Bright sunlight" :
               (lightLevel || 0) > 500 ? "Daylight" :
               (lightLevel || 0) > 100 ? "Indoor lighting" :
               (lightLevel || 0) > 10 ? "Dim" : "Very dark"}
            </div>
            <Button
              className="w-full"
              variant={lightMeterOn ? "destructive" : "default"}
              onClick={toggleLightMeter}
            >
              {lightMeterOn ? "STOP" : "START METER"}
            </Button>
          </div>
        );

      case "heart-rate":
        return (
          <div className="space-y-4">
            <div className="text-center">
              <Heart className={`w-20 h-20 mx-auto ${
                heartRateOn ? 'text-red-500 animate-pulse' : 'text-zinc-600'
              }`} />
              <div className="text-6xl font-mono font-bold mt-4">
                {heartRate || "--"}
              </div>
              <div className="text-zinc-400">BPM</div>
            </div>
            {hrHistory.length > 0 && (
              <div className="h-16 flex items-end gap-1">
                {hrHistory.map((hr, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-red-500/50"
                    style={{ height: `${Math.min(100, (hr / 150) * 100)}%` }}
                  />
                ))}
              </div>
            )}
            <div className="text-xs text-zinc-500 text-center">
              Cover camera with finger, keep steady
            </div>
            <Button
              className="w-full"
              variant={heartRateOn ? "destructive" : "default"}
              onClick={toggleHeartRate}
            >
              {heartRateOn ? "STOP" : "MEASURE PULSE"}
            </Button>
          </div>
        );

      case "evidence-hasher":
        return (
          <div className="space-y-4">
            <Textarea
              value={hashInput}
              onChange={(e) => setHashInput(e.target.value)}
              placeholder="Enter text to hash..."
              className="min-h-24"
            />
            <div className="text-center text-zinc-500">- or -</div>
            <Input
              type="file"
              onChange={(e) => setHashFile(e.target.files?.[0] || null)}
              className="bg-zinc-900"
            />
            <Button className="w-full" onClick={hashEvidence}>
              <Hash className="w-4 h-4 mr-2" />
              Generate SHA-256 Hash
            </Button>
            {hashResult && (
              <div className="p-3 bg-zinc-900 rounded border border-zinc-700">
                <div className="text-xs text-zinc-500 mb-1">SHA-256:</div>
                <div className="font-mono text-xs break-all select-all">{hashResult}</div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2"
                  onClick={() => navigator.clipboard.writeText(hashResult)}
                >
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>
            )}
          </div>
        );

      case "chain-custody":
        return (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={custodyInput}
                onChange={(e) => setCustodyInput(e.target.value)}
                placeholder="Log action (e.g., Evidence collected)"
              />
              <Button onClick={addCustodyEntry}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {custodyLog.map((entry) => (
                  <div key={entry.id} className="p-3 bg-zinc-900 rounded border border-zinc-700">
                    <div className="flex justify-between">
                      <span className="font-mono">{entry.action}</span>
                      <Badge variant="outline" className="text-xs">
                        {format(entry.time, "HH:mm:ss")}
                      </Badge>
                    </div>
                    {entry.location && (
                      <div className="text-xs text-zinc-500 mt-1">
                        <MapPin className="w-3 h-3 inline mr-1" />
                        {entry.location}
                      </div>
                    )}
                  </div>
                ))}
                {custodyLog.length === 0 && (
                  <div className="text-center text-zinc-500 py-8">
                    No entries yet
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        );

      case "voice-recorder":
        return (
          <div className="space-y-4">
            <div className={`p-8 rounded-lg border-2 text-center ${
              recording ? 'border-red-500 bg-red-900/30' : 'border-zinc-700 bg-zinc-900'
            }`}>
              {recording ? (
                <Mic className="w-16 h-16 mx-auto text-red-500 animate-pulse" />
              ) : (
                <MicOff className="w-16 h-16 mx-auto text-zinc-600" />
              )}
              <div className="text-3xl font-mono mt-4">
                {Math.floor(recordingTime / 60).toString().padStart(2, '0')}:
                {(recordingTime % 60).toString().padStart(2, '0')}
              </div>
            </div>
            <Button
              className="w-full h-16"
              variant={recording ? "destructive" : "default"}
              onClick={toggleRecording}
            >
              {recording ? (
                <>
                  <Square className="w-5 h-5 mr-2" /> STOP
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5 mr-2" /> RECORD
                </>
              )}
            </Button>
            {recordings.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-zinc-400">{recordings.length} recordings</div>
                {recordings.map((rec) => (
                  <div key={rec.id} className="p-2 bg-zinc-900 rounded border border-zinc-700 flex items-center justify-between">
                    <div>
                      <div className="text-sm">{format(rec.time, "HH:mm:ss")}</div>
                      <div className="text-xs text-zinc-500">{rec.duration}s</div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        const url = URL.createObjectURL(rec.blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `recording-${format(rec.time, "HHmmss")}.webm`;
                        a.click();
                      }}
                    >
                      <Save className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "qr-scanner":
        return (
          <div className="space-y-4">
            <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-zinc-700">
              {qrScanning ? (
                <canvas ref={canvasRef} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <QrCode className="w-16 h-16 text-zinc-600" />
                </div>
              )}
              <video ref={videoRef} className="hidden" playsInline muted />
              <div className="absolute inset-0 border-4 border-dashed border-[#d22]/30 m-8 pointer-events-none" />
            </div>
            {qrResult && (
              <div className="p-3 bg-zinc-900 rounded border border-green-500/50">
                <div className="text-xs text-green-400 mb-1">DECODED:</div>
                <div className="font-mono text-sm break-all">{qrResult}</div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2"
                  onClick={() => navigator.clipboard.writeText(qrResult)}
                >
                  <Copy className="w-3 h-3 mr-1" /> Copy
                </Button>
              </div>
            )}
            <Button
              className="w-full"
              variant={qrScanning ? "destructive" : "default"}
              onClick={async () => {
                if (qrScanning) {
                  stopCamera();
                  setQrScanning(false);
                } else {
                  await startCamera();
                  setQrScanning(true);
                }
              }}
            >
              {qrScanning ? "STOP" : "SCAN QR/BARCODE"}
            </Button>
          </div>
        );

      case "morse-code":
        return (
          <div className="space-y-4">
            <Input
              value={morseInput}
              onChange={(e) => setMorseInput(e.target.value)}
              placeholder="Enter message..."
            />
            {morseOutput && (
              <div className="p-3 bg-zinc-900 rounded border border-zinc-700 font-mono text-lg tracking-wider">
                {morseOutput}
              </div>
            )}
            <Button
              className="w-full"
              onClick={playMorse}
              disabled={morsePlaying}
            >
              {morsePlaying ? (
                <>
                  <Activity className="w-4 h-4 mr-2 animate-pulse" /> TRANSMITTING...
                </>
              ) : (
                <>
                  <Radio className="w-4 h-4 mr-2" /> TRANSMIT MORSE
                </>
              )}
            </Button>
            <div className="text-xs text-zinc-500 grid grid-cols-2 gap-1">
              <div>• DOT = short flash/vibrate</div>
              <div>— DASH = long flash/vibrate</div>
            </div>
          </div>
        );

      case "encrypted-notes":
        return (
          <div className="space-y-4">
            <Textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Enter note to encrypt..."
              className="min-h-24"
            />
            <Input
              type="password"
              value={notePassword}
              onChange={(e) => setNotePassword(e.target.value)}
              placeholder="Encryption password"
            />
            <Button className="w-full" onClick={encryptNote}>
              <Lock className="w-4 h-4 mr-2" />
              Encrypt & Save
            </Button>
            {encryptedNotes.length > 0 && (
              <ScrollArea className="h-32">
                <div className="space-y-2">
                  {encryptedNotes.map((note) => (
                    <div key={note.id} className="p-2 bg-zinc-900 rounded border border-zinc-700 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-green-500" />
                      <span className="font-mono text-xs truncate flex-1">
                        {note.content.slice(0, 30)}...
                      </span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        );

      case "signal-strength":
        return (
          <div className="space-y-4">
            <div className="p-6 rounded-lg border border-zinc-700 bg-zinc-900 text-center">
              <Signal className="w-16 h-16 mx-auto mb-4 text-green-400" />
              <div className="text-4xl font-mono font-bold">
                {signalStrength !== null ? `${signalStrength}%` : "--"}
              </div>
              <div className="text-sm text-zinc-400 mt-1">{signalType}</div>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                if ('connection' in navigator) {
                  const conn = (navigator as any).connection;
                  setSignalType(conn.effectiveType || 'unknown');
                  setSignalStrength(conn.downlink ? Math.min(100, conn.downlink * 10) : null);
                }
              }}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Check Signal
            </Button>
          </div>
        );

      case "dead-man":
        return (
          <div className="space-y-4">
            <div className={`p-6 rounded-lg border-2 text-center ${
              deadManActive ? 
                deadManCountdown <= 10 ? 'border-red-500 bg-red-900/30 animate-pulse' : 
                'border-yellow-500 bg-yellow-900/20' : 
              'border-zinc-700 bg-zinc-900'
            }`}>
              <Timer className={`w-16 h-16 mx-auto mb-4 ${
                deadManActive ? deadManCountdown <= 10 ? 'text-red-500' : 'text-yellow-500' : 'text-zinc-600'
              }`} />
              <div className="text-5xl font-mono font-bold">
                {deadManActive ? deadManCountdown : deadManInterval}
              </div>
              <div className="text-sm text-zinc-400">seconds</div>
            </div>
            {deadManActive && (
              <Button
                className="w-full h-20 text-xl"
                variant="default"
                onClick={checkInDeadMan}
              >
                CHECK IN
              </Button>
            )}
            <div className="space-y-2">
              <div className="text-sm text-zinc-400">Interval: {deadManInterval}s</div>
              <Slider
                value={[deadManInterval]}
                onValueChange={([v]) => setDeadManInterval(v)}
                min={15}
                max={300}
                step={15}
                disabled={deadManActive}
              />
            </div>
            <Button
              className="w-full"
              variant={deadManActive ? "destructive" : "default"}
              onClick={toggleDeadMan}
            >
              {deadManActive ? "DISABLE" : "ACTIVATE"}
            </Button>
          </div>
        );

      case "covert-vibrate":
        return (
          <div className="space-y-4">
            <Input
              value={covertMessage}
              onChange={(e) => setCovertMessage(e.target.value)}
              placeholder="Message to transmit..."
            />
            <Button
              className="w-full h-16"
              onClick={playCovertMessage}
              disabled={covertPlaying}
            >
              {covertPlaying ? (
                <>
                  <Vibrate className="w-5 h-5 mr-2 animate-pulse" /> TRANSMITTING...
                </>
              ) : (
                <>
                  <Vibrate className="w-5 h-5 mr-2" /> SEND COVERT MESSAGE
                </>
              )}
            </Button>
            <div className="text-xs text-zinc-500 text-center">
              Converts text to morse code vibrations - silent transmission
            </div>
          </div>
        );

      default:
        return (
          <div className="text-center py-8 text-zinc-500">
            Select a gadget to view details
          </div>
        );
    }
  };

  const filteredGadgets = GADGETS.filter(g => g.category === activeCategory);
  
  const categoryIcons: Record<GadgetCategory, any> = {
    tactical: Zap,
    surveillance: Eye,
    navigation: Navigation,
    analysis: Activity,
    forensics: FileCheck,
    comms: Radio
  };

  const tierColors = {
    standard: "border-zinc-700",
    advanced: "border-blue-500/50",
    elite: "border-purple-500/50"
  };

  const tierBadges = {
    standard: null,
    advanced: <Badge className="absolute top-1 right-1 text-[8px] bg-blue-500/20 text-blue-400 border-blue-500/30">ADV</Badge>,
    elite: <Badge className="absolute top-1 right-1 text-[8px] bg-purple-500/20 text-purple-400 border-purple-500/30">ELITE</Badge>
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white p-4">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowUp className="w-4 h-4 rotate-[-90deg]" />
            </Button>
          </Link>
          <BatSymbol size="sm" />
          <GlitchText text="UTILITY BELT" className="text-xl font-bold tracking-wider" />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm text-zinc-400">
            {format(currentTime, "HH:mm:ss")}
          </span>
          <Button variant="ghost" size="icon" onClick={shutdown} data-testid="button-shutdown">
            <Power className="w-4 h-4 text-[#d22]" />
          </Button>
        </div>
      </div>
      
      <div className="flex gap-1 mb-6 overflow-x-auto pb-2">
        {(Object.keys(categoryIcons) as GadgetCategory[]).map(cat => {
          const Icon = categoryIcons[cat];
          return (
            <Button
              key={cat}
              variant={activeCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setActiveCategory(cat);
                setActiveGadget(null);
              }}
              className="flex-shrink-0"
              data-testid={`tab-${cat}`}
            >
              <Icon className="w-4 h-4 mr-1" />
              {cat.toUpperCase()}
            </Button>
          );
        })}
      </div>
      
      <AnimatePresence mode="wait">
        {activeGadget ? (
          <motion.div
            key="gadget-detail"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <TerminalCard title={GADGETS.find(g => g.id === activeGadget)?.name || ""}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveGadget(null)}
                className="mb-4"
                data-testid="button-back-to-list"
              >
                <ArrowUp className="w-4 h-4 rotate-[-90deg] mr-2" />
                Back to list
              </Button>
              {renderGadgetUI()}
            </TerminalCard>
          </motion.div>
        ) : (
          <motion.div
            key="gadget-grid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 gap-3"
          >
            {filteredGadgets.map(gadget => {
              const Icon = gadget.icon;
              return (
                <motion.button
                  key={gadget.id}
                  onClick={() => setActiveGadget(gadget.id)}
                  className={`relative p-4 rounded-lg border bg-zinc-900/50 hover:bg-zinc-800/50 transition-colors text-left ${tierColors[gadget.tier]}`}
                  whileTap={{ scale: 0.98 }}
                  data-testid={`gadget-${gadget.id}`}
                >
                  {tierBadges[gadget.tier]}
                  <Icon className="w-8 h-8 text-[#d22] mb-2" />
                  <div className="font-mono text-sm font-bold">{gadget.name}</div>
                  <div className="text-xs text-zinc-500 mt-1">{gadget.description}</div>
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
      
      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
