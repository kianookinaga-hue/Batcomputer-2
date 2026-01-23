import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { VILLAINS, type Villain, pickRandomGreeting, pickRandomIdleTaunt } from "@shared/villains";

// Web Speech API type declarations
interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}
import { Phone, PhoneOff, Send, ArrowLeft, X, Smile, HelpCircle, Cat, Umbrella, CircleDot, Ghost, Skull, ImagePlus, Video, VideoOff, Mic, MicOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useAppContext } from "@/App";

interface Message {
  role: "villain" | "batman";
  content: string;
  imageUrl?: string;
  isTranscript?: boolean;
}

const IDLE_TIMEOUT_MS = 45000;
const MAX_AUTO_TAUNTS = 2;
const MAX_IMAGE_SIZE = 4 * 1024 * 1024; // 4MB
const FRAME_CAPTURE_INTERVAL = 12000; // Capture frame every 12 seconds - gives time for conversation
const INTERRUPTION_CHANCE = 0.10; // 10% chance to interrupt if user is silent
const SILENCE_THRESHOLD_MS = 15000; // 15 seconds of silence before villain might interrupt

function VillainIcon({ iconName, className }: { iconName: string; className?: string }) {
  const iconMap: Record<string, React.ReactNode> = {
    "smile": <Smile className={className} />,
    "help-circle": <HelpCircle className={className} />,
    "cat": <Cat className={className} />,
    "umbrella": <Umbrella className={className} />,
    "circle-half": <CircleDot className={className} />,
    "ghost": <Ghost className={className} />,
    "skull": <Skull className={className} />,
  };
  return <>{iconMap[iconName] || <Skull className={className} />}</>;
}

