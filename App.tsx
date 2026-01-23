import { useState, createContext, useContext, useEffect, useRef, useCallback } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/Dashboard";
import Gadgets from "@/pages/Gadgets";
import WatchGadgets from "@/pages/WatchGadgets";
import WebSearch from "@/pages/WebSearch";
import Oracle from "@/pages/Oracle";
import CipherTool from "@/pages/CipherTool";
import FacialRecognition from "@/pages/FacialRecognition";
import HPDDatabase from "@/pages/HPDDatabase";
import PuzzleDecoder from "@/pages/PuzzleDecoder";
import CrimeMap from "@/pages/CrimeMap";
import NewsMonitor from "@/pages/NewsMonitor";
import VoiceChanger from "@/pages/VoiceChanger";
import AudioAnalyzer from "@/pages/AudioAnalyzer";
import QuickLog from "@/pages/QuickLog";
import TrainingSimulator from "@/pages/TrainingSimulator";
import Rataalada from "@/pages/Rataalada";
import RoguesGallery from "@/pages/RoguesGallery";
import BatmanAcademy from "@/pages/BatmanAcademy";
import NotFound from "@/pages/not-found";
import { BootSequence } from "@/components/BootSequence";
import { ShutdownSequence } from "@/components/ShutdownSequence";
import { MobileNav } from "@/components/MobileNav";
import { PasswordGate } from "@/components/PasswordGate";
import { ShakeAlert } from "@/components/ShakeAlert";
import { VILLAINS, type Villain } from "@shared/villains";

type AppState = "auth" | "boot" | "main" | "shutdown";

interface VillainCallState {
  pendingVillain: Villain | null;
  acceptedVillain: Villain | null;
  inActiveCall: boolean;
}

interface RiddlerSessionState {
  activeTab: "riddles" | "anagram" | "wordSearch";
  selectedPuzzleId: string | null;
  userAnswer: string;
  showHint: boolean;
  result: "correct" | "incorrect" | null;
  solvedPuzzles: string[];
  anagramWord: string;
  anagramInput: string;
  anagramResult: "correct" | "incorrect" | null;
}

interface AppContextType {
  shutdown: () => void;
  villainCall: VillainCallState;
  acceptVillainCall: () => void;
  declineVillainCall: () => void;
  setInActiveCall: (active: boolean) => void;
  riddlerSession: RiddlerSessionState;
  setRiddlerSession: React.Dispatch<React.SetStateAction<RiddlerSessionState>>;
  resetRiddlerSession: () => void;
}

const DEFAULT_RIDDLER_SESSION: RiddlerSessionState = {
  activeTab: "riddles",
  selectedPuzzleId: null,
  userAnswer: "",
  showHint: false,
  result: null,
  solvedPuzzles: [],
  anagramWord: "",
  anagramInput: "",
  anagramResult: null,
};

const AppContext = createContext<AppContextType>({ 
  shutdown: () => {},
  villainCall: { pendingVillain: null, acceptedVillain: null, inActiveCall: false },
  acceptVillainCall: () => {},
  declineVillainCall: () => {},
  setInActiveCall: () => {},
  riddlerSession: DEFAULT_RIDDLER_SESSION,
  setRiddlerSession: () => {},
  resetRiddlerSession: () => {},
});

