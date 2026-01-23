import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { BatSymbol, BatDivider } from "@/components/BatSymbol";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Brain, Send, Loader2, Power, ArrowLeft, Plus, Trash2, MessageSquare, Mic, MicOff, Volume2, VolumeX, Square, Ear, EarOff, Cpu, Database, Activity, Zap, Shield, Server, HardDrive, Wifi, Radio, Image, X, Camera } from "lucide-react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAppContext } from "@/App";
import { apiRequest } from "@/lib/queryClient";

function DataStream({ delay = 0 }: { delay?: number }) {
  const [chars, setChars] = useState<string[]>([]);
  
  useEffect(() => {
    const hexChars = "0123456789ABCDEF";
    const interval = setInterval(() => {
      setChars(prev => {
        const newChars = [...prev, hexChars[Math.floor(Math.random() * hexChars.length)]];
        return newChars.slice(-12);
      });
    }, 100 + delay);
    return () => clearInterval(interval);
  }, [delay]);
  
  return (
    <div className="font-mono text-[8px] text-[#d22]/30 tracking-widest overflow-hidden whitespace-nowrap">
      {chars.join("")}
    </div>
  );
}

function SystemMetric({ label, value, unit, icon: Icon, pulse = false }: { 
  label: string; 
  value: string | number; 
  unit?: string;
  icon: React.ElementType;
  pulse?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 text-[10px]">
      <Icon className={`w-3 h-3 text-[#d22]/50 ${pulse ? 'animate-pulse' : ''}`} />
      <span className="text-[#d22]/40 uppercase">{label}:</span>
      <span className={`text-[#d22] ${pulse ? 'animate-pulse' : ''}`}>{value}{unit}</span>
    </div>
  );
}

function HexGrid() {
  return (
    <svg className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="hexagons" width="50" height="43.4" patternUnits="userSpaceOnUse" patternTransform="scale(0.5)">
          <polygon fill="none" stroke="#d22" strokeWidth="0.5" points="24.8,22 37.3,29.2 37.3,43.7 24.8,50.9 12.3,43.7 12.3,29.2" transform="translate(-12.3, -22)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hexagons)"/>
    </svg>
  );
}

function CoreVisualizer({ active = false }: { active?: boolean }) {
  return (
    <div className="relative w-20 h-20 flex items-center justify-center">
      <motion.div 
        className="absolute inset-0 border border-[#d22]/20 rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
      />
      <motion.div 
        className="absolute inset-2 border border-[#d22]/30 rounded-full"
        animate={{ rotate: -360 }}
        transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
      />
      <motion.div 
        className="absolute inset-4 border border-[#d22]/40 rounded-full"
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
      />
      <div className={`w-8 h-8 rounded-full bg-[#d22]/20 border border-[#d22]/50 flex items-center justify-center ${active ? 'animate-pulse shadow-[0_0_20px_rgba(221,34,34,0.5)]' : ''}`}>
        <Cpu className="w-4 h-4 text-[#d22]" />
      </div>
    </div>
  );
}

interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface Conversation {
  id: number;
  title: string;
  createdAt: string;
  messages?: Message[];
}

interface SpeechRecognitionResult {
  transcript: string;
  isFinal: boolean;
}