export default function RoguesGallery() {
  const { villainCall, setInActiveCall } = useAppContext();
  const [selectedVillain, setSelectedVillain] = useState<Villain | null>(null);
  const [inCall, setInCall] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [autoTauntCount, setAutoTauntCount] = useState(0);
  const [villainMood, setVillainMood] = useState("neutral");
  const [pendingImage, setPendingImage] = useState<{ file: File; preview: string } | null>(null);
  
  // Video call state
  const [isVideoCall, setIsVideoCall] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  // Conversation flow tracking - using refs to avoid stale closure in setInterval
  const waitingForUserResponseRef = useRef(false);
  const lastUserSpokeRef = useRef<number>(Date.now());
  const lastVillainSpokeRef = useRef<number>(0);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasStartedFromContext = useRef(false);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Video call refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const frameCaptureRef = useRef<NodeJS.Timeout | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const isSpeakingRef = useRef(false); // Ref to track speaking state for speech recognition

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) {
      clearTimeout(idleTimerRef.current);
    }
  }, []);

  const triggerAutoTaunt = useCallback(async () => {
    if (!selectedVillain || autoTauntCount >= MAX_AUTO_TAUNTS || isLoading) return;
    
    const taunt = pickRandomIdleTaunt(selectedVillain);
    setMessages(prev => [...prev, { role: "villain", content: taunt }]);
    setAutoTauntCount(prev => prev + 1);
  }, [selectedVillain, autoTauntCount, isLoading]);

  const startIdleTimer = useCallback(() => {
    resetIdleTimer();
    if (autoTauntCount >= MAX_AUTO_TAUNTS) return;
    
    idleTimerRef.current = setTimeout(() => {
      triggerAutoTaunt();
    }, IDLE_TIMEOUT_MS);
  }, [resetIdleTimer, autoTauntCount, triggerAutoTaunt]);

  useEffect(() => {
    if (inCall && selectedVillain && !isLoading) {
      startIdleTimer();
    }
    return () => resetIdleTimer();
  }, [inCall, selectedVillain, messages, isLoading, startIdleTimer, resetIdleTimer]);

  useEffect(() => {
    const initFromAcceptedCall = async () => {
      if (villainCall.acceptedVillain && !hasStartedFromContext.current && !selectedVillain) {
        hasStartedFromContext.current = true;
        const villain = villainCall.acceptedVillain;
        setSelectedVillain(villain);
        setInCall(true);
        setAutoTauntCount(0);
        
        try {
          const memoryRes = await fetch(`/api/villain-memory/${villain.id}`);
          const memoryData = await memoryRes.json();
          if (memoryData.memory?.lastMood) {
            setVillainMood(memoryData.memory.lastMood);
          } else {
            setVillainMood("neutral");
          }
        } catch {
          setVillainMood("neutral");
        }
        
        setMessages([{ role: "villain", content: pickRandomGreeting(villain) }]);
      }
    };
    initFromAcceptedCall();
  }, [villainCall.acceptedVillain, selectedVillain]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startCallWith = async (villain: Villain) => {
    setSelectedVillain(villain);
    setInCall(true);
    setInActiveCall(true);
    setAutoTauntCount(0);
    
    try {
      const memoryRes = await fetch(`/api/villain-memory/${villain.id}`);
      const memoryData = await memoryRes.json();
      
      if (memoryData.memory?.lastMood) {
        setVillainMood(memoryData.memory.lastMood);
      } else {
        setVillainMood("neutral");
      }
      
      const greeting = pickRandomGreeting(villain);
      setMessages([{ role: "villain", content: greeting }]);
    } catch {
      setVillainMood("neutral");
      setMessages([{ role: "villain", content: pickRandomGreeting(villain) }]);
    }
  };

  const endCall = async () => {
    resetIdleTimer();
    
    if (selectedVillain && messages.length >= 2) {
      try {
        await apiRequest("POST", "/api/villain-end-call", {
          villainId: selectedVillain.id,
          history: messages,
          mood: villainMood
        });
      } catch {
        // Silent fail - memory save is best effort
      }
    }
    
    setInCall(false);
    setSelectedVillain(null);
    setMessages([]);
    setAutoTauntCount(0);
    setVillainMood("neutral");
    setInActiveCall(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > MAX_IMAGE_SIZE) {
      alert("Image too large. Max 4MB.");
      return;
    }
    
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }
    
    const preview = URL.createObjectURL(file);
    setPendingImage({ file, preview });
  };

  const clearPendingImage = () => {
    if (pendingImage) {
      URL.revokeObjectURL(pendingImage.preview);
      setPendingImage(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const sendMessage = async () => {
    if ((!inputValue.trim() && !pendingImage) || !selectedVillain || isLoading) return;

    resetIdleTimer();
    setAutoTauntCount(0);
    
    // USER SPOKE (text) - reset conversation flow
    lastUserSpokeRef.current = Date.now();
    waitingForUserResponseRef.current = false; // Villain can now respond
    
    const userMessage = inputValue.trim() || (pendingImage ? "[Sent an image]" : "");
    const currentImage = pendingImage;
    
    setInputValue("");
    clearPendingImage();
    setMessages(prev => [...prev, { role: "batman", content: userMessage, imageUrl: currentImage?.preview }]);
    setIsLoading(true);

    try {
      let imageBase64: string | undefined;
      
      if (currentImage) {
        const reader = new FileReader();
        imageBase64 = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(currentImage.file);
        });
      }
      
      const response = await apiRequest("POST", "/api/villain-chat", {
        villainId: selectedVillain.id,
        message: userMessage,
        history: messages,
        mood: villainMood,
        imageBase64
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: "villain", content: data.response }]);
      if (data.mood) {
        setVillainMood(data.mood);
      }
      
      // Track villain speaking and wait for user response
      lastVillainSpokeRef.current = Date.now();
      waitingForUserResponseRef.current = true;
    } catch (error) {
      setMessages(prev => [...prev, { role: "villain", content: "...*static*... connection interrupted..." }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Video call functions
  const startCamera = async (): Promise<boolean> => {
    try {
      console.log("Requesting camera access...");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true
      });
      console.log("Camera stream obtained:", stream.getVideoTracks().length, "video tracks");
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video to be ready and explicitly play
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current;
          if (!video) {
            resolve();
            return;
          }
          
          video.onloadedmetadata = async () => {
            console.log("Video metadata loaded, dimensions:", video.videoWidth, "x", video.videoHeight);
            try {
              await video.play();
              console.log("Video playing successfully");
              resolve();
            } catch (playErr) {
              console.error("Video play failed:", playErr);
              resolve(); // Continue anyway, may work with user interaction
            }
          };
          
          video.onerror = (e) => {
            console.error("Video element error:", e);
            resolve();
          };
          
          // Timeout fallback
          setTimeout(() => {
            console.log("Video load timeout, continuing anyway");
            resolve();
          }, 3000);
        });
      }
      
      setCameraEnabled(true);
      setMicEnabled(true);
      return true;
    } catch (err) {
      console.error("Camera access denied:", err);
      alert("Camera access is required for video calls. Please allow camera permissions and refresh.");
      return false;
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
    setMicEnabled(false);
    stopFrameCapture();
  };

  const startFrameCapture = () => {
    if (frameCaptureRef.current) clearInterval(frameCaptureRef.current);
    
    frameCaptureRef.current = setInterval(() => {
      captureAndAnalyzeFrame();
    }, FRAME_CAPTURE_INTERVAL);
  };

  const stopFrameCapture = () => {
    if (frameCaptureRef.current) {
      clearInterval(frameCaptureRef.current);
      frameCaptureRef.current = null;
    }
  };

  const captureAndAnalyzeFrame = async () => {
    if (!videoRef.current || !canvasRef.current || !selectedVillain || isLoading) return;
    
    // Don't speak if currently speaking
    if (isSpeakingRef.current) return;
    
    // CONVERSATION FLOW: Check if villain should speak or wait
    const now = Date.now();
    const timeSinceUserSpoke = now - lastUserSpokeRef.current;
    const timeSinceVillainSpoke = now - lastVillainSpokeRef.current;
    
    // If waiting for user response and they haven't been silent for long enough, skip
    if (waitingForUserResponseRef.current) {
      // Only allow rare interruption if user has been silent for a while
      if (timeSinceUserSpoke < SILENCE_THRESHOLD_MS) {
        return; // Still waiting for user to respond
      }
      
      // User has been silent - roll for rare interruption
      if (Math.random() > INTERRUPTION_CHANCE) {
        return; // No interruption this time
      }
      // If we get here, villain will interrupt (rare)
    }
    
    // Don't let villain speak too rapidly (at least 5 seconds between)
    if (timeSinceVillainSpoke < 5000) return;
    
    const video = videoRef.current;
    // Ensure video is ready (readyState >= 2 means HAVE_CURRENT_DATA)
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    const imageBase64 = canvas.toDataURL("image/jpeg", 0.7);
    
    // Send frame to villain for vision analysis (silent - no chat message)
    try {
      const response = await fetch("/api/villain-vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          villainId: selectedVillain.id,
          imageBase64,
          mood: villainMood
        })
      });
      
      if (!response.ok) return;
      
      const data = await response.json();
      
      // Only add message if villain has something meaningful to say
      if (data.response && data.response.length > 5) {
        setMessages(prev => [...prev, { role: "villain", content: data.response }]);
        if (data.mood) setVillainMood(data.mood);
        
        // Track when villain spoke and set waiting state
        lastVillainSpokeRef.current = Date.now();
        waitingForUserResponseRef.current = true; // Now wait for user to respond
        
        // Speak the response
        speakVillainResponse(data.response);
      }
    } catch {
      // Silent fail for vision - don't interrupt the call
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in your browser.");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    
    recognition.onresult = (event) => {
      // Skip processing if villain is speaking (prevents feedback loop)
      if (isSpeakingRef.current) {
        return;
      }
      
      let interimTranscript = "";
      let finalTranscript = "";
      
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      
      setTranscript(interimTranscript);
      
      if (finalTranscript) {
        sendVoiceMessage(finalTranscript);
        setTranscript("");
      }
    };
    
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      if (event.error !== "no-speech") {
        setIsListening(false);
      }
    };
    
    recognition.onend = () => {
      // Restart if still in listening mode
      if (isListening && isVideoCall) {
        recognition.start();
      }
    };
    
    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  const stopSpeechRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
    setTranscript("");
  };

  const sendVoiceMessage = async (voiceText: string) => {
    if (!voiceText.trim() || !selectedVillain || isLoading) return;
    
    resetIdleTimer();
    setAutoTauntCount(0);
    
    // USER SPOKE - reset conversation flow
    lastUserSpokeRef.current = Date.now();
    waitingForUserResponseRef.current = false; // Villain can now respond
    
    setMessages(prev => [...prev, { role: "batman", content: voiceText, isTranscript: true }]);
    setIsLoading(true);

    try {
      // Capture current frame for context
      let imageBase64: string | undefined;
      if (videoRef.current && canvasRef.current && cameraEnabled) {
        const ctx = canvasRef.current.getContext("2d");
        if (ctx) {
          canvasRef.current.width = videoRef.current.videoWidth || 640;
          canvasRef.current.height = videoRef.current.videoHeight || 480;
          ctx.drawImage(videoRef.current, 0, 0);
          imageBase64 = canvasRef.current.toDataURL("image/jpeg", 0.7);
        }
      }
      
      const response = await apiRequest("POST", "/api/villain-chat", {
        villainId: selectedVillain.id,
        message: voiceText,
        history: messages,
        mood: villainMood,
        imageBase64,
        isVideoCall: true
      });
      const data = await response.json();
      setMessages(prev => [...prev, { role: "villain", content: data.response }]);
      if (data.mood) setVillainMood(data.mood);
      
      // Track villain speaking and wait for user response
      lastVillainSpokeRef.current = Date.now();
      waitingForUserResponseRef.current = true; // Now wait for user to respond
      
      // Speak the response
      speakVillainResponse(data.response);
    } catch {
      setMessages(prev => [...prev, { role: "villain", content: "...*static*... connection interrupted..." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const speakVillainResponse = async (text: string) => {
    if (isSpeaking || !selectedVillain) return;
    
    setIsSpeaking(true);
    isSpeakingRef.current = true; // Set ref for speech recognition check
    
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          villainId: selectedVillain.id
        })
      });
      
      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          audioRef.current.onended = () => {
            setIsSpeaking(false);
            isSpeakingRef.current = false; // Clear ref when done speaking
            URL.revokeObjectURL(audioUrl);
          };
          audioRef.current.play().catch(() => {
            setIsSpeaking(false);
            isSpeakingRef.current = false;
          });
        }
      } else {
        setIsSpeaking(false);
        isSpeakingRef.current = false;
      }
    } catch {
      setIsSpeaking(false);
      isSpeakingRef.current = false;
    }
  };

  const startVideoCall = async () => {
    // Set video call mode FIRST so the video element renders before we attach stream
    setIsVideoCall(true);
    
    // Small delay to ensure video element is in DOM
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const cameraStarted = await startCamera();
    if (!cameraStarted) {
      // Camera failed, exit video call mode
      setIsVideoCall(false);
      return;
    }
    startFrameCapture();
    startSpeechRecognition();
  };

  const endVideoCall = () => {
    stopFrameCapture();
    stopCamera();
    stopSpeechRecognition();
    setIsVideoCall(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopFrameCapture();
      stopCamera();
      stopSpeechRecognition();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono pb-mobile-nav" data-testid="rogues-gallery-container">
      {!inCall ? (
        <div className="p-4 md:p-6">
          <header className="mb-6 flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" className="text-[#d22]" data-testid="button-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold uppercase tracking-tight" data-testid="text-page-title">Rogues Gallery</h1>
              <p className="text-xs text-[#d22]/60 uppercase tracking-widest">Known Criminal Contacts</p>
            </div>
          </header>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {VILLAINS.map((villain) => (
              <motion.button
                key={villain.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => startCallWith(villain)}
                className="p-4 border-2 text-left transition-all hover-elevate"
                style={{ 
                  backgroundColor: villain.theme.primary,
                  borderColor: villain.theme.secondary + "40",
                }}
                data-testid={`button-call-${villain.id}`}
              >
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center mb-3 border"
                  style={{ borderColor: villain.theme.secondary, color: villain.theme.secondary }}
                >
                  <VillainIcon iconName={villain.icon} className="w-6 h-6" />
                </div>
                <div className="font-bold text-sm" style={{ color: villain.theme.secondary }} data-testid={`text-villain-name-${villain.id}`}>
                  {villain.name}
                </div>
                <div className="text-xs opacity-60 mt-1" style={{ color: villain.theme.secondary }}>
                  Tap to call
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      ) : selectedVillain && (
        <div 
          className="min-h-screen flex flex-col"
          style={{ backgroundColor: selectedVillain.theme.primary }}
          data-testid="villain-chat-container"
        >
          <header 
            className="p-4 border-b-2 flex items-center gap-4"
            style={{ borderColor: selectedVillain.theme.secondary + "40" }}
          >
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center border"
              style={{ borderColor: selectedVillain.theme.secondary, color: selectedVillain.theme.secondary }}
            >
              <VillainIcon iconName={selectedVillain.icon} className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="font-bold" style={{ color: selectedVillain.theme.secondary }} data-testid="text-active-villain">
                {selectedVillain.name}
              </div>
              <div className="text-xs opacity-60 flex items-center gap-1" style={{ color: selectedVillain.theme.secondary }}>
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span data-testid="status-connected">Connected</span>
              </div>
            </div>
            {!isVideoCall ? (
              <Button
                onClick={startVideoCall}
                variant="ghost"
                size="icon"
                style={{ color: selectedVillain.theme.secondary }}
                data-testid="button-start-video"
              >
                <Video className="w-5 h-5" />
              </Button>
            ) : (
              <Button
                onClick={endVideoCall}
                variant="ghost"
                size="icon"
                className="bg-green-500/20"
                style={{ color: "#22c55e" }}
                data-testid="button-end-video"
              >
                <VideoOff className="w-5 h-5" />
              </Button>
            )}
            <Button
              onClick={() => { endVideoCall(); endCall(); }}
              variant="ghost"
              size="icon"
              className="hover:bg-red-500/20"
              style={{ color: "#d22" }}
              data-testid="button-end-call"
            >
              <X className="w-5 h-5" />
            </Button>
          </header>
          
          {/* Hidden elements for video/audio processing */}
          <canvas ref={canvasRef} className="hidden" />
          <audio ref={audioRef} className="hidden" />
          
          {/* Video call overlay */}
          {isVideoCall && (
            <div className="relative border-b-2" style={{ borderColor: selectedVillain.theme.secondary + "40" }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full max-h-48 object-cover bg-black"
                style={{ transform: "scaleX(-1)" }}
                data-testid="video-preview"
              />
              <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center">
                <div className="flex gap-2">
                  <div 
                    className={`px-2 py-1 rounded text-xs flex items-center gap-1 ${isListening ? 'bg-green-500/80' : 'bg-red-500/80'}`}
                  >
                    {isListening ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
                    <span>{isListening ? 'Listening' : 'Muted'}</span>
                  </div>
                  {isSpeaking && (
                    <div className="px-2 py-1 rounded text-xs flex items-center gap-1 bg-purple-500/80">
                      <Volume2 className="w-3 h-3" />
                      <span>Speaking</span>
                    </div>
                  )}
                </div>
                <div className="px-2 py-1 rounded text-xs bg-black/60 text-white">
                  VIDEO CALL
                </div>
              </div>
              {transcript && (
                <div 
                  className="absolute top-2 left-2 right-2 px-2 py-1 rounded text-xs bg-black/70 text-white truncate"
                  data-testid="live-transcript"
                >
                  {transcript}...
                </div>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="chat-messages-container">
            {messages.map((msg, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${msg.role === "batman" ? "justify-end" : "justify-start"}`}
                data-testid={`message-${msg.role}-${idx}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded ${
                    msg.role === "batman" 
                      ? "bg-[#d22] text-black" 
                      : ""
                  }`}
                  style={msg.role === "villain" ? {
                    backgroundColor: selectedVillain.theme.secondary + "20",
                    color: selectedVillain.theme.secondary,
                    border: `1px solid ${selectedVillain.theme.secondary}40`
                  } : {}}
                >
                  {msg.imageUrl && (
                    <img 
                      src={msg.imageUrl} 
                      alt="Sent image" 
                      className="max-w-full max-h-48 rounded mb-2 object-contain"
                      data-testid={`image-${msg.role}-${idx}`}
                    />
                  )}
                  <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                </div>
              </motion.div>
            ))}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
                data-testid="typing-indicator"
              >
                <div
                  className="p-3 rounded"
                  style={{
                    backgroundColor: selectedVillain.theme.secondary + "20",
                    color: selectedVillain.theme.secondary,
                  }}
                >
                  <div className="flex gap-1">
                    <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: selectedVillain.theme.secondary, animationDelay: "0ms" }} />
                    <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: selectedVillain.theme.secondary, animationDelay: "150ms" }} />
                    <span className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: selectedVillain.theme.secondary, animationDelay: "300ms" }} />
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div 
            className="p-4 border-t-2"
            style={{ borderColor: selectedVillain.theme.secondary + "40" }}
          >
            {pendingImage && (
              <div className="mb-2 relative inline-block">
                <img 
                  src={pendingImage.preview} 
                  alt="Pending" 
                  className="max-h-24 rounded border"
                  style={{ borderColor: selectedVillain.theme.secondary + "40" }}
                />
                <button
                  onClick={clearPendingImage}
                  className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs"
                  data-testid="button-clear-image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
            <form 
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="flex gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
                data-testid="input-image-upload"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                style={{ color: selectedVillain.theme.secondary }}
                data-testid="button-add-image"
              >
                <ImagePlus className="w-5 h-5" />
              </Button>
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Respond as Batman..."
                className="flex-1 bg-black/50 border rounded px-4 py-2 text-sm outline-none"
                style={{ 
                  borderColor: selectedVillain.theme.secondary + "40",
                  color: selectedVillain.theme.secondary
                }}
                disabled={isLoading}
                data-testid="input-villain-chat"
              />
              <Button
                type="submit"
                disabled={isLoading || (!inputValue.trim() && !pendingImage)}
                style={{ 
                  backgroundColor: selectedVillain.theme.secondary,
                  color: selectedVillain.theme.primary
                }}
                data-testid="button-send-villain"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
