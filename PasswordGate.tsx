import { useState, useCallback, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, AlertTriangle, Keyboard, Eye, Camera, Fingerprint, ScanFace, MapPin, Skull, X, Ban, Crosshair, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { BatKeypad } from "@/components/BatKeypad";
import * as Tone from "tone";
import batSymbolImage from "@assets/IMG_1245_1768010967157.jpeg";
import vengeanceAudio from "@assets/I_am_Vengeance__1768013275464.m4a";
import batmanMusicAudio from "@assets/My_Song_7_1768013275464.m4a";

interface PasswordGateProps {
  onAuthenticated: () => void;
}

const TERROR_MESSAGES = [
  "I KNOW WHO YOU ARE",
  "I SEE YOUR FACE", 
  "NOWHERE TO HIDE",
  "YOU'RE MINE NOW",
  "NO ESCAPE",
  "I'M COMING",
  "YOU WILL SUFFER",
  "DEATH AWAITS",
  "RUN",
  "VENGEANCE",
];

const RIDDLER_MESSAGES = [
  "NO MORE LIES",
  "UNMASK YOURSELF",
  "WHAT HAVE YOU DONE?",
  "I KNOW YOUR SINS",
  "JUDGMENT DAY",
];

// Rain drop component - red tinted
function RainDrop({ delay, left, speed }: { delay: number; left: number; speed: number }) {
  return (
    <motion.div
      className="absolute w-[1px] bg-gradient-to-b from-transparent via-red-500/40 to-red-600/20"
      style={{ left: `${left}%`, height: "30px" }}
      initial={{ top: "-30px", opacity: 0 }}
      animate={{ top: "110%", opacity: [0, 0.7, 0.7, 0] }}
      transition={{ duration: speed, repeat: Infinity, delay, ease: "linear" }}
    />
  );
}

function SecurityLockout({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<"darkness" | "riddler" | "hunt" | "terror" | "vengeance" | "batman" | "countdown">("darkness");
  const [countdown, setCountdown] = useState(30);
  const [riddlerIndex, setRiddlerIndex] = useState(0);
  const [terrorIndex, setTerrorIndex] = useState(0);
  const [typedText, setTypedText] = useState("");
  const [batReveal, setBatReveal] = useState(0);
  const [screenShake, setScreenShake] = useState(false);
  const [flashRed, setFlashRed] = useState(false);
  const [flashBlack, setFlashBlack] = useState(false);
  const [showSkull, setShowSkull] = useState(false);
  const [glitchActive, setGlitchActive] = useState(false);
  const [sirenActive, setSirenActive] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const sirenRef = useRef<Tone.Synth | null>(null);
  const bassRef = useRef<Tone.Synth | null>(null);
  const droneRef = useRef<Tone.Synth | null>(null);
  const noiseRef = useRef<Tone.Noise | null>(null);
  const sirenLoopRef = useRef<number | null>(null);
  const heartbeatLoopRef = useRef<number | null>(null);
  const hasSpokenRef = useRef(false);

  const threatText = "INTRUSION DETECTED... PROTOCOL OMEGA INITIATED... YOU SHOULD NOT BE HERE... HE IS COMING.";

  // Slow typing - builds dread
  useEffect(() => {
    if (phase !== "darkness") return;
    let i = 0;
    const typeInterval = setInterval(() => {
      if (i < threatText.length) {
        setTypedText(threatText.slice(0, i + 1));
        i++;
      }
    }, 60);
    return () => clearInterval(typeInterval);
  }, [phase]);

  // Riddler messages - slow menace
  useEffect(() => {
    if (phase !== "riddler") return;
    const interval = setInterval(() => {
      setRiddlerIndex((prev) => (prev + 1) % RIDDLER_MESSAGES.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [phase]);

  // Terror messages - FAST cycling during terror phase
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance") return;
    const interval = setInterval(() => {
      setTerrorIndex((prev) => (prev + 1) % TERROR_MESSAGES.length);
    }, 150);
    return () => clearInterval(interval);
  }, [phase]);

  // Bat reveal
  useEffect(() => {
    if (phase !== "batman") return;
    const interval = setInterval(() => {
      setBatReveal(prev => Math.min(prev + 1, 100));
    }, 20);
    return () => clearInterval(interval);
  }, [phase]);

  // Screen shake during terror phases
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance" && phase !== "batman") return;
    const interval = setInterval(() => {
      setScreenShake(true);
      setTimeout(() => setScreenShake(false), 30);
    }, 60);
    return () => clearInterval(interval);
  }, [phase]);

  // Red flashing during terror
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance") return;
    const interval = setInterval(() => {
      setFlashRed(true);
      setTimeout(() => setFlashRed(false), 40);
    }, 120);
    return () => clearInterval(interval);
  }, [phase]);

  // Black flash cuts
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance") return;
    const interval = setInterval(() => {
      if (Math.random() > 0.7) {
        setFlashBlack(true);
        setTimeout(() => setFlashBlack(false), 60);
      }
    }, 200);
    return () => clearInterval(interval);
  }, [phase]);

  // SKULL JUMPSCARE
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance") return;
    const interval = setInterval(() => {
      if (Math.random() > 0.6) {
        setShowSkull(true);
        setTimeout(() => setShowSkull(false), 100);
      }
    }, 300);
    return () => clearInterval(interval);
  }, [phase]);

  // Glitch effect
  useEffect(() => {
    if (phase !== "terror" && phase !== "vengeance") return;
    const interval = setInterval(() => {
      setGlitchActive(Math.random() > 0.5);
    }, 50);
    return () => clearInterval(interval);
  }, [phase]);

  // Create TERROR audio - builds then explodes
  const startTerrorAudio = useCallback(async () => {
    try {
      await Tone.start();
      
      // Aggressive siren
      const siren = new Tone.Synth({
        oscillator: { type: "sawtooth" },
        envelope: { attack: 0.01, decay: 0.05, sustain: 0.95, release: 0.05 },
      }).toDestination();
      siren.volume.value = -4;
      sirenRef.current = siren;

      // Deep doom bass
      const bass = new Tone.Synth({
        oscillator: { type: "sine" },
        envelope: { attack: 0.5, decay: 0.5, sustain: 1, release: 2 },
      }).toDestination();
      bass.volume.value = -2;
      bassRef.current = bass;
      bass.triggerAttack("C0");

      // Haunting drone
      const drone = new Tone.Synth({
        oscillator: { type: "triangle" },
        envelope: { attack: 2, decay: 1, sustain: 1, release: 3 },
      }).toDestination();
      drone.volume.value = -8;
      droneRef.current = drone;
      drone.triggerAttack("E1");

      // Static noise
      const noise = new Tone.Noise("brown").toDestination();
      noise.volume.value = -15;
      noiseRef.current = noise;
      noise.start();

      // Aggressive siren loop
      let high = true;
      const sirenLoop = () => {
        if (sirenRef.current) {
          sirenRef.current.triggerAttackRelease(high ? "A5" : "D5", "32n");
          high = !high;
          sirenLoopRef.current = window.setTimeout(sirenLoop, 120);
        }
      };
      sirenLoop();
      setSirenActive(true);

      // Heavy heartbeat
      const heartbeat = () => {
        if (bassRef.current) {
          bassRef.current.triggerAttackRelease("C0", "8n");
          setTimeout(() => {
            if (bassRef.current) bassRef.current.triggerAttackRelease("C0", "8n");
          }, 150);
          heartbeatLoopRef.current = window.setTimeout(heartbeat, 600);
        }
      };
      setTimeout(heartbeat, 400);

    } catch (e) {
      console.error("Audio error:", e);
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (sirenLoopRef.current) clearTimeout(sirenLoopRef.current);
    if (heartbeatLoopRef.current) clearTimeout(heartbeatLoopRef.current);
    [sirenRef, bassRef, droneRef].forEach(ref => {
      if (ref.current) { ref.current.dispose(); ref.current = null; }
    });
    if (noiseRef.current) { noiseRef.current.stop(); noiseRef.current.dispose(); noiseRef.current = null; }
    setSirenActive(false);
  }, []);

  // Pre-load audio on mount for instant playback
  const preloadedVoiceRef = useRef<HTMLAudioElement | null>(null);
  const preloadedMusicRef = useRef<HTMLAudioElement | null>(null);
  
  useEffect(() => {
    preloadedVoiceRef.current = new Audio(vengeanceAudio);
    preloadedMusicRef.current = new Audio(batmanMusicAudio);
    preloadedVoiceRef.current.preload = "auto";
    preloadedMusicRef.current.preload = "auto";
    preloadedVoiceRef.current.load();
    preloadedMusicRef.current.load();
  }, []);

  const playVengeanceWithMusic = useCallback(() => {
    if (preloadedVoiceRef.current && preloadedMusicRef.current) {
      voiceRef.current = preloadedVoiceRef.current;
      musicRef.current = preloadedMusicRef.current;
      voiceRef.current.volume = 1.0;
      musicRef.current.volume = 0.5;
      voiceRef.current.onended = () => startTerrorAudio();
      voiceRef.current.play().catch(console.error);
      musicRef.current.play().catch(console.error);
    }
  }, [startTerrorAudio]);

  const playWarning = useCallback(async () => {
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: "You pathetic fool. You actually thought you could break into the Batcomputer? I have your face. I have your location. I know exactly who you are. You have made a grave mistake. He is coming for you now. And when he finds you, and he WILL find you, there will be no escape. No mercy. Only vengeance. You should have stayed away. Now you will pay.",
        }),
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        audioRef.current = new Audio(audioUrl);
        audioRef.current.volume = 1.0;
        audioRef.current.onended = () => playVengeanceWithMusic();
        audioRef.current.play().catch(() => setTimeout(playVengeanceWithMusic, 1000));
      } else {
        setTimeout(playVengeanceWithMusic, 2000);
      }
    } catch (e) {
      console.error("TTS error:", e);
      setTimeout(playVengeanceWithMusic, 2000);
    }
  }, [playVengeanceWithMusic]);

  // Start sequence on mount
  useEffect(() => {
    if (hasSpokenRef.current) return;
    hasSpokenRef.current = true;
    
    // Start Loona's warning immediately
    playWarning();
    
    // Phase timings
    setTimeout(() => setPhase("riddler"), 4000);
    setTimeout(() => setPhase("hunt"), 9000);
    setTimeout(() => setPhase("terror"), 12000);
    setTimeout(() => setPhase("vengeance"), 17000);
    setTimeout(() => setPhase("batman"), 21000);
    setTimeout(() => {
      setPhase("countdown");
      stopAudio();
    }, 26000);

    return () => {
      [audioRef, voiceRef, musicRef].forEach(ref => {
        if (ref.current) { ref.current.pause(); ref.current = null; }
      });
      stopAudio();
    };
  }, [stopAudio, playWarning]);

  // Countdown
  useEffect(() => {
    if (phase === "countdown" && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (phase === "countdown" && countdown === 0) {
      onComplete();
    }
  }, [phase, countdown, onComplete]);

  // Generate rain
  const rainDrops = Array.from({ length: 150 }, (_, i) => ({
    id: i,
    delay: Math.random() * 3,
    left: Math.random() * 100,
    speed: 0.8 + Math.random() * 0.8,
  }));

  const isTerrorPhase = phase === "terror" || phase === "vengeance" || phase === "batman";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ 
        opacity: 1,
        x: screenShake ? (Math.random() - 0.5) * 40 : 0,
        y: screenShake ? (Math.random() - 0.5) * 30 : 0,
        rotate: screenShake ? (Math.random() - 0.5) * 2 : 0,
      }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center overflow-hidden"
    >
      {/* RAIN - Always visible */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-10">
        {rainDrops.map((drop) => (
          <RainDrop key={drop.id} delay={drop.delay} left={drop.left} speed={drop.speed} />
        ))}
      </div>

      {/* SKULL JUMPSCARE */}
      <AnimatePresence>
        {showSkull && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1.5 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center bg-black z-[500]"
          >
            <Skull className="w-96 h-96 text-red-600" style={{ filter: "drop-shadow(0 0 80px #ff0000)" }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* RED FLASH */}
      <AnimatePresence>
        {flashRed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-red-600 pointer-events-none z-[400]"
          />
        )}
      </AnimatePresence>

      {/* BLACK FLASH */}
      <AnimatePresence>
        {flashBlack && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black pointer-events-none z-[450]"
          />
        )}
      </AnimatePresence>

      {/* RGB Glitch during terror */}
      {glitchActive && isTerrorPhase && (
        <>
          <motion.div className="absolute inset-0 bg-red-500/30 pointer-events-none z-30" style={{ transform: `translateX(${Math.random() * 20 - 10}px)` }} />
          <motion.div className="absolute inset-0 bg-blue-500/20 pointer-events-none z-30" style={{ transform: `translateX(${Math.random() * -20 + 10}px)` }} />
        </>
      )}

      {/* Red glow from bottom */}
      <motion.div
        className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none z-5"
        animate={{
          background: isTerrorPhase ? [
            "linear-gradient(to top, rgba(200,0,0,0.6) 0%, transparent 100%)",
            "linear-gradient(to top, rgba(255,0,0,0.8) 0%, transparent 100%)",
            "linear-gradient(to top, rgba(200,0,0,0.6) 0%, transparent 100%)",
          ] : [
            "linear-gradient(to top, rgba(150,0,0,0.3) 0%, transparent 100%)",
            "linear-gradient(to top, rgba(200,0,0,0.4) 0%, transparent 100%)",
            "linear-gradient(to top, rgba(150,0,0,0.3) 0%, transparent 100%)",
          ],
        }}
        transition={{ duration: isTerrorPhase ? 0.2 : 3, repeat: Infinity }}
      />

      {/* Vignette - darker during terror */}
      <div 
        className="absolute inset-0 pointer-events-none z-20"
        style={{
          background: isTerrorPhase 
            ? "radial-gradient(circle at center, transparent 10%, rgba(80,0,0,0.8) 70%, rgba(0,0,0,1) 100%)"
            : "radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.8) 100%)",
        }}
      />

      {/* Scanlines */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-30 z-25"
        style={{
          background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.4) 0px, rgba(0,0,0,0.4) 1px, transparent 1px, transparent 3px)",
        }}
      />

      {/* Corner indicators */}
      <div className="absolute top-6 left-6 z-60 space-y-3">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: isTerrorPhase ? 0.2 : 2, repeat: Infinity }} className="flex items-center gap-2 text-red-600 text-xs font-mono tracking-wider">
          <Camera className="w-3 h-3" /> REC
        </motion.div>
      </div>
      <div className="absolute top-6 right-6 z-60">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: isTerrorPhase ? 0.15 : 2.5, repeat: Infinity }} className="flex items-center gap-2 text-red-600 text-xs font-mono tracking-wider">
          <Target className="w-3 h-3" /> LOCKED
        </motion.div>
      </div>
      <div className="absolute bottom-6 left-6 z-60">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: isTerrorPhase ? 0.25 : 1.8, repeat: Infinity }} className="flex items-center gap-2 text-red-600 text-xs font-mono tracking-wider">
          <MapPin className="w-3 h-3" /> TRACED
        </motion.div>
      </div>
      <div className="absolute bottom-6 right-6 z-60">
        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: isTerrorPhase ? 0.18 : 2.2, repeat: Infinity }} className="flex items-center gap-2 text-red-600 text-xs font-mono tracking-wider">
          <Fingerprint className="w-3 h-3" /> CAPTURED
        </motion.div>
      </div>

      {/* PHASE: DARKNESS */}
      <AnimatePresence>
        {phase === "darkness" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center z-50">
            <div className="max-w-2xl px-8 text-center">
              <motion.p className="text-xl text-red-600/90 font-mono uppercase tracking-widest" style={{ textShadow: "0 0 30px rgba(220,34,34,0.5)" }}>
                {typedText}
                <motion.span animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.8, repeat: Infinity }}>_</motion.span>
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: RIDDLER */}
      <AnimatePresence>
        {phase === "riddler" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex items-center justify-center z-50">
            {[...Array(15)].map((_, i) => (
              <motion.div key={i} className="absolute text-red-600/20 font-bold select-none"
                style={{ fontSize: `${50 + Math.random() * 80}px`, left: `${5 + Math.random() * 90}%`, top: `${5 + Math.random() * 90}%` }}
                animate={{ opacity: [0.1, 0.4, 0.1], y: [0, -30, 0], rotate: [0, 10, -10, 0] }}
                transition={{ duration: 3, repeat: Infinity, delay: i * 0.2 }}
              >?</motion.div>
            ))}
            <motion.div className="text-center z-10" key={riddlerIndex} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }} transition={{ duration: 0.4 }}>
              <h1 className="text-5xl md:text-7xl font-bold text-red-600 uppercase tracking-widest" style={{ textShadow: "0 0 60px rgba(220,34,34,0.7)" }}>
                {RIDDLER_MESSAGES[riddlerIndex]}
              </h1>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: HUNT - Eye watching */}
      <AnimatePresence>
        {phase === "hunt" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center z-50">
            <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 1.5, repeat: Infinity }}>
              <Eye className="w-48 h-48 text-red-600" style={{ filter: "drop-shadow(0 0 60px rgba(220,34,34,0.9))" }} />
            </motion.div>
            <motion.p className="mt-8 text-4xl text-red-600 uppercase tracking-[0.4em] font-bold"
              animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.05, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              style={{ textShadow: "0 0 40px rgba(220,34,34,0.7)" }}
            >I SEE YOU</motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: TERROR - MAXIMUM FEAR */}
      <AnimatePresence>
        {phase === "terror" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center z-50">
            {/* Crosshair targeting */}
            <motion.div className="absolute inset-0 flex items-center justify-center" animate={{ rotate: [0, 360] }} transition={{ duration: 3, repeat: Infinity, ease: "linear" }}>
              <Crosshair className="w-80 h-80 text-red-600/50" />
            </motion.div>
            
            {/* Exploding icons */}
            {[...Array(16)].map((_, i) => (
              <motion.div key={i} className="absolute"
                animate={{ 
                  opacity: [0, 1, 0], 
                  scale: [0.5, 2, 0.5], 
                  x: Math.cos(i * 22.5 * Math.PI / 180) * 250,
                  y: Math.sin(i * 22.5 * Math.PI / 180) * 200,
                  rotate: [0, 720],
                }}
                transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.05 }}
                style={{ left: "50%", top: "50%", color: "#dc2626" }}
              >
                {i % 4 === 0 ? <Skull className="w-12 h-12" /> : i % 4 === 1 ? <AlertTriangle className="w-12 h-12" /> : i % 4 === 2 ? <Ban className="w-12 h-12" /> : <X className="w-12 h-12" />}
              </motion.div>
            ))}

            <motion.h1 className="text-6xl md:text-8xl font-bold text-red-600 uppercase tracking-widest z-20"
              animate={{ scale: [1, 1.1, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 0.15, repeat: Infinity }}
              style={{ textShadow: "0 0 80px #ff0000, 0 0 120px #ff0000" }}
            >{TERROR_MESSAGES[terrorIndex]}</motion.h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: VENGEANCE - Bat symbol glitching */}
      <AnimatePresence>
        {phase === "vengeance" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center z-50">
            {/* Multiple glitched bat symbols */}
            <div className="relative">
              {[...Array(5)].map((_, i) => (
                <motion.img key={i} src={batSymbolImage} alt="" className="absolute w-[400px] h-auto"
                  style={{ filter: `hue-rotate(${i * 40}deg)`, mixBlendMode: "screen", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }}
                  animate={{ x: [(i-2) * 15, (i-2) * -15, (i-2) * 15], opacity: [0.3, 0.6, 0.3] }}
                  transition={{ duration: 0.05, repeat: Infinity }}
                />
              ))}
              <motion.img src={batSymbolImage} alt="Bat Symbol" className="w-[400px] h-auto relative z-10"
                animate={{ 
                  filter: ["brightness(1) drop-shadow(0 0 60px #ff0000)", "brightness(2) drop-shadow(0 0 100px #ff0000)", "brightness(0.5) drop-shadow(0 0 40px #ff0000)"],
                  scale: [1, 1.05, 1],
                }}
                transition={{ duration: 0.1, repeat: Infinity }}
              />
            </div>
            <motion.h1 className="mt-8 text-5xl md:text-7xl font-bold text-red-600 uppercase tracking-widest"
              animate={{ opacity: [1, 0.3, 1], scale: [1, 1.1, 1] }}
              transition={{ duration: 0.2, repeat: Infinity }}
              style={{ textShadow: "0 0 60px #ff0000, 0 0 100px #ff0000" }}
            >{TERROR_MESSAGES[terrorIndex]}</motion.h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: BATMAN - Final reveal */}
      <AnimatePresence>
        {phase === "batman" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black">
            <motion.img src={batSymbolImage} alt="Bat Symbol" className="w-[500px] md:w-[600px] h-auto"
              style={{ filter: `brightness(${0.2 + batReveal * 0.018}) drop-shadow(0 0 ${batReveal * 1.5}px rgba(220,34,34,0.9))` }}
            />
            <motion.h1 className="mt-10 text-6xl md:text-8xl font-bold text-red-600 uppercase tracking-widest"
              initial={{ opacity: 0 }}
              animate={{ opacity: batReveal > 40 ? 1 : 0 }}
              style={{ textShadow: "0 0 80px rgba(220,34,34,0.8)" }}
            >VENGEANCE</motion.h1>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHASE: COUNTDOWN */}
      <AnimatePresence>
        {phase === "countdown" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center z-50">
            <div className="relative w-48 h-48">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="96" cy="96" r="88" stroke="#1a0000" strokeWidth="4" fill="none" />
                <motion.circle cx="96" cy="96" r="88" stroke="#d22" strokeWidth="4" fill="none" strokeLinecap="round"
                  initial={{ pathLength: 1 }}
                  animate={{ pathLength: countdown / 30 }}
                  transition={{ duration: 1 }}
                  style={{ filter: "drop-shadow(0 0 15px rgba(220,34,34,0.7))" }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.span key={countdown} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  className="text-6xl font-bold text-red-600" style={{ textShadow: "0 0 40px rgba(220,34,34,0.6)" }}
                >{countdown}</motion.span>
              </div>
            </div>
            <motion.img src={batSymbolImage} alt="Bat Symbol" className="mt-8 w-32 h-auto"
              animate={{ opacity: [0.3, 0.6, 0.3], filter: ["brightness(0.5)", "brightness(0.9)", "brightness(0.5)"] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <motion.p className="mt-6 text-lg text-red-600/80 uppercase tracking-[0.3em]"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >LOCKDOWN ACTIVE</motion.p>
            <p className="mt-2 text-sm text-red-600/50 uppercase tracking-wider">{countdown} seconds remaining</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function PasswordGate({ onAuthenticated }: PasswordGateProps) {
  const [password, setPassword] = useState("");
  const [secretWord, setSecretWord] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [keypadTarget, setKeypadTarget] = useState<"password" | "secret">("password");
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutActive, setLockoutActive] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (lockoutActive) return;
    setLoading(true);
    setError(false);
    try {
      const res = await apiRequest("POST", "/api/auth", { password, secretWord });
      const data = await res.json();
      if (data.success) {
        sessionStorage.setItem("batcomputer_auth", "true");
        setFailedAttempts(0);
        onAuthenticated();
      } else {
        const newAttempts = failedAttempts + 1;
        setFailedAttempts(newAttempts);
        setError(true);
        setPassword("");
        setSecretWord("");
        if (newAttempts >= 3) setLockoutActive(true);
      }
    } catch {
      const newAttempts = failedAttempts + 1;
      setFailedAttempts(newAttempts);
      setError(true);
      setPassword("");
      setSecretWord("");
      if (newAttempts >= 3) setLockoutActive(true);
    } finally {
      setLoading(false);
    }
  };

  const handleLockoutComplete = useCallback(() => {
    setLockoutActive(false);
    setFailedAttempts(0);
    setError(false);
  }, []);

  const openKeypad = useCallback((target: "password" | "secret") => {
    setKeypadTarget(target);
    setKeypadOpen(true);
  }, []);

  const handleKeypadSubmit = useCallback((value: string) => {
    if (keypadTarget === "password") setPassword(value);
    else setSecretWord(value);
    setKeypadOpen(false);
  }, [keypadTarget]);

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono flex items-center justify-center">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />
      <AnimatePresence>{lockoutActive && <SecurityLockout onComplete={handleLockoutComplete} />}</AnimatePresence>
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md p-8">
        <div className="border border-[#3a0000] bg-[#0b0b0b]/90 p-8">
          <div className="flex flex-col items-center gap-6">
            <motion.div animate={{ boxShadow: ["0 0 20px #d22", "0 0 40px #d22", "0 0 20px #d22"] }} transition={{ duration: 2, repeat: Infinity }} className="w-20 h-20 border-2 border-[#d22] rounded-full flex items-center justify-center">
              <Lock className="w-10 h-10" />
            </motion.div>
            <div className="text-center">
              <h1 className="text-2xl font-bold uppercase tracking-widest mb-2">BATCOMPUTER</h1>
              <p className="text-xs text-[#d22]/60 uppercase tracking-wider">Authorized Personnel Only</p>
            </div>
            <form onSubmit={handleSubmit} className="w-full space-y-4">
              <div className="space-y-2">
                <label className="text-xs text-[#d22]/60 uppercase tracking-wider">Access Code</label>
                <div className="relative">
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" className="bg-black/50 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30 text-center tracking-widest pr-12" autoFocus data-testid="input-password" />
                  <button type="button" onClick={() => openKeypad("password")} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#d22]/50 hover:text-[#d22] transition-colors" data-testid="button-keypad-password">
                    <Keyboard className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs text-[#d22]/60 uppercase tracking-wider">Secret Word</label>
                <div className="relative">
                  <Input type="password" value={secretWord} onChange={(e) => setSecretWord(e.target.value)} placeholder="Enter secret word" className="bg-black/50 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30 text-center tracking-widest pr-12" data-testid="input-secret-word" />
                  <button type="button" onClick={() => openKeypad("secret")} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#d22]/50 hover:text-[#d22] transition-colors" data-testid="button-keypad-secret">
                    <Keyboard className="w-5 h-5" />
                  </button>
                </div>
              </div>
              {error && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-center gap-2 text-red-500 text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  <span>ACCESS DENIED {failedAttempts > 0 && `(${failedAttempts}/3)`}</span>
                </motion.div>
              )}
              <Button type="submit" disabled={!password || !secretWord || loading || lockoutActive} className="w-full bg-[#3a0000] hover:bg-[#5a0000] border border-[#d22]/50" data-testid="button-login">
                {loading ? "AUTHENTICATING..." : "AUTHENTICATE"}
              </Button>
            </form>
            <p className="text-[8px] text-[#d22]/30 uppercase tracking-widest text-center">Wayne Enterprises Security Protocol</p>
          </div>
        </div>
      </motion.div>
      <BatKeypad isOpen={keypadOpen} onClose={() => setKeypadOpen(false)} onSubmit={handleKeypadSubmit} mode="alphanumeric" title={keypadTarget === "password" ? "ENTER ACCESS CODE" : "ENTER SECRET WORD"} masked={true} />
    </div>
  );
}