interface SpeechRecognitionEvent {
  results: {
    [index: number]: {
      [index: number]: SpeechRecognitionResult;
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function Oracle() {
  const { shutdown } = useAppContext();
  const queryClient = useQueryClient();
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [superHearing, setSuperHearing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ dataUrl: string; file: File } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const lastSpokenRef = useRef<string>("");
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const { data: activeConversation } = useQuery<Conversation>({
    queryKey: ["/api/conversations", activeConversationId],
    enabled: activeConversationId !== null,
  });

  const createConversation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/conversations", { title: "New Analysis" });
      return res.json();
    },
    onSuccess: (data: Conversation) => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      setActiveConversationId(data.id);
    },
  });

  const deleteConversation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      if (activeConversationId) {
        setActiveConversationId(null);
      }
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages, streamingContent]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pendingAudioRef = useRef<string | null>(null);

  // Unlock audio context on iOS by playing silent audio on first user interaction
  const unlockAudio = useCallback(() => {
    if (audioUnlocked) return;
    
    try {
      // Create and play a silent audio context to unlock iOS audio
      const ctx = new (window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext)();
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      
      // Also create a silent audio element
      const silentAudio = new Audio("data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWGluZwAAAA8AAAACAAABhgC7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7u7v////////////////////////////////");
      silentAudio.volume = 0.01;
      silentAudio.play().then(() => {
        silentAudio.pause();
        setAudioUnlocked(true);
        console.log("Audio unlocked successfully");
      }).catch(() => {
        // Fallback - mark as unlocked anyway
        setAudioUnlocked(true);
      });
    } catch (e) {
      setAudioUnlocked(true);
    }
  }, [audioUnlocked]);

  // Unlock audio on first interaction
  useEffect(() => {
    const handleInteraction = () => {
      unlockAudio();
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);
    };
    
    document.addEventListener("click", handleInteraction);
    document.addEventListener("touchstart", handleInteraction);
    
    return () => {
      document.removeEventListener("click", handleInteraction);
      document.removeEventListener("touchstart", handleInteraction);
    };
  }, [unlockAudio]);

  const speak = useCallback(async (text: string) => {
    if (!voiceEnabled || !text || text === lastSpokenRef.current) return;
    
    // Stop any current audio
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    lastSpokenRef.current = text;
    setIsSpeaking(true);
    
    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 1000) }),
      });
      
      if (!response.ok) {
        const errText = await response.text();
        console.error("TTS API error:", errText);
        throw new Error("TTS failed");
      }
      
      const audioBlob = await response.blob();
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      // Set audio properties for better iOS compatibility
      audio.setAttribute("playsinline", "true");
      audio.volume = 1.0;
      
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
      };
      
      audio.onerror = (e) => {
        console.error("Audio element error:", e);
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
        audioRef.current = null;
      };
      
      // Try to play with better error handling
      try {
        await audio.play();
      } catch (playErr) {
        const err = playErr as Error;
        console.error("Audio play failed:", err.name, err.message);
        // Store for retry on next interaction
        pendingAudioRef.current = audioUrl;
        setIsSpeaking(false);
      }
    } catch (error) {
      const err = error as Error;
      console.error("TTS error:", err.name, err.message);
      setIsSpeaking(false);
    }
  }, [voiceEnabled]);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  const sendMessageWithVoice = useCallback(async (messageText: string, imageDataUrl?: string) => {
    if ((!messageText.trim() && !imageDataUrl) || !activeConversationId || isStreaming) return;

    const userMessage = messageText.trim() || (imageDataUrl ? "Analyze this image" : "");
    setInput("");
    setPendingImage(null);
    setIsStreaming(true);
    setStreamingContent("");

    queryClient.setQueryData<Conversation>(
      ["/api/conversations", activeConversationId],
      (old) => old ? {
        ...old,
        messages: [...(old.messages || []), {
          id: Date.now(),
          role: "user" as const,
          content: imageDataUrl ? `[Image attached]\n${userMessage}` : userMessage,
          createdAt: new Date().toISOString(),
        }],
      } : old
    );

    try {
      const response = await fetch(`/api/conversations/${activeConversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage, imageDataUrl }),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.content) {
                  fullContent += data.content;
                  setStreamingContent(fullContent);
                }
                if (data.done) {
                  queryClient.invalidateQueries({ queryKey: ["/api/conversations", activeConversationId] });
                  if (voiceEnabled && fullContent) {
                    speak(fullContent);
                  }
                }
              } catch {}
            }
          }
        }
      }
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
    }
  }, [activeConversationId, isStreaming, queryClient, voiceEnabled, speak]);

  const sendMessage = async () => {
    await sendMessageWithVoice(input, pendingImage?.dataUrl);
  };

  const handleImageSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      alert('Image must be under 10MB');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setPendingImage({ dataUrl, file });
    };
    reader.readAsDataURL(file);
    
    if (e.target) e.target.value = '';
  }, []);

  const handleCameraCapture = useCallback(async () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.capture = 'environment';
      input.onchange = (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            setPendingImage({ dataUrl, file });
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } catch (err) {
      console.error('Camera capture failed:', err);
    }
  }, []);

  const transcribeAudio = useCallback(async (audioBlob: Blob, extension: string = "webm") => {
    setIsTranscribing(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, `recording.${extension}`);
      
      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Transcription failed:", errorData);
        throw new Error(errorData.error || "Transcription failed");
      }
      
      const data = await response.json();
      return data.text || "";
    } catch (error) {
      console.error("Transcription error:", error);
      return "";
    } finally {
      setIsTranscribing(false);
    }
  }, []);

  const startListening = useCallback(async () => {
    // Clear any previous error
    setMicError(null);
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });
      
      audioChunksRef.current = [];
      
      // Try to use webm, fall back to other formats for iPhone compatibility
      let mimeType = "audio/webm";
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = "audio/mp4";
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = "audio/wav";
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = ""; // Let browser pick
          }
        }
      }
      
      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        
        if (audioChunksRef.current.length > 0) {
          // Use the actual mime type from the recorder
          const actualMimeType = mediaRecorder.mimeType || mimeType || "audio/webm";
          const audioBlob = new Blob(audioChunksRef.current, { 
            type: actualMimeType
          });
          
          // Derive the correct file extension from mime type
          let extension = "webm";
          if (actualMimeType.includes("mp4") || actualMimeType.includes("m4a")) {
            extension = "mp4";
          } else if (actualMimeType.includes("wav")) {
            extension = "wav";
          } else if (actualMimeType.includes("ogg")) {
            extension = "ogg";
          }
          
          const transcript = await transcribeAudio(audioBlob, extension);
          if (transcript.trim()) {
            setInput(transcript);
            if (activeConversationId) {
              setTimeout(() => sendMessageWithVoice(transcript), 300);
            }
          }
        }
        
        audioChunksRef.current = [];
      };
      
      mediaRecorder.start();
      setIsListening(true);
    } catch (error) {
      const err = error as Error;
      console.error("Failed to start recording:", err.name, err.message);
      
      // Provide helpful error messages
      let errorMsg = "Microphone access failed. ";
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errorMsg += "Please allow microphone access in your browser settings and reload the page.";
      } else if (err.name === "NotFoundError") {
        errorMsg += "No microphone found on this device.";
      } else if (err.name === "NotReadableError") {
        errorMsg += "Microphone is in use by another application.";
      } else {
        errorMsg += err.message || "Please check permissions.";
      }
      
      setMicError(errorMsg);
      setIsListening(false);
    }
  }, [activeConversationId, sendMessageWithVoice, transcribeAudio]);

  const stopListening = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  }, []);

  const startAudioMonitoring = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      });
      streamRef.current = stream;
      
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);
      analyserRef.current = analyser;
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(Math.min(100, average * 1.5));
        animationFrameRef.current = requestAnimationFrame(updateLevel);
      };
      
      updateLevel();
    } catch (error) {
      const err = error as Error;
      console.error("Audio monitoring error:", err.name, err.message);
    }
  }, []);

  const stopAudioMonitoring = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevel(0);
  }, []);

  const startSuperHearing = useCallback(() => {
    const SpeechRecognitionAPI = (window as Window & { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition || 
      (window as Window & { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      console.error("Speech recognition not supported");
      return;
    }

    setSuperHearing(true);
    startAudioMonitoring();

    const recognition = new (SpeechRecognitionAPI as new () => SpeechRecognitionInstance)();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let transcript = "";
      let isFinal = false;
      
      // Get the latest result only
      const lastResultIndex = event.results.length - 1;
      const result = event.results[lastResultIndex];
      transcript = result[0].transcript;
      isFinal = result.isFinal;
      
      setInput(transcript);

      if (isFinal && transcript.trim() && activeConversationId && !isStreaming && !isSpeaking) {
        setInput("");
        sendMessageWithVoice(transcript);
      }
    };

    recognition.onerror = () => {
      if (superHearing) {
        setTimeout(() => {
          if (superHearing && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch {}
          }
        }, 100);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      if (superHearing && !isSpeaking) {
        setTimeout(() => {
          if (superHearing) {
            try {
              recognition.start();
            } catch {}
          }
        }, 100);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [activeConversationId, isStreaming, isSpeaking, sendMessageWithVoice, startAudioMonitoring, superHearing]);

  const stopSuperHearing = useCallback(() => {
    setSuperHearing(false);
    setIsListening(false);
    stopAudioMonitoring();
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  }, [stopAudioMonitoring]);

  useEffect(() => {
    return () => {
      stopSuperHearing();
    };
  }, [stopSuperHearing]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && superHearing) {
        if (audioContextRef.current?.state === 'suspended') {
          audioContextRef.current.resume();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [superHearing]);

  const parseMessageForImages = (content: string): { text: string; images: string[] } => {
    const imageUrlRegex = /\[IMAGE:\s*(https?:\/\/[^\]\s]+)\]/g;
    const images: string[] = [];
    let match;
    while ((match = imageUrlRegex.exec(content)) !== null) {
      images.push(match[1]);
    }
    const text = content.replace(imageUrlRegex, '').trim();
    
    const standaloneUrlRegex = /(https?:\/\/[^\s]+\.(jpg|jpeg|png|gif|webp)(\?[^\s]*)?)/gi;
    while ((match = standaloneUrlRegex.exec(text)) !== null) {
      if (!images.includes(match[1])) {
        images.push(match[1]);
      }
    }
    
    return { text, images };
  };

  const toggleVoice = () => {
    if (voiceEnabled) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setVoiceEnabled(!voiceEnabled);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const messages = activeConversation?.messages || [];
  const displayMessages = streamingContent
    ? [...messages, { id: -1, role: "assistant" as const, content: streamingContent, createdAt: "" }]
    : messages;

  const hasSpeechRecognition = typeof window !== "undefined" && 
    typeof navigator !== "undefined" && 
    typeof navigator.mediaDevices !== "undefined" &&
    typeof MediaRecorder !== "undefined";

  const [cpuLoad, setCpuLoad] = useState(42);
  const [memUsage, setMemUsage] = useState(67);
  const [neuralSync, setNeuralSync] = useState(98);
  
  useEffect(() => {
    const interval = setInterval(() => {
      setCpuLoad(prev => Math.max(20, Math.min(95, prev + (Math.random() - 0.5) * 10)));
      setMemUsage(prev => Math.max(40, Math.min(90, prev + (Math.random() - 0.5) * 5)));
      setNeuralSync(prev => Math.max(85, Math.min(100, prev + (Math.random() - 0.5) * 3)));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono flex flex-col pb-mobile-nav relative overflow-hidden">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />
      <HexGrid />
      
      {/* Animated corner data streams */}
      <div className="absolute top-0 left-0 p-2 space-y-1 opacity-40 hidden lg:block">
        <DataStream delay={0} />
        <DataStream delay={50} />
        <DataStream delay={100} />
      </div>
      <div className="absolute top-0 right-0 p-2 space-y-1 opacity-40 hidden lg:block text-right">
        <DataStream delay={25} />
        <DataStream delay={75} />
        <DataStream delay={125} />
      </div>

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/98 backdrop-blur-lg border-b-2 border-[#d22]/50 relative overflow-hidden">
        {/* Bat symbol watermark */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.04] pointer-events-none">
          <BatSymbol size="xl" className="w-80 h-40" />
        </div>
        
        {/* Top status bar */}
        <div className="border-b border-[#3a0000]/50 px-4 py-1 flex items-center justify-between text-[8px] tracking-widest uppercase">
          <div className="flex items-center gap-4">
            <span className="text-[#d22]/40">BATCOMPUTER CORE v9.2.1</span>
            <span className="text-[#d22]/30">|</span>
            <span className="flex items-center gap-1">
              <div className={`w-1.5 h-1.5 rounded-full ${isStreaming || isSpeaking ? 'bg-[#d22] animate-pulse shadow-[0_0_6px_#d22]' : 'bg-[#d22]/40'}`} />
              {isStreaming ? 'PROCESSING' : isSpeaking ? 'AUDIO OUTPUT' : 'STANDBY'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-[#d22]/40">
            <span>NEURAL NET: {neuralSync.toFixed(0)}%</span>
            <span>CPU: {cpuLoad.toFixed(0)}%</span>
            <span>MEM: {memUsage.toFixed(0)}%</span>
          </div>
        </div>
        
        <div className="px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div 
                  className="w-14 h-14 border-2 border-[#d22]/60 flex items-center justify-center bg-black/80 relative overflow-hidden"
                  style={{
                    clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))"
                  }}
                >
                  <BatSymbol size="md" className={`${isSpeaking || isStreaming ? "animate-pulse" : ""}`} glow={isSpeaking || isStreaming} />
                  {/* Corner accents */}
                  <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#d22]" />
                  <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#d22]" />
                  <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#d22]" />
                  <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#d22]" />
                </div>
                {(isStreaming || isSpeaking) && (
                  <motion.div 
                    className="absolute -inset-1 border border-[#d22]/30 rounded-sm"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <GlitchText text="LOONA" className="text-2xl font-bold uppercase tracking-[0.3em]" />
                  <div className="px-2 py-0.5 bg-[#d22]/20 border border-[#d22]/40 text-[8px] tracking-widest">
                    SUPERCOMPUTER
                  </div>
                </div>
                <p className="text-xs text-[#d22]/60 tracking-wider mt-0.5">
                  {isTranscribing ? "TRANSCRIBING AUDIO INPUT..." : superHearing && isListening ? "SUPER HEARING ACTIVE..." : isListening ? "VOICE INPUT ACTIVE..." : isSpeaking ? "AUDIO OUTPUT STREAM..." : isStreaming ? "NEURAL PROCESSING..." : "QUANTUM AI NEURAL NETWORK"}
                </p>
                {superHearing && (
                  <div className="flex items-center gap-2 mt-1">
                    <Radio className="w-3 h-3 text-[#d22] animate-pulse" />
                    <div className="w-32 h-2 bg-[#3a0000] overflow-hidden" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 4px 100%)" }}>
                      <motion.div 
                        className="h-full bg-gradient-to-r from-[#d22]/50 to-[#d22]"
                        animate={{ width: `${audioLevel}%` }}
                        transition={{ duration: 0.1 }}
                      />
                    </div>
                    <span className="text-[8px] text-[#d22]/60">{audioLevel.toFixed(0)}dB</span>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* System metrics - hidden on mobile */}
              <div className="hidden md:flex items-center gap-4 mr-4 pr-4 border-r border-[#3a0000]">
                <SystemMetric icon={Cpu} label="CORE" value={cpuLoad.toFixed(0)} unit="%" pulse={isStreaming} />
                <SystemMetric icon={Database} label="MEM" value={memUsage.toFixed(0)} unit="%" />
                <SystemMetric icon={Activity} label="SYNC" value={neuralSync.toFixed(0)} unit="%" pulse={isSpeaking} />
              </div>
              
              {activeConversationId && hasSpeechRecognition && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={superHearing ? stopSuperHearing : startSuperHearing}
                  className={`border-[#3a0000] ${superHearing ? "border-[#d22] bg-[#d22]/20 text-[#d22] animate-pulse shadow-[0_0_10px_rgba(221,34,34,0.3)]" : "text-[#d22]/70"}`}
                  style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                  data-testid="button-super-hearing"
                  title="Super Hearing Mode"
                >
                  {superHearing ? <EarOff className="w-4 h-4" /> : <Ear className="w-4 h-4" />}
                </Button>
              )}
              {isSpeaking && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={stopSpeaking}
                  className="border-[#d22] bg-[#d22]/20 text-[#d22] animate-pulse shadow-[0_0_10px_rgba(221,34,34,0.3)]"
                  style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                  data-testid="button-stop-speaking"
                >
                  <Square className="w-4 h-4" />
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={toggleVoice}
                className={`border-[#3a0000] ${voiceEnabled ? "text-[#d22]" : "text-[#d22]/40"}`}
                style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                data-testid="button-toggle-voice"
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              <Link href="/">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="border-[#3a0000] text-[#d22]/70" 
                  style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                  data-testid="link-dashboard"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" /> Dashboard
                </Button>
              </Link>
              <Button 
                variant="outline" 
                size="icon" 
                onClick={shutdown} 
                className="border-[#3a0000] text-[#d22]/70" 
                style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                data-testid="button-shutdown"
              >
                <Power className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex max-w-6xl mx-auto w-full p-4 gap-4 overflow-hidden">
        <div className="w-72 flex-shrink-0 hidden md:block space-y-4">
          {/* System Status Panel */}
          <div className="border border-[#3a0000] bg-black/40 p-3" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
            <div className="text-[9px] tracking-[0.2em] text-[#d22]/50 uppercase mb-3 flex items-center gap-2">
              <Server className="w-3 h-3" />
              SYSTEM STATUS
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#d22]/50">CPU CORES</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-[#3a0000] overflow-hidden">
                    <motion.div className="h-full bg-[#d22]" animate={{ width: `${cpuLoad}%` }} transition={{ duration: 0.5 }} />
                  </div>
                  <span className="text-[#d22] w-8 text-right">{cpuLoad.toFixed(0)}%</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#d22]/50">MEMORY</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-[#3a0000] overflow-hidden">
                    <motion.div className="h-full bg-[#d22]/80" animate={{ width: `${memUsage}%` }} transition={{ duration: 0.5 }} />
                  </div>
                  <span className="text-[#d22] w-8 text-right">{memUsage.toFixed(0)}%</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-[#d22]/50">NEURAL SYNC</span>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-[#3a0000] overflow-hidden">
                    <motion.div className="h-full bg-[#d22]/60" animate={{ width: `${neuralSync}%` }} transition={{ duration: 0.5 }} />
                  </div>
                  <span className="text-[#d22] w-8 text-right">{neuralSync.toFixed(0)}%</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Terminal Sessions */}
          <div className="border border-[#3a0000] bg-black/40 flex-1" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#3a0000]">
              <div className="text-[9px] tracking-[0.2em] text-[#d22]/50 uppercase flex items-center gap-2">
                <HardDrive className="w-3 h-3" />
                TERMINAL SESSIONS
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => createConversation.mutate()}
                disabled={createConversation.isPending}
                className="h-6 w-6 text-[#d22]/50 hover:text-[#d22]"
                data-testid="button-new-conversation"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <ScrollArea className="h-[calc(100vh-22rem)]">
              <div className="p-2 space-y-1">
                {conversations.length === 0 ? (
                  <div className="text-center py-8">
                    <Database className="w-8 h-8 mx-auto text-[#d22]/20 mb-2" />
                    <p className="text-[10px] text-[#d22]/30 uppercase tracking-wider">No active sessions</p>
                  </div>
                ) : (
                  conversations.map((conv, idx) => (
                    <div
                      key={conv.id}
                      className={`group flex items-center gap-2 p-2 cursor-pointer transition-all ${
                        activeConversationId === conv.id
                          ? "bg-[#d22]/15 border-l-2 border-[#d22]"
                          : "border-l-2 border-transparent hover:border-[#d22]/30 hover:bg-[#d22]/5"
                      }`}
                      onClick={() => setActiveConversationId(conv.id)}
                      data-testid={`conversation-${conv.id}`}
                    >
                      <span className="text-[10px] text-[#d22]/40 font-mono">{String(idx + 1).padStart(2, '0')}</span>
                      <div className="flex-1 min-w-0">
                        <span className="text-xs text-[#d22]/80 truncate block">{conv.title}</span>
                        <span className="text-[8px] text-[#d22]/30 uppercase tracking-wider">
                          {new Date(conv.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteConversation.mutate(conv.id);
                        }}
                        className="h-5 w-5 opacity-0 group-hover:opacity-100 text-[#d22]/40 hover:text-[#d22]"
                        data-testid={`delete-conversation-${conv.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          {activeConversationId ? (
            <div className="flex-1 flex flex-col bg-black/40 border border-[#3a0000] relative overflow-hidden" style={{ clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))" }}>
              {/* Terminal header bar */}
              <div className="flex items-center justify-between px-4 py-2 border-b border-[#3a0000] bg-[#0b0b0b]/80">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-[#d22]/60" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#d22]/40" />
                    <div className="w-2.5 h-2.5 rounded-full bg-[#d22]/20" />
                  </div>
                  <span className="text-[10px] tracking-[0.3em] text-[#d22]/60 uppercase">LOONA CORE TERMINAL</span>
                </div>
                <div className="flex items-center gap-4 text-[8px] tracking-widest text-[#d22]/40">
                  <span>SESSION #{activeConversationId}</span>
                  <span className={`flex items-center gap-1 ${isStreaming ? 'text-[#d22] animate-pulse' : ''}`}>
                    <Activity className="w-3 h-3" />
                    {isStreaming ? 'PROCESSING' : 'READY'}
                  </span>
                </div>
              </div>
              
              {/* Main output area - styled like terminal logs */}
              <ScrollArea className="flex-1 h-[calc(100vh-22rem)]">
                <div className="p-4 space-y-1 font-mono text-sm">
                  <AnimatePresence mode="popLayout">
                    {displayMessages.map((msg, idx) => (
                      <motion.div
                        key={msg.id || idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="group"
                      >
                        {msg.role === "user" ? (
                          <div className="flex items-start gap-2 py-2">
                            <span className="text-[#d22] font-bold select-none">&gt;</span>
                            <span className="text-[#d22]/90">{msg.content}</span>
                          </div>
                        ) : (
                          <div className="py-3 pl-4 border-l-2 border-[#3a0000] my-2">
                            <div className="flex items-center gap-2 mb-2 text-[9px] tracking-widest text-[#d22]/40 uppercase">
                              <Brain className="w-3 h-3" />
                              <span>LOONA ANALYSIS OUTPUT</span>
                              <span className="text-[#d22]/20">|</span>
                              <span>{new Date(msg.createdAt || Date.now()).toLocaleTimeString()}</span>
                            </div>
                            <div className="text-[#d22]/80 whitespace-pre-wrap leading-relaxed">
                              {msg.content}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {isStreaming && !streamingContent && (
                    <motion.div 
                      className="flex items-center gap-3 py-3 pl-4 border-l-2 border-[#d22]/50"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      <div className="flex gap-1">
                        <div className="w-2 h-2 bg-[#d22] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                        <div className="w-2 h-2 bg-[#d22] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                        <div className="w-2 h-2 bg-[#d22] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                      </div>
                      <span className="text-xs uppercase tracking-widest text-[#d22]/60">Processing neural query...</span>
                    </motion.div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </ScrollArea>

              {/* Command input area - styled like terminal input */}
              <div className="border-t-2 border-[#3a0000] bg-[#0b0b0b]/90 p-3">
                {/* Image preview */}
                {pendingImage && (
                  <div className="mb-3 relative inline-block">
                    <img 
                      src={pendingImage.dataUrl} 
                      alt="Pending upload" 
                      className="max-h-24 rounded border border-[#d22]/50"
                    />
                    <button
                      onClick={() => setPendingImage(null)}
                      className="absolute -top-2 -right-2 bg-[#d22] text-black rounded-full p-1 hover:bg-[#f44]"
                      data-testid="button-remove-image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <div className="text-[8px] text-[#d22]/50 mt-1 uppercase tracking-wider">
                      Image attached - type message or send
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  <span className="text-[#d22] font-bold text-lg select-none">&gt;</span>
                  
                  {/* Hidden file input */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                    data-testid="input-file"
                  />
                  
                  {/* Image upload button */}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isStreaming}
                    className="h-8 w-8 text-[#d22]/50 hover:text-[#d22] hover:bg-[#d22]/10"
                    data-testid="button-upload-image"
                    title="Upload image"
                  >
                    <Image className="w-4 h-4" />
                  </Button>
                  
                  {/* Camera capture button (mobile) */}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleCameraCapture}
                    disabled={isStreaming}
                    className="h-8 w-8 text-[#d22]/50 hover:text-[#d22] hover:bg-[#d22]/10"
                    data-testid="button-camera"
                    title="Take photo"
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                  
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={isTranscribing ? "TRANSCRIBING..." : isListening ? "VOICE INPUT ACTIVE..." : pendingImage ? "Describe what to analyze..." : "Enter command..."}
                    className={`flex-1 bg-transparent border-none outline-none text-[#d22] placeholder:text-[#d22]/30 font-mono ${
                      isListening || isTranscribing ? "animate-pulse" : ""
                    }`}
                    disabled={isStreaming || isTranscribing}
                    data-testid="input-message"
                  />
                  <div className="flex items-center gap-2">
                    {hasSpeechRecognition && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={isListening ? stopListening : startListening}
                        disabled={isStreaming || isTranscribing}
                        className={`h-8 w-8 ${
                          isListening || isTranscribing
                            ? "text-[#d22] bg-[#d22]/20 animate-pulse" 
                            : "text-[#d22]/50 hover:text-[#d22]"
                        }`}
                        data-testid="button-voice"
                      >
                        {isTranscribing ? <Loader2 className="w-4 h-4 animate-spin" /> : isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={sendMessage}
                      disabled={(!input.trim() && !pendingImage) || isStreaming}
                      className="h-8 w-8 text-[#d22]/50 hover:text-[#d22] hover:bg-[#d22]/10"
                      data-testid="button-send"
                    >
                      {isStreaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-2 text-[8px] tracking-widest text-[#d22]/30 uppercase flex-wrap">
                  <span>ENTER to execute</span>
                  <span>|</span>
                  <span className="flex items-center gap-1"><Image className="w-2.5 h-2.5" /> Upload image</span>
                  <span>|</span>
                  <span className="flex items-center gap-1"><Camera className="w-2.5 h-2.5" /> Take photo</span>
                  <span>|</span>
                  <span className="flex items-center gap-1"><Mic className="w-2.5 h-2.5" /> Voice input</span>
                  {!audioUnlocked && <span className="text-yellow-500">| Tap screen to enable audio</span>}
                </div>
                {micError && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }} 
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 p-2 bg-red-900/30 border border-red-500/50 text-xs text-red-400"
                  >
                    <div className="flex items-center justify-between">
                      <span>{micError}</span>
                      <Button variant="ghost" size="sm" onClick={() => setMicError(null)} className="h-6 px-2 text-red-400" data-testid="button-dismiss-mic-error">
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>
          ) : (
            <TerminalCard title="LOONA SUPERCOMPUTER" className="flex-1 flex flex-col items-center justify-center relative overflow-hidden">
              {/* Background core visualization */}
              <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
                <motion.div 
                  className="w-96 h-96 border border-[#d22]/20 rounded-full"
                  animate={{ rotate: 360, scale: [1, 1.05, 1] }}
                  transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
                />
              </div>
              
              <div className="text-center space-y-8 py-12 relative z-10">
                <div className="relative mx-auto">
                  <CoreVisualizer active={false} />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-8 h-px bg-gradient-to-r from-transparent to-[#d22]/50" />
                    <GlitchText text="LOONA ONLINE" className="text-3xl font-bold uppercase tracking-[0.4em]" />
                    <div className="w-8 h-px bg-gradient-to-l from-transparent to-[#d22]/50" />
                  </div>
                  <p className="text-sm text-[#d22]/60 tracking-widest uppercase">Quantum Neural Network Ready</p>
                  <p className="text-xs text-[#d22]/40 tracking-wider">Awaiting Command Input</p>
                </div>
                
                {/* System specs */}
                <div className="grid grid-cols-3 gap-6 text-[10px] tracking-wider">
                  <div className="space-y-1">
                    <Server className="w-4 h-4 mx-auto text-[#d22]/40" />
                    <div className="text-[#d22]/60">CORES</div>
                    <div className="text-[#d22]">128 QUANTUM</div>
                  </div>
                  <div className="space-y-1">
                    <Database className="w-4 h-4 mx-auto text-[#d22]/40" />
                    <div className="text-[#d22]/60">MEMORY</div>
                    <div className="text-[#d22]">2.4 PB</div>
                  </div>
                  <div className="space-y-1">
                    <Zap className="w-4 h-4 mx-auto text-[#d22]/40" />
                    <div className="text-[#d22]/60">LATENCY</div>
                    <div className="text-[#d22]">0.003ms</div>
                  </div>
                </div>
                
                <Button
                  onClick={() => createConversation.mutate()}
                  disabled={createConversation.isPending}
                  className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22] px-8 py-3 text-sm tracking-widest uppercase"
                  style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
                  data-testid="button-start-session"
                >
                  {createConversation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <Zap className="w-4 h-4 mr-2" />
                  )}
                  Initialize Session
                </Button>
                
                <div className="flex items-center justify-center gap-6 text-[9px] text-[#d22]/30 uppercase tracking-[0.2em]">
                  <span className="flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Encrypted
                  </span>
                  <span>|</span>
                  <span>GPT-5 Neural Core</span>
                  {hasSpeechRecognition && (
                    <>
                      <span>|</span>
                      <span className="flex items-center gap-1">
                        <Mic className="w-3 h-3" /> Voice Ready
                      </span>
                    </>
                  )}
                </div>
              </div>
            </TerminalCard>
          )}
        </div>
      </main>
    </div>
  );
}