export function useAppContext() {
  return useContext(AppContext);
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/gadgets" component={Gadgets} />
      <Route path="/watch" component={WatchGadgets} />
      <Route path="/search" component={WebSearch} />
      <Route path="/oracle" component={Oracle} />
      <Route path="/cipher" component={CipherTool} />
      <Route path="/facial" component={FacialRecognition} />
      <Route path="/hpd" component={HPDDatabase} />
      <Route path="/puzzle" component={PuzzleDecoder} />
      <Route path="/crimemap" component={CrimeMap} />
      <Route path="/news" component={NewsMonitor} />
      <Route path="/voice" component={VoiceChanger} />
      <Route path="/audio" component={AudioAnalyzer} />
      <Route path="/quicklog" component={QuickLog} />
      <Route path="/training" component={TrainingSimulator} />
      <Route path="/rataalada" component={Rataalada} />
      <Route path="/rogues" component={RoguesGallery} />
      <Route path="/academy" component={BatmanAcademy} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [appState, setAppState] = useState<AppState>(() => {
    if (typeof window !== "undefined" && sessionStorage.getItem("batcomputer_auth") === "true") {
      return "boot";
    }
    return "auth";
  });

  const [villainCall, setVillainCall] = useState<VillainCallState>({
    pendingVillain: null,
    acceptedVillain: null,
    inActiveCall: false,
  });

  const [riddlerSession, setRiddlerSession] = useState<RiddlerSessionState>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("batcomputer_riddler_session");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          return DEFAULT_RIDDLER_SESSION;
        }
      }
    }
    return DEFAULT_RIDDLER_SESSION;
  });
  
  useEffect(() => {
    if (riddlerSession.solvedPuzzles.length > 0 || riddlerSession.selectedPuzzleId) {
      localStorage.setItem("batcomputer_riddler_session", JSON.stringify(riddlerSession));
    }
  }, [riddlerSession]);
  
  const resetRiddlerSession = useCallback(() => {
    setRiddlerSession(DEFAULT_RIDDLER_SESSION);
    localStorage.removeItem("batcomputer_riddler_session");
  }, []);
  
  const villainCallTimerRef = useRef<NodeJS.Timeout | null>(null);

  const scheduleNextVillainCall = useCallback(() => {
    if (villainCallTimerRef.current) {
      clearTimeout(villainCallTimerRef.current);
    }
    const delay = 30000 + Math.random() * 90000;
    villainCallTimerRef.current = setTimeout(() => {
      setVillainCall(prev => {
        if (prev.inActiveCall || prev.pendingVillain) {
          scheduleNextVillainCall();
          return prev;
        }
        const randomVillain = VILLAINS[Math.floor(Math.random() * VILLAINS.length)];
        return { ...prev, pendingVillain: randomVillain };
      });
    }, delay);
  }, []);

  useEffect(() => {
    if (appState === "main") {
      scheduleNextVillainCall();
    }
    return () => {
      if (villainCallTimerRef.current) {
        clearTimeout(villainCallTimerRef.current);
      }
    };
  }, [appState, scheduleNextVillainCall]);

  const acceptVillainCall = useCallback(() => {
    setVillainCall(prev => ({
      pendingVillain: null,
      acceptedVillain: prev.pendingVillain,
      inActiveCall: true,
    }));
  }, []);

  const declineVillainCall = useCallback(() => {
    setVillainCall(prev => ({ ...prev, pendingVillain: null, acceptedVillain: null }));
    scheduleNextVillainCall();
  }, [scheduleNextVillainCall]);

  const setInActiveCall = useCallback((active: boolean) => {
    setVillainCall(prev => ({ 
      ...prev, 
      inActiveCall: active,
      acceptedVillain: active ? prev.acceptedVillain : null
    }));
    if (!active) {
      scheduleNextVillainCall();
    }
  }, [scheduleNextVillainCall]);

  const contextValue: AppContextType = {
    shutdown: () => setAppState("shutdown"),
    villainCall,
    acceptVillainCall,
    declineVillainCall,
    setInActiveCall,
    riddlerSession,
    setRiddlerSession,
    resetRiddlerSession,
  };

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContext.Provider value={contextValue}>
          {appState === "auth" && (
            <PasswordGate onAuthenticated={() => setAppState("boot")} />
          )}
          {appState === "boot" && (
            <BootSequence onComplete={() => setAppState("main")} />
          )}
          {appState === "main" && (
            <>
              <Router />
              <MobileNav />
              <ShakeAlert />
            </>
          )}
          {appState === "shutdown" && (
            <ShutdownSequence onComplete={() => setAppState("main")} />
          )}
          <Toaster />
        </AppContext.Provider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
