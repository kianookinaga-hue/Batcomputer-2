import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { GlitchText } from "@/components/GlitchText";
import { BatSymbol } from "@/components/BatSymbol";
import { useAppContext } from "@/App";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TrainingRecord } from "@shared/schema";
import {
  ArrowLeft,
  Power,
  Zap,
  Brain,
  Eye,
  Target,
  Timer,
  Trophy,
  Play,
  Square,
  RotateCcw,
  ChevronRight,
  Activity,
  Crosshair,
  Shield,
  Clock,
  Award,
  TrendingUp,
  AlertTriangle,
  Ghost,
  Swords,
  Binary,
  Lock,
  Unlock,
  ArrowUp,
  ArrowDown,
  ArrowLeftIcon,
  ArrowRight,
  Circle,
} from "lucide-react";

type TrainingModule = "reaction" | "memory" | "observation" | "tactical" | "stealth" | "combat" | "codebreaker" | "targeting";
type GameState = "idle" | "countdown" | "playing" | "complete";

interface ModuleConfig {
  id: TrainingModule;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const MODULES: ModuleConfig[] = [
  {
    id: "reaction",
    name: "REACTION TIME",
    description: "Test combat reflexes and response speed",
    icon: <Zap className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "memory",
    name: "MEMORY MATRIX",
    description: "Train photographic memory retention",
    icon: <Brain className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "observation",
    name: "OBSERVATION",
    description: "Spot differences and track details",
    icon: <Eye className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "tactical",
    name: "TACTICAL ANALYSIS",
    description: "Make rapid strategic decisions",
    icon: <Target className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "stealth",
    name: "STEALTH INFILTRATION",
    description: "Move through guard patrol windows",
    icon: <Ghost className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "combat",
    name: "COMBAT SEQUENCE",
    description: "Master attack combo patterns",
    icon: <Swords className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "codebreaker",
    name: "CODE BREAKER",
    description: "Decrypt security codes rapidly",
    icon: <Binary className="w-6 h-6" />,
    color: "#d22",
  },
  {
    id: "targeting",
    name: "TARGET PRACTICE",
    description: "Batarang accuracy training",
    icon: <Crosshair className="w-6 h-6" />,
    color: "#d22",
  },
];

function ReactionTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [state, setState] = useState<"waiting" | "ready" | "go" | "early" | "result">("waiting");
  const [startTime, setStartTime] = useState(0);
  const [reactionTime, setReactionTime] = useState(0);
  const [round, setRound] = useState(0);
  const totalRounds = 5;
  const timeoutRef = useRef<NodeJS.Timeout>();
  const attemptsRef = useRef<number[]>([]);

  const startRound = useCallback(() => {
    setState("ready");
    const delay = 2000 + Math.random() * 3000;
    timeoutRef.current = setTimeout(() => {
      setState("go");
      setStartTime(Date.now());
    }, delay);
  }, []);

  const finishTest = useCallback(() => {
    const validAttempts = attemptsRef.current.filter(t => t > 0);
    const avgTime = validAttempts.length > 0 ? Math.round(validAttempts.reduce((a, b) => a + b, 0) / validAttempts.length) : 999;
    const score = Math.max(0, Math.round(1000 - avgTime * 2));
    const accuracy = Math.round((validAttempts.length / totalRounds) * 100);
    const totalDuration = validAttempts.reduce((a, b) => a + b, 0);
    onComplete(score, accuracy, Math.round(totalDuration / 1000));
  }, [onComplete]);

  const handleClick = () => {
    if (state === "waiting") {
      startRound();
    } else if (state === "ready") {
      clearTimeout(timeoutRef.current);
      setState("early");
      setTimeout(() => {
        if (round < totalRounds - 1) {
          setRound(r => r + 1);
          startRound();
        } else {
          finishTest();
        }
      }, 1500);
    } else if (state === "go") {
      const time = Date.now() - startTime;
      setReactionTime(time);
      attemptsRef.current = [...attemptsRef.current, time];
      setState("result");
      setTimeout(() => {
        if (round < totalRounds - 1) {
          setRound(r => r + 1);
          startRound();
        } else {
          finishTest();
        }
      }, 1000);
    } else if (state === "early") {
      return;
    }
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const getBgColor = () => {
    if (state === "ready") return "bg-[#3a0000]";
    if (state === "go") return "bg-[#0a3a0a]";
    if (state === "early") return "bg-[#5a0000]";
    return "bg-black/40";
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-8">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Round {round + 1} of {totalRounds}
        </div>
        <Progress value={((round + 1) / totalRounds) * 100} className="w-48 h-1 mx-auto" />
      </div>

      <motion.div
        className={`w-80 h-80 ${getBgColor()} border-2 border-[#d22]/50 flex items-center justify-center cursor-pointer transition-colors duration-200`}
        style={{ clipPath: "polygon(0 20px, 20px 0, calc(100% - 20px) 0, 100% 20px, 100% calc(100% - 20px), calc(100% - 20px) 100%, 20px 100%, 0 calc(100% - 20px))" }}
        onClick={handleClick}
        whileTap={{ scale: 0.98 }}
        data-testid="reaction-target"
      >
        <div className="text-center">
          {state === "waiting" && (
            <>
              <Crosshair className="w-16 h-16 mx-auto text-[#d22]/40 mb-4" />
              <p className="text-lg text-[#d22]/60 uppercase tracking-widest">Click to Begin</p>
            </>
          )}
          {state === "ready" && (
            <>
              <AlertTriangle className="w-16 h-16 mx-auto text-[#d22] animate-pulse mb-4" />
              <p className="text-xl text-[#d22] uppercase tracking-widest">Wait for Green...</p>
            </>
          )}
          {state === "go" && (
            <>
              <Zap className="w-20 h-20 mx-auto text-green-500 mb-4" />
              <p className="text-2xl text-green-500 uppercase tracking-widest font-bold">CLICK NOW!</p>
            </>
          )}
          {state === "early" && (
            <>
              <AlertTriangle className="w-16 h-16 mx-auto text-[#d22] mb-4" />
              <p className="text-xl text-[#d22] uppercase tracking-widest">Too Early!</p>
            </>
          )}
          {state === "result" && (
            <>
              <Timer className="w-16 h-16 mx-auto text-[#d22] mb-4" />
              <p className="text-4xl text-[#d22] font-bold">{reactionTime}ms</p>
              <p className="text-sm text-[#d22]/60 mt-2 uppercase tracking-wider">
                {reactionTime < 200 ? "EXCEPTIONAL" : reactionTime < 300 ? "EXCELLENT" : reactionTime < 400 ? "GOOD" : "NEEDS WORK"}
              </p>
            </>
          )}
        </div>
      </motion.div>

      {attemptsRef.current.length > 0 && (
        <div className="mt-8 flex gap-4 text-[10px] tracking-widest text-[#d22]/40 uppercase">
          {attemptsRef.current.map((t, i) => (
            <span key={i} className={t < 300 ? "text-green-500/60" : "text-[#d22]/40"}>
              {t}ms
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function MemoryTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [phase, setPhase] = useState<"memorize" | "recall" | "result">("memorize");
  const [grid, setGrid] = useState<boolean[]>([]);
  const [userGrid, setUserGrid] = useState<boolean[]>([]);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [total, setTotal] = useState(0);
  const [startTime] = useState(Date.now());
  const gridSize = 16;
  const maxLevel = 5;

  const generateGrid = useCallback((cellCount: number) => {
    const newGrid = Array(gridSize).fill(false);
    const indices = Array.from({ length: gridSize }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    for (let i = 0; i < cellCount; i++) {
      newGrid[indices[i]] = true;
    }
    return newGrid;
  }, []);

  useEffect(() => {
    const cellCount = level + 2;
    setGrid(generateGrid(cellCount));
    setUserGrid(Array(gridSize).fill(false));
    setPhase("memorize");
    const timer = setTimeout(() => {
      setPhase("recall");
    }, 2000 + level * 500);
    return () => clearTimeout(timer);
  }, [level, generateGrid]);

  const toggleCell = (index: number) => {
    if (phase !== "recall") return;
    setUserGrid(prev => {
      const newGrid = [...prev];
      newGrid[index] = !newGrid[index];
      return newGrid;
    });
  };

  const checkAnswer = () => {
    let correctCount = 0;
    for (let i = 0; i < gridSize; i++) {
      if (grid[i] === userGrid[i]) correctCount++;
    }
    const accuracy = Math.round((correctCount / gridSize) * 100);
    const levelScore = accuracy >= 80 ? 100 * level : Math.round((accuracy / 100) * 50 * level);
    setScore(prev => prev + levelScore);
    setCorrect(prev => prev + (accuracy >= 80 ? 1 : 0));
    setTotal(prev => prev + 1);

    if (level < maxLevel && accuracy >= 70) {
      setLevel(l => l + 1);
    } else {
      const duration = Math.round((Date.now() - startTime) / 1000);
      const finalAccuracy = Math.round(((correct + (accuracy >= 80 ? 1 : 0)) / (total + 1)) * 100);
      onComplete(score + levelScore, finalAccuracy, duration);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-8">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Level {level} of {maxLevel}
        </div>
        <Progress value={(level / maxLevel) * 100} className="w-48 h-1 mx-auto" />
        <div className="mt-4 text-sm text-[#d22]/60">
          {phase === "memorize" ? "MEMORIZE THE PATTERN" : "RECREATE THE PATTERN"}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-8">
        {(phase === "memorize" ? grid : userGrid).map((active, i) => (
          <motion.div
            key={i}
            className={`w-16 h-16 border border-[#d22]/30 cursor-pointer transition-colors ${
              active ? "bg-[#d22]" : "bg-[#3a0000]/30"
            }`}
            style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
            onClick={() => toggleCell(i)}
            whileTap={phase === "recall" ? { scale: 0.95 } : {}}
            data-testid={`memory-cell-${i}`}
          />
        ))}
      </div>

      {phase === "recall" && (
        <Button
          onClick={checkAnswer}
          className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22] uppercase tracking-widest"
          data-testid="button-submit-memory"
        >
          <ChevronRight className="w-4 h-4 mr-2" /> Submit Pattern
        </Button>
      )}

      <div className="mt-6 text-[10px] text-[#d22]/40 uppercase tracking-widest">
        Score: {score}
      </div>
    </div>
  );
}

function ObservationTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [items, setItems] = useState<{ id: number; x: number; y: number; type: string }[]>([]);
  const [targetType, setTargetType] = useState("");
  const [phase, setPhase] = useState<"scan" | "find" | "result">("scan");
  const [clickedItems, setClickedItems] = useState<number[]>([]);
  const maxRounds = 5;
  
  const moduleStartTime = useRef(Date.now());
  const totalTargetsRef = useRef(0);
  const correctHitsRef = useRef(0);
  const scoreRef = useRef(0);
  
  const types = ["square", "circle", "triangle", "diamond"];
  const typeIcons: Record<string, string> = {
    square: "border-2 border-[#d22]",
    circle: "border-2 border-[#d22] rounded-full",
    triangle: "border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-b-[20px] border-b-[#d22]",
    diamond: "border-2 border-[#d22] rotate-45",
  };

  const generateRound = useCallback(() => {
    const newItems: { id: number; x: number; y: number; type: string }[] = [];
    const targetTypeChoice = types[Math.floor(Math.random() * types.length)];
    const targetCount = 2 + round;
    const distractorCount = 8 + round * 2;

    totalTargetsRef.current += targetCount;

    for (let i = 0; i < targetCount; i++) {
      newItems.push({
        id: i,
        x: 10 + Math.random() * 80,
        y: 10 + Math.random() * 80,
        type: targetTypeChoice,
      });
    }
    for (let i = 0; i < distractorCount; i++) {
      const otherTypes = types.filter(t => t !== targetTypeChoice);
      newItems.push({
        id: targetCount + i,
        x: 10 + Math.random() * 80,
        y: 10 + Math.random() * 80,
        type: otherTypes[Math.floor(Math.random() * otherTypes.length)],
      });
    }

    setItems(newItems);
    setTargetType(targetTypeChoice);
    setClickedItems([]);
    setPhase("scan");

    setTimeout(() => setPhase("find"), 3000);
  }, [round]);

  useEffect(() => {
    generateRound();
  }, [round, generateRound]);

  const handleItemClick = (item: { id: number; type: string }) => {
    if (phase !== "find" || clickedItems.includes(item.id)) return;
    
    setClickedItems(prev => [...prev, item.id]);
    
    if (item.type === targetType) {
      scoreRef.current += 50;
      correctHitsRef.current += 1;
      setScore(s => s + 50);
    } else {
      scoreRef.current = Math.max(0, scoreRef.current - 25);
      setScore(s => Math.max(0, s - 25));
    }
  };

  const nextRound = () => {
    if (round < maxRounds - 1) {
      setRound(r => r + 1);
    } else {
      const duration = Math.round((Date.now() - moduleStartTime.current) / 1000);
      const accuracy = totalTargetsRef.current > 0 
        ? Math.round((correctHitsRef.current / totalTargetsRef.current) * 100) 
        : 0;
      onComplete(scoreRef.current, accuracy, duration);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-4">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Round {round + 1} of {maxRounds}
        </div>
        <Progress value={((round + 1) / maxRounds) * 100} className="w-48 h-1 mx-auto" />
      </div>

      <div className="text-center mb-4">
        {phase === "scan" ? (
          <div className="text-lg text-[#d22]/60 uppercase tracking-widest animate-pulse">
            Scanning... Memorize {targetType.toUpperCase()} positions
          </div>
        ) : (
          <div className="flex items-center gap-4 justify-center">
            <span className="text-sm text-[#d22]/60 uppercase tracking-widest">Find all</span>
            <div className={`w-6 h-6 ${typeIcons[targetType]}`} />
            <span className="text-sm text-[#d22]/60 uppercase tracking-widest">shapes</span>
          </div>
        )}
      </div>

      <div 
        className="w-96 h-96 bg-black/40 border border-[#3a0000] relative overflow-hidden"
        style={{ clipPath: "polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))" }}
      >
        {items.map(item => (
          <motion.div
            key={item.id}
            className={`absolute w-6 h-6 cursor-pointer transition-opacity ${typeIcons[item.type]} ${
              phase === "find" && clickedItems.includes(item.id) 
                ? item.type === targetType ? "opacity-100 bg-green-500/50" : "opacity-30"
                : ""
            }`}
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
            onClick={() => handleItemClick(item)}
            whileTap={{ scale: 0.8 }}
          />
        ))}
      </div>

      {phase === "find" && (
        <Button
          onClick={nextRound}
          className="mt-6 bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22] uppercase tracking-widest"
          data-testid="button-next-round"
        >
          <ChevronRight className="w-4 h-4 mr-2" /> {round < maxRounds - 1 ? "Next Round" : "Complete"}
        </Button>
      )}

      <div className="mt-4 text-[10px] text-[#d22]/40 uppercase tracking-widest">
        Score: {score} | Found: {correctHitsRef.current} / {totalTargetsRef.current}
      </div>
    </div>
  );
}

function TacticalTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [scenario, setScenario] = useState<{ question: string; options: string[]; correct: number } | null>(null);
  const [answered, setAnswered] = useState(false);
  const [startTime] = useState(Date.now());
  const maxRounds = 5;

  const scenarios = [
    {
      question: "3 hostiles approaching from the north. 1 civilian between you and them. Best approach?",
      options: ["Direct assault", "Flank from the east", "Create distraction", "Wait for backup"],
      correct: 1,
    },
    {
      question: "Silent alarm triggered. Security response in 45 seconds. Primary target on 3rd floor. Action?",
      options: ["Abort mission", "Rush the objective", "Disable security systems", "Use alternate exit"],
      correct: 2,
    },
    {
      question: "Pursuit through narrow alley. Suspect armed. Dead end 50 meters ahead. Strategy?",
      options: ["Continue pursuit", "Take rooftops", "Radio for intercept", "Use grapnel to cut off"],
      correct: 3,
    },
    {
      question: "Bomb detected. 2 minutes on timer. 4 wires visible. No intel on design. Priority?",
      options: ["Cut red wire", "Evacuate immediately", "Analyze circuitry first", "Contact Gordon"],
      correct: 1,
    },
    {
      question: "Joker spotted with 6 henchmen. Hostage situation. GCPD 5 minutes out. Move?",
      options: ["Wait for GCPD", "Solo infiltration", "Smoke bomb distraction", "Negotiate"],
      correct: 2,
    },
    {
      question: "Riddler trap activated. Room filling with gas. 3 possible exits, 2 are trapped. Clue says 'The truth is never straightforward'. Which exit?",
      options: ["Door A (straight ahead)", "Door B (left)", "Door C (right)", "Ventilation shaft"],
      correct: 1,
    },
    {
      question: "High-speed chase. Batmobile low on fuel. Suspect heading to populated area. Decision?",
      options: ["Continue chase", "Deploy spike strips", "Use EMP", "Call in Batwing"],
      correct: 3,
    },
  ];

  useEffect(() => {
    const randomScenario = scenarios[Math.floor(Math.random() * scenarios.length)];
    setScenario(randomScenario);
    setTimeLeft(10);
    setAnswered(false);
  }, [round]);

  useEffect(() => {
    if (answered || !scenario) return;
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setAnswered(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [answered, scenario]);

  const handleAnswer = (index: number) => {
    if (answered || !scenario) return;
    setAnswered(true);
    
    if (index === scenario.correct) {
      const bonus = timeLeft * 10;
      setScore(s => s + 100 + bonus);
      setCorrect(c => c + 1);
    }
  };

  const nextRound = () => {
    if (round < maxRounds - 1) {
      setRound(r => r + 1);
    } else {
      const duration = Math.round((Date.now() - startTime) / 1000);
      const accuracy = Math.round((correct / maxRounds) * 100);
      onComplete(score, accuracy, duration);
    }
  };

  if (!scenario) return null;

  return (
    <div className="flex-1 flex flex-col p-8 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Scenario {round + 1} of {maxRounds}
        </div>
        <Progress value={((round + 1) / maxRounds) * 100} className="w-48 h-1 mx-auto" />
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="text-[10px] text-[#d22]/40 uppercase tracking-widest">
          Score: {score}
        </div>
        <div className={`flex items-center gap-2 ${timeLeft <= 3 ? "text-[#d22] animate-pulse" : "text-[#d22]/60"}`}>
          <Clock className="w-4 h-4" />
          <span className="text-lg font-bold">{timeLeft}s</span>
        </div>
      </div>

      <div 
        className="bg-black/40 border border-[#3a0000] p-6 mb-6"
        style={{ clipPath: "polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))" }}
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#d22] flex-shrink-0 mt-1" />
          <p className="text-[#d22]/90 leading-relaxed">{scenario.question}</p>
        </div>
      </div>

      <div className="space-y-3">
        {scenario.options.map((option, idx) => (
          <motion.button
            key={idx}
            className={`w-full text-left p-4 border transition-colors ${
              answered
                ? idx === scenario.correct
                  ? "bg-green-900/30 border-green-500/50 text-green-400"
                  : "bg-[#3a0000]/20 border-[#3a0000] text-[#d22]/40"
                : "bg-black/40 border-[#3a0000] text-[#d22]/80 hover:border-[#d22]/50 hover:bg-[#d22]/10"
            }`}
            style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}
            onClick={() => handleAnswer(idx)}
            disabled={answered}
            whileTap={!answered ? { scale: 0.98 } : {}}
            data-testid={`tactical-option-${idx}`}
          >
            <span className="text-[10px] text-[#d22]/40 mr-2">{String.fromCharCode(65 + idx)}.</span>
            {option}
          </motion.button>
        ))}
      </div>

      {answered && (
        <motion.div 
          className="mt-6 text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Button
            onClick={nextRound}
            className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22] uppercase tracking-widest"
            data-testid="button-next-scenario"
          >
            <ChevronRight className="w-4 h-4 mr-2" /> {round < maxRounds - 1 ? "Next Scenario" : "Complete"}
          </Button>
        </motion.div>
      )}
    </div>
  );
}

function StealthTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [phase, setPhase] = useState<"ready" | "patrol" | "safe" | "caught" | "success">("ready");
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [guardPos, setGuardPos] = useState(0);
  const [guardDirection, setGuardDirection] = useState(1);
  const [playerPos, setPlayerPos] = useState(0);
  const [isMoving, setIsMoving] = useState(false);
  const [startTime] = useState(Date.now());
  const maxRounds = 5;
  const targetPos = 100;
  const successfulRoundsRef = useRef(0);

  useEffect(() => {
    if (phase !== "patrol") return;
    
    const interval = setInterval(() => {
      setGuardPos(prev => {
        const newPos = prev + guardDirection * 5;
        if (newPos >= 80 || newPos <= 0) {
          setGuardDirection(d => -d);
        }
        return Math.max(0, Math.min(80, newPos));
      });
    }, 100);
    
    return () => clearInterval(interval);
  }, [phase, guardDirection]);

  useEffect(() => {
    if (phase !== "patrol") return;
    
    const guardLooking = guardPos > 30 && guardPos < 70;
    if (isMoving && guardLooking) {
      setPhase("caught");
      setTimeout(() => nextRound(false), 1500);
    }
  }, [guardPos, isMoving, phase]);

  useEffect(() => {
    if (playerPos >= targetPos && phase === "patrol") {
      setPhase("success");
      successfulRoundsRef.current += 1;
      setScore(s => s + 200 + (round * 50));
      setTimeout(() => nextRound(true), 1000);
    }
  }, [playerPos, phase, round]);

  const startRound = () => {
    setPhase("patrol");
    setPlayerPos(0);
    setGuardPos(0);
    setGuardDirection(1);
    setIsMoving(false);
  };

  const scoreRef = useRef(0);
  
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  const nextRound = (success: boolean) => {
    if (round < maxRounds - 1) {
      setRound(r => r + 1);
      setPhase("ready");
    } else {
      const duration = Math.round((Date.now() - startTime) / 1000);
      const accuracy = Math.round((successfulRoundsRef.current / maxRounds) * 100);
      setTimeout(() => onComplete(scoreRef.current, accuracy, duration), 100);
    }
  };

  const handleMove = () => {
    if (phase !== "patrol") return;
    setIsMoving(true);
    setPlayerPos(p => Math.min(targetPos, p + 15));
    setTimeout(() => setIsMoving(false), 200);
  };

  const guardLooking = guardPos > 30 && guardPos < 70;

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-6">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Infiltration {round + 1} of {maxRounds}
        </div>
        <Progress value={((round + 1) / maxRounds) * 100} className="w-48 h-1 mx-auto" />
      </div>

      {phase === "ready" && (
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Ghost className="w-16 h-16 mx-auto text-[#d22]/40 mb-4" />
          <p className="text-lg text-[#d22]/60 uppercase tracking-widest mb-6">Move when guard looks away</p>
          <Button
            onClick={startRound}
            className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
            data-testid="button-start-stealth"
          >
            <Play className="w-4 h-4 mr-2" /> Begin Infiltration
          </Button>
        </motion.div>
      )}

      {phase === "patrol" && (
        <div className="w-full max-w-md">
          <div className="relative h-32 bg-black/40 border border-[#3a0000] mb-4" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
            <div 
              className="absolute top-2 w-12 h-12 flex items-center justify-center transition-all duration-100"
              style={{ left: `${guardPos}%` }}
            >
              <Eye className={`w-8 h-8 ${guardLooking ? "text-[#d22] animate-pulse" : "text-[#d22]/30"}`} />
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[10px] text-[#d22]/40 uppercase">
              {guardLooking ? "GUARD WATCHING" : "GUARD DISTRACTED"}
            </div>
          </div>

          <div className="relative h-8 bg-black/40 border border-[#3a0000] mb-4">
            <div className="absolute right-2 top-1/2 -translate-y-1/2 text-green-500">
              <Target className="w-5 h-5" />
            </div>
            <motion.div 
              className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 ${isMoving ? "bg-[#d22]" : "bg-[#d22]/60"}`}
              style={{ left: `${playerPos}%`, clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" }}
              animate={{ scale: isMoving ? 1.2 : 1 }}
            />
          </div>

          <Button
            onClick={handleMove}
            className={`w-full ${guardLooking ? "bg-[#5a0000] border-[#d22]" : "bg-[#0a3a0a] border-green-500/50"} hover:opacity-80`}
            data-testid="button-move-stealth"
          >
            {guardLooking ? "DANGER - GUARD WATCHING" : "MOVE NOW"}
          </Button>
        </div>
      )}

      {phase === "caught" && (
        <motion.div className="text-center" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
          <AlertTriangle className="w-20 h-20 mx-auto text-[#d22] animate-pulse mb-4" />
          <p className="text-2xl text-[#d22] uppercase tracking-widest">DETECTED!</p>
        </motion.div>
      )}

      {phase === "success" && (
        <motion.div className="text-center" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
          <Ghost className="w-20 h-20 mx-auto text-green-500 mb-4" />
          <p className="text-2xl text-green-500 uppercase tracking-widest">INFILTRATION COMPLETE</p>
        </motion.div>
      )}

      <div className="mt-6 text-[10px] text-[#d22]/40 uppercase tracking-widest">
        Score: {score}
      </div>
    </div>
  );
}

function CombatTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [phase, setPhase] = useState<"show" | "input" | "result">("show");
  const [sequence, setSequence] = useState<string[]>([]);
  const [userInput, setUserInput] = useState<string[]>([]);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [showIndex, setShowIndex] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [startTime] = useState(Date.now());
  const maxLevel = 6;

  const moves = [
    { id: "up", icon: ArrowUp, label: "STRIKE" },
    { id: "down", icon: ArrowDown, label: "BLOCK" },
    { id: "left", icon: ArrowLeftIcon, label: "DODGE L" },
    { id: "right", icon: ArrowRight, label: "DODGE R" },
  ];

  const generateSequence = useCallback(() => {
    const length = level + 2;
    const newSeq = Array.from({ length }, () => moves[Math.floor(Math.random() * moves.length)].id);
    setSequence(newSeq);
    setUserInput([]);
    setShowIndex(0);
    setPhase("show");
  }, [level]);

  useEffect(() => {
    generateSequence();
  }, [level]);

  useEffect(() => {
    if (phase !== "show") return;
    if (showIndex >= sequence.length) {
      setTimeout(() => setPhase("input"), 500);
      return;
    }
    const timer = setTimeout(() => setShowIndex(i => i + 1), 600);
    return () => clearTimeout(timer);
  }, [phase, showIndex, sequence.length]);

  const handleInput = (moveId: string) => {
    if (phase !== "input") return;
    
    const newInput = [...userInput, moveId];
    setUserInput(newInput);

    if (newInput.length === sequence.length) {
      const isCorrect = newInput.every((m, i) => m === sequence[i]);
      if (isCorrect) {
        setScore(s => s + 100 * level);
        setCorrect(c => c + 1);
        if (level < maxLevel) {
          setTimeout(() => setLevel(l => l + 1), 800);
        } else {
          const duration = Math.round((Date.now() - startTime) / 1000);
          onComplete(score + 100 * level, Math.round(((correct + 1) / maxLevel) * 100), duration);
        }
      } else {
        setPhase("result");
        setTimeout(() => {
          const duration = Math.round((Date.now() - startTime) / 1000);
          onComplete(score, Math.round((correct / level) * 100), duration);
        }, 1500);
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-6">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Combo Level {level}
        </div>
        <Progress value={(level / maxLevel) * 100} className="w-48 h-1 mx-auto" />
      </div>

      <div className="text-center mb-8">
        <p className="text-sm text-[#d22]/60 uppercase tracking-widest">
          {phase === "show" ? "WATCH THE SEQUENCE" : phase === "input" ? "REPEAT THE COMBO" : "COMBO BROKEN"}
        </p>
      </div>

      <div className="flex gap-2 mb-8 h-16">
        {sequence.map((moveId, idx) => {
          const move = moves.find(m => m.id === moveId)!;
          const MoveIcon = move.icon;
          const isShowing = phase === "show" && idx === showIndex - 1;
          const isEntered = phase === "input" && idx < userInput.length;
          const isCorrectInput = isEntered && userInput[idx] === sequence[idx];
          
          return (
            <motion.div
              key={idx}
              className={`w-12 h-12 border flex items-center justify-center ${
                isShowing ? "bg-[#d22] border-[#d22]" : 
                isEntered ? (isCorrectInput ? "bg-green-900/50 border-green-500" : "bg-red-900/50 border-red-500") :
                "bg-black/40 border-[#3a0000]"
              }`}
              animate={isShowing ? { scale: [1, 1.2, 1] } : {}}
            >
              <MoveIcon className={`w-6 h-6 ${isShowing ? "text-white" : "text-[#d22]/40"}`} />
            </motion.div>
          );
        })}
      </div>

      {phase === "input" && (
        <div className="grid grid-cols-4 gap-3">
          {moves.map(move => {
            const MoveIcon = move.icon;
            return (
              <motion.button
                key={move.id}
                className="w-20 h-20 bg-black/40 border border-[#3a0000] flex flex-col items-center justify-center hover:border-[#d22]/50 hover:bg-[#d22]/10"
                onClick={() => handleInput(move.id)}
                whileTap={{ scale: 0.9, backgroundColor: "rgba(221, 34, 34, 0.3)" }}
                data-testid={`combat-${move.id}`}
              >
                <MoveIcon className="w-8 h-8 text-[#d22]" />
                <span className="text-[8px] text-[#d22]/60 mt-1">{move.label}</span>
              </motion.button>
            );
          })}
        </div>
      )}

      {phase === "result" && (
        <motion.div className="text-center" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
          <AlertTriangle className="w-16 h-16 mx-auto text-[#d22] mb-4" />
          <p className="text-xl text-[#d22] uppercase tracking-widest">Wrong Move!</p>
        </motion.div>
      )}

      <div className="mt-6 text-[10px] text-[#d22]/40 uppercase tracking-widest">
        Score: {score}
      </div>
    </div>
  );
}

function CodeBreakerTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [code, setCode] = useState<number[]>([]);
  const [userCode, setUserCode] = useState<number[]>([]);
  const [hints, setHints] = useState<("correct" | "wrong-pos" | "wrong")[]>([]);
  const [attempts, setAttempts] = useState(0);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [startTime] = useState(Date.now());
  const maxRounds = 4;
  const maxAttempts = 6;
  const codeLength = 4;

  const generateCode = useCallback(() => {
    const newCode = Array.from({ length: codeLength }, () => Math.floor(Math.random() * 10));
    setCode(newCode);
    setUserCode([]);
    setHints([]);
    setAttempts(0);
  }, []);

  useEffect(() => {
    generateCode();
  }, [round]);

  const handleDigit = (digit: number) => {
    if (userCode.length >= codeLength) return;
    setUserCode([...userCode, digit]);
  };

  const handleClear = () => {
    setUserCode([]);
  };

  const handleSubmit = () => {
    if (userCode.length !== codeLength) return;
    
    const newHints: ("correct" | "wrong-pos" | "wrong")[] = [];
    const codeUsed = [...code];
    const userUsed = [...userCode];

    for (let i = 0; i < codeLength; i++) {
      if (userCode[i] === code[i]) {
        newHints[i] = "correct";
        codeUsed[i] = -1;
        userUsed[i] = -2;
      }
    }

    for (let i = 0; i < codeLength; i++) {
      if (newHints[i]) continue;
      const foundIdx = codeUsed.indexOf(userCode[i]);
      if (foundIdx !== -1) {
        newHints[i] = "wrong-pos";
        codeUsed[foundIdx] = -1;
      } else {
        newHints[i] = "wrong";
      }
    }

    setHints(newHints);
    setAttempts(a => a + 1);

    if (newHints.every(h => h === "correct")) {
      const bonus = Math.max(0, (maxAttempts - attempts) * 50);
      setScore(s => s + 200 + bonus);
      setSolved(s => s + 1);
      setTimeout(() => {
        if (round < maxRounds - 1) {
          setRound(r => r + 1);
        } else {
          const duration = Math.round((Date.now() - startTime) / 1000);
          onComplete(score + 200 + bonus, Math.round(((solved + 1) / maxRounds) * 100), duration);
        }
      }, 1000);
    } else if (attempts >= maxAttempts - 1) {
      setTimeout(() => {
        if (round < maxRounds - 1) {
          setRound(r => r + 1);
        } else {
          const duration = Math.round((Date.now() - startTime) / 1000);
          onComplete(score, Math.round((solved / maxRounds) * 100), duration);
        }
      }, 1500);
    } else {
      setTimeout(() => {
        setUserCode([]);
        setHints([]);
      }, 800);
    }
  };

  const isSolved = hints.length === codeLength && hints.every(h => h === "correct");

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      <div className="text-center mb-6">
        <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-2">
          Encryption {round + 1} of {maxRounds}
        </div>
        <Progress value={((round + 1) / maxRounds) * 100} className="w-48 h-1 mx-auto" />
      </div>

      <div className="text-center mb-4">
        <p className="text-sm text-[#d22]/60 uppercase tracking-widest">
          Attempts: {attempts} / {maxAttempts}
        </p>
      </div>

      <div className="flex gap-3 mb-6">
        {Array.from({ length: codeLength }).map((_, idx) => (
          <div
            key={idx}
            className={`w-16 h-20 border-2 flex items-center justify-center text-3xl font-bold ${
              hints[idx] === "correct" ? "bg-green-900/50 border-green-500 text-green-400" :
              hints[idx] === "wrong-pos" ? "bg-yellow-900/50 border-yellow-500 text-yellow-400" :
              hints[idx] === "wrong" ? "bg-[#3a0000]/50 border-[#3a0000] text-[#d22]/40" :
              "bg-black/40 border-[#3a0000] text-[#d22]"
            }`}
            style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}
          >
            {userCode[idx] ?? ""}
          </div>
        ))}
      </div>

      {hints.length > 0 && !isSolved && (
        <div className="flex gap-2 mb-4 text-[10px] uppercase tracking-wider">
          <span className="text-green-500">{hints.filter(h => h === "correct").length} correct</span>
          <span className="text-yellow-500">{hints.filter(h => h === "wrong-pos").length} wrong position</span>
        </div>
      )}

      {isSolved && (
        <motion.div className="mb-4" initial={{ scale: 0.8 }} animate={{ scale: 1 }}>
          <Unlock className="w-12 h-12 mx-auto text-green-500" />
          <p className="text-green-500 uppercase tracking-widest mt-2">DECRYPTED</p>
        </motion.div>
      )}

      <div className="grid grid-cols-5 gap-2 mb-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(digit => (
          <motion.button
            key={digit}
            className="w-12 h-12 bg-black/40 border border-[#3a0000] text-[#d22] text-xl font-bold hover:border-[#d22]/50"
            onClick={() => handleDigit(digit)}
            whileTap={{ scale: 0.9 }}
            disabled={isSolved}
            data-testid={`code-digit-${digit}`}
          >
            {digit}
          </motion.button>
        ))}
      </div>

      <div className="flex gap-3">
        <Button
          onClick={handleClear}
          variant="outline"
          className="border-[#3a0000] text-[#d22]/70"
          disabled={isSolved}
          data-testid="button-clear-code"
        >
          Clear
        </Button>
        <Button
          onClick={handleSubmit}
          className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
          disabled={userCode.length !== codeLength || isSolved}
          data-testid="button-submit-code"
        >
          <Lock className="w-4 h-4 mr-2" /> Decrypt
        </Button>
      </div>

      <div className="mt-6 text-[10px] text-[#d22]/40 uppercase tracking-widest">
        Score: {score}
      </div>
    </div>
  );
}

function TargetingTraining({ onComplete }: { onComplete: (score: number, accuracy: number, duration: number) => void }) {
  const [targets, setTargets] = useState<{ id: number; x: number; y: number; hit: boolean; type: "enemy" | "civilian" }[]>([]);
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [totalTargets, setTotalTargets] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameActive, setGameActive] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const targetIdRef = useRef(0);

  useEffect(() => {
    if (!gameActive || timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          setGameActive(false);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [gameActive]);

  useEffect(() => {
    if (!gameActive) return;
    
    const spawnTarget = () => {
      const isEnemy = Math.random() > 0.2;
      const newTarget = {
        id: targetIdRef.current++,
        x: 10 + Math.random() * 80,
        y: 10 + Math.random() * 80,
        hit: false,
        type: isEnemy ? "enemy" as const : "civilian" as const,
      };
      
      setTargets(prev => [...prev.filter(t => !t.hit).slice(-8), newTarget]);
      if (isEnemy) setTotalTargets(t => t + 1);
    };

    const interval = setInterval(spawnTarget, 800);
    spawnTarget();
    
    return () => clearInterval(interval);
  }, [gameActive]);

  useEffect(() => {
    if (!gameActive && timeLeft === 0 && startTime > 0) {
      const duration = Math.round((Date.now() - startTime) / 1000);
      const accuracy = totalTargets > 0 ? Math.round((hits / (hits + misses || 1)) * 100) : 0;
      onComplete(score, accuracy, duration);
    }
  }, [gameActive, timeLeft]);

  const startGame = () => {
    setGameActive(true);
    setTimeLeft(30);
    setScore(0);
    setHits(0);
    setMisses(0);
    setTotalTargets(0);
    setTargets([]);
    setStartTime(Date.now());
    targetIdRef.current = 0;
  };

  const handleTargetClick = (target: { id: number; type: "enemy" | "civilian" }) => {
    if (!gameActive) return;
    
    setTargets(prev => prev.map(t => t.id === target.id ? { ...t, hit: true } : t));
    
    if (target.type === "enemy") {
      setScore(s => s + 25);
      setHits(h => h + 1);
    } else {
      setScore(s => Math.max(0, s - 50));
      setMisses(m => m + 1);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8">
      {!gameActive && timeLeft === 30 && (
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Crosshair className="w-16 h-16 mx-auto text-[#d22]/40 mb-4" />
          <h3 className="text-xl uppercase tracking-widest mb-2">Batarang Training</h3>
          <p className="text-sm text-[#d22]/60 mb-6">Hit enemies (red). Avoid civilians (green).</p>
          <Button
            onClick={startGame}
            className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22]"
            data-testid="button-start-targeting"
          >
            <Play className="w-4 h-4 mr-2" /> Begin Training
          </Button>
        </motion.div>
      )}

      {(gameActive || timeLeft < 30) && timeLeft > 0 && (
        <>
          <div className="flex items-center justify-between w-full max-w-md mb-4">
            <div className="text-[10px] text-[#d22]/40 uppercase tracking-widest">
              Score: {score}
            </div>
            <div className={`flex items-center gap-2 ${timeLeft <= 5 ? "text-[#d22] animate-pulse" : "text-[#d22]/60"}`}>
              <Clock className="w-4 h-4" />
              <span className="text-lg font-bold">{timeLeft}s</span>
            </div>
            <div className="text-[10px] text-[#d22]/40 uppercase tracking-widest">
              Hits: {hits}
            </div>
          </div>

          <div 
            className="w-96 h-96 bg-black/40 border border-[#3a0000] relative overflow-hidden cursor-crosshair"
            style={{ clipPath: "polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))" }}
          >
            <AnimatePresence>
              {targets.filter(t => !t.hit).map(target => (
                <motion.div
                  key={target.id}
                  className={`absolute w-10 h-10 cursor-pointer flex items-center justify-center ${
                    target.type === "enemy" ? "text-[#d22]" : "text-green-500"
                  }`}
                  style={{ left: `${target.x}%`, top: `${target.y}%` }}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  onClick={() => handleTargetClick(target)}
                  whileHover={{ scale: 1.2 }}
                >
                  {target.type === "enemy" ? (
                    <div className="w-8 h-8 border-2 border-[#d22] rotate-45" />
                  ) : (
                    <Circle className="w-8 h-8" />
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}

      {!gameActive && timeLeft === 0 && (
        <motion.div className="text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Trophy className="w-16 h-16 mx-auto text-[#d22] mb-4" />
          <h3 className="text-xl uppercase tracking-widest mb-4">Training Complete</h3>
          <div className="flex gap-6 text-center">
            <div>
              <div className="text-2xl font-bold text-[#d22]">{score}</div>
              <div className="text-[10px] text-[#d22]/50 uppercase">Score</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-500">{hits}</div>
              <div className="text-[10px] text-[#d22]/50 uppercase">Hits</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-[#d22]/60">{misses}</div>
              <div className="text-[10px] text-[#d22]/50 uppercase">Misses</div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default function TrainingSimulator() {
  const { shutdown } = useAppContext();
  const [activeModule, setActiveModule] = useState<TrainingModule | null>(null);
  const [gameState, setGameState] = useState<GameState>("idle");
  const [countdown, setCountdown] = useState(3);
  const [lastResult, setLastResult] = useState<{ score: number; accuracy: number; duration: number } | null>(null);

  const { data: records = [] } = useQuery<TrainingRecord[]>({
    queryKey: ["/api/training"],
  });

  const saveRecord = useMutation({
    mutationFn: async (data: { module: string; score: number; accuracy: number; duration: number }) => {
      return apiRequest("POST", "/api/training", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/training"] });
    },
  });

  const startTraining = (module: TrainingModule) => {
    setActiveModule(module);
    setGameState("countdown");
    setCountdown(3);
  };

  useEffect(() => {
    if (gameState === "countdown" && countdown > 0) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else if (gameState === "countdown" && countdown === 0) {
      setGameState("playing");
    }
  }, [gameState, countdown]);

  const handleComplete = (score: number, accuracy: number, duration: number) => {
    setLastResult({ score, accuracy, duration });
    setGameState("complete");
    if (activeModule) {
      saveRecord.mutate({ module: activeModule, score, accuracy, duration });
    }
  };

  const resetTraining = () => {
    setActiveModule(null);
    setGameState("idle");
    setLastResult(null);
  };

  const getModuleStats = (module: TrainingModule) => {
    const moduleRecords = records.filter(r => r.module === module);
    if (moduleRecords.length === 0) return { best: 0, avg: 0, attempts: 0 };
    const scores = moduleRecords.map(r => r.score);
    return {
      best: Math.max(...scores),
      avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
      attempts: moduleRecords.length,
    };
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono flex flex-col pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 border border-[#d22]/50 flex items-center justify-center bg-black/60"
              style={{ clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))" }}
            >
              <Shield className="w-5 h-5 text-[#d22]" />
            </div>
            <div>
              <GlitchText text="Training Simulator" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">Combat & Detective Training Protocols</p>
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
        </div>
      </header>

      <main className="flex-1 flex max-w-6xl mx-auto w-full p-4">
        <AnimatePresence mode="wait">
          {gameState === "idle" && (
            <motion.div
              key="modules"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full"
            >
              <div className="grid md:grid-cols-2 gap-4 mb-8">
                {MODULES.map((module) => {
                  const stats = getModuleStats(module.id);
                  return (
                    <motion.div
                      key={module.id}
                      className="bg-black/40 border border-[#3a0000] p-6 cursor-pointer hover:border-[#d22]/50 transition-colors"
                      style={{ clipPath: "polygon(0 10px, 10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px))" }}
                      onClick={() => startTraining(module.id)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      data-testid={`module-${module.id}`}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 bg-[#d22]/10 border border-[#d22]/30">
                          {module.icon}
                        </div>
                        <div className="text-right text-[10px] text-[#d22]/40 uppercase tracking-wider">
                          {stats.attempts} attempts
                        </div>
                      </div>
                      <h3 className="text-lg font-bold tracking-widest mb-2">{module.name}</h3>
                      <p className="text-sm text-[#d22]/60 mb-4">{module.description}</p>
                      <div className="flex items-center justify-between text-[10px] text-[#d22]/50 uppercase tracking-wider">
                        <span>Best: {stats.best}</span>
                        <span>Avg: {stats.avg}</span>
                        <Play className="w-4 h-4 text-[#d22]" />
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {records.length > 0 && (
                <div className="bg-black/40 border border-[#3a0000] p-4" style={{ clipPath: "polygon(0 6px, 6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px))" }}>
                  <div className="flex items-center gap-2 mb-4 text-[10px] tracking-widest text-[#d22]/50 uppercase">
                    <TrendingUp className="w-4 h-4" />
                    Recent Training Sessions
                  </div>
                  <ScrollArea className="h-32">
                    <div className="space-y-2">
                      {records.slice(0, 10).map((record) => (
                        <div key={record.id} className="flex items-center justify-between text-xs border-b border-[#3a0000]/50 pb-2">
                          <span className="text-[#d22]/60 uppercase">{record.module}</span>
                          <span className="text-[#d22]">Score: {record.score}</span>
                          <span className="text-[#d22]/40">{record.accuracy}% accuracy</span>
                          <span className="text-[#d22]/30">{new Date(record.completedAt).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </motion.div>
          )}

          {gameState === "countdown" && (
            <motion.div
              key="countdown"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="flex-1 flex items-center justify-center"
            >
              <div className="text-center">
                <div className="text-[10px] tracking-widest text-[#d22]/50 uppercase mb-4">
                  {MODULES.find(m => m.id === activeModule)?.name}
                </div>
                <motion.div
                  key={countdown}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.5, opacity: 0 }}
                  className="text-9xl font-bold text-[#d22]"
                >
                  {countdown}
                </motion.div>
                <p className="text-lg text-[#d22]/60 uppercase tracking-widest mt-4">Get Ready</p>
              </div>
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "reaction" && (
            <motion.div key="reaction" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <ReactionTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "memory" && (
            <motion.div key="memory" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <MemoryTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "observation" && (
            <motion.div key="observation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <ObservationTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "tactical" && (
            <motion.div key="tactical" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <TacticalTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "stealth" && (
            <motion.div key="stealth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <StealthTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "combat" && (
            <motion.div key="combat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <CombatTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "codebreaker" && (
            <motion.div key="codebreaker" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <CodeBreakerTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "playing" && activeModule === "targeting" && (
            <motion.div key="targeting" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col">
              <TargetingTraining onComplete={handleComplete} />
            </motion.div>
          )}

          {gameState === "complete" && lastResult && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex items-center justify-center"
            >
              <div className="text-center bg-black/40 border border-[#3a0000] p-8" style={{ clipPath: "polygon(0 15px, 15px 0, calc(100% - 15px) 0, 100% 15px, 100% calc(100% - 15px), calc(100% - 15px) 100%, 15px 100%, 0 calc(100% - 15px))" }}>
                <Trophy className="w-16 h-16 mx-auto text-[#d22] mb-4" />
                <h2 className="text-2xl font-bold uppercase tracking-widest mb-2">Training Complete</h2>
                <p className="text-sm text-[#d22]/60 uppercase tracking-wider mb-6">
                  {MODULES.find(m => m.id === activeModule)?.name}
                </p>

                <div className="grid grid-cols-3 gap-6 mb-8">
                  <div className="text-center">
                    <Award className="w-6 h-6 mx-auto text-[#d22]/40 mb-2" />
                    <div className="text-3xl font-bold text-[#d22]">{lastResult.score}</div>
                    <div className="text-[10px] text-[#d22]/50 uppercase tracking-wider">Score</div>
                  </div>
                  <div className="text-center">
                    <Target className="w-6 h-6 mx-auto text-[#d22]/40 mb-2" />
                    <div className="text-3xl font-bold text-[#d22]">{lastResult.accuracy}%</div>
                    <div className="text-[10px] text-[#d22]/50 uppercase tracking-wider">Accuracy</div>
                  </div>
                  <div className="text-center">
                    <Timer className="w-6 h-6 mx-auto text-[#d22]/40 mb-2" />
                    <div className="text-3xl font-bold text-[#d22]">{lastResult.duration}s</div>
                    <div className="text-[10px] text-[#d22]/50 uppercase tracking-wider">Duration</div>
                  </div>
                </div>

                <div className="flex gap-4 justify-center">
                  <Button
                    onClick={() => { setGameState("countdown"); setCountdown(3); }}
                    className="bg-[#d22]/20 hover:bg-[#d22]/30 border border-[#d22]/50 text-[#d22] uppercase tracking-widest"
                    data-testid="button-retry"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" /> Retry
                  </Button>
                  <Button
                    onClick={resetTraining}
                    variant="outline"
                    className="border-[#3a0000] text-[#d22]/70 uppercase tracking-widest"
                    data-testid="button-back-to-modules"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" /> All Modules
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
