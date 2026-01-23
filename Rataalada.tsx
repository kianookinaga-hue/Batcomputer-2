import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { RotateCcw, ArrowLeft } from "lucide-react";
import { Link } from "wouter";

interface TerminalLine {
  text: string;
  delay?: number;
  isInput?: boolean;
  isRiddler?: boolean;
}

const BOOT_SEQUENCE: TerminalLine[] = [
  { text: ">> TRACEROUTE RATAALADA.COM", delay: 100 },
  { text: "    POS-0-3-0-0-", delay: 200 },
  { text: "    CR01.ARKHAM.GOTHAMDATA.NET", delay: 150 },
  { text: "    [27.05.19.39]", delay: 100 },
  { text: "    TBR2.N54GTHM.IP.GOTHAMISP2.NET", delay: 150 },
  { text: "    [91.03.19.40]", delay: 100 },
  { text: "    CR2.N54GTHM.IP.GOTHAMISP2.NET", delay: 150 },
  { text: "    [58.12.19.41]", delay: 100 },
  { text: "    CR2.GTHMX.IP.GOTHAMISP2.NET", delay: 150 },
  { text: "    [140.10.19.48]", delay: 100 },
  { text: "    CR1.GTHMX.IP.GOTHAMISP2.NET", delay: 150 },
  { text: "    [405.03.19.87]", delay: 100 },
  { text: "    CR3.GTHMX.IP.GOTHAMISP3.NET", delay: 150 },
  { text: "    [16.04.19.43]", delay: 100 },
  { text: "    CORRECTIONS.ARKHAM.GOV", delay: 200 },
  { text: "    [258.10.19.74]", delay: 100 },
  { text: "    03.04.20.22", delay: 100 },
  { text: "    [03.04.20.22]", delay: 100 },
  { text: "", delay: 300 },
  { text: ">> REROUTING...", delay: 400 },
  { text: ">> SSH UPSTANDING-CITIZEN@RATAALADA.COM", delay: 300 },
  { text: "", delay: 500 },
  { text: ">> CONNECTION ESTABLISHED", delay: 300 },
  { text: "", delay: 200 },
];

interface Riddle {
  id: number;
  question: string;
  answers: string[];
  taunts: string[];
  successMessage: string;
}

const RIDDLES: Riddle[] = [
  {
    id: 1,
    question: "I am first a fraud or a trick. Or perhaps a blend of the two. That's up to your wit.",
    answers: ["confusion", "a confusion"],
    taunts: [
      "Wrong. Are you even trying?",
      "Pathetic. Think harder.",
      "The answer eludes you. How disappointing.",
    ],
    successMessage: "Perhaps there is hope for you yet...",
  },
  {
    id: 2,
    question: "What was new, is new again. Rebirth. Restoration. And a lying, corrupt, fallible man.",
    answers: ["renewal", "a renewal"],
    taunts: [
      "No. You disappoint me.",
      "Incorrect. I expected more.",
      "Still wrong. Keep guessing, if you can.",
    ],
    successMessage: "You see the truth. Good.",
  },
  {
    id: 3,
    question: "I am always hungry, I must always be fed. The finger I touch will soon turn red.",
    answers: ["fire", "a fire", "flame"],
    taunts: [
      "Cold. Very cold.",
      "Not even close.",
      "Your ignorance is showing.",
    ],
    successMessage: "Yes. Fire consumes all lies.",
  },
  {
    id: 4,
    question: "The less of me you have, the more I am worth. What am I?",
    answers: ["friend", "a friend", "friends"],
    taunts: [
      "Wrong answer. Lonely, are we?",
      "Incorrect. Think about what matters.",
      "No. Consider your relationships.",
    ],
    successMessage: "Friendship. So rare in Gotham.",
  },
  {
    id: 5,
    question: "I can fly without wings. I can cry without eyes. Wherever I go, darkness follows me.",
    answers: ["cloud", "a cloud", "clouds"],
    taunts: [
      "You're in the dark, aren't you?",
      "Wrong. Look up.",
      "Incorrect. The answer is above you.",
    ],
    successMessage: "Darkness and storms. How fitting.",
  },
  {
    id: 6,
    question: "What force and strength cannot get through, I with a gentle touch can do.",
    answers: ["key", "a key", "keys"],
    taunts: [
      "Locked out of the answer, I see.",
      "Wrong. Think about access.",
      "No. What opens doors?",
    ],
    successMessage: "Keys unlock secrets. Remember that.",
  },
  {
    id: 7,
    question: "I have cities, but no houses. I have mountains, but no trees. I have water, but no fish. What am I?",
    answers: ["map", "a map", "maps"],
    taunts: [
      "You're lost. How appropriate.",
      "Wrong direction entirely.",
      "Incorrect. Navigate your thoughts.",
    ],
    successMessage: "A map shows the way. Do you know yours?",
  },
  {
    id: 8,
    question: "The more you take, the more you leave behind. What am I?",
    answers: ["footsteps", "footstep", "steps"],
    taunts: [
      "You're stumbling.",
      "Wrong. Watch your step.",
      "Incorrect. Think about what you leave.",
    ],
    successMessage: "Every step leaves a trace. Even yours.",
  },
  {
    id: 9,
    question: "What has a head and a tail but no body?",
    answers: ["coin", "a coin", "coins"],
    taunts: [
      "Flip again.",
      "Wrong side of the answer.",
      "No. Something simpler.",
    ],
    successMessage: "Coins. The root of all corruption.",
  },
  {
    id: 10,
    question: "Fear he who hides behind one. What am I?",
    answers: ["mask", "a mask", "masks"],
    taunts: [
      "You can't see the answer.",
      "Wrong. What conceals identity?",
      "No. Think about faces.",
    ],
    successMessage: "MASKS. We all wear them. Even the Bat.",
  },
];

const FINAL_MESSAGE = `
>> CONGRATULATIONS, UPSTANDING CITIZEN.

>> YOU HAVE PROVEN YOUR WORTH.

>> THE TRUTH IS HIDDEN IN PLAIN SIGHT.

>> GOTHAM WILL BURN BEFORE IT IS SAVED.

>> REMEMBER: NO MORE LIES.

>> ?
`;

interface SavedProgress {
  currentRiddle: number;
  completed: boolean;
}

function loadProgress(): SavedProgress {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("batcomputer_rataalada_progress");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { currentRiddle: 0, completed: false };
      }
    }
  }
  return { currentRiddle: 0, completed: false };
}

function saveProgress(progress: SavedProgress) {
  localStorage.setItem("batcomputer_rataalada_progress", JSON.stringify(progress));
}

export default function Rataalada() {
  const savedProgress = loadProgress();
  const [displayedLines, setDisplayedLines] = useState<string[]>([]);
  const [currentRiddle, setCurrentRiddle] = useState(savedProgress.currentRiddle);
  const [userInput, setUserInput] = useState("");
  const [showInput, setShowInput] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [completed, setCompleted] = useState(savedProgress.completed);
  const terminalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasInitialized = useRef(false);

  const addLine = useCallback((line: string) => {
    setDisplayedLines(prev => [...prev, line]);
  }, []);

  const typeText = useCallback(async (text: string, charDelay = 20) => {
    let currentText = "";
    for (let i = 0; i < text.length; i++) {
      currentText += text[i];
      setDisplayedLines(prev => [...prev.slice(0, -1), currentText]);
      await new Promise(r => setTimeout(r, charDelay));
    }
  }, []);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;
    
    const runBootSequence = async () => {
      for (const line of BOOT_SEQUENCE) {
        addLine("");
        await typeText(line.text, 15);
        await new Promise(r => setTimeout(r, line.delay || 100));
      }
      
      await new Promise(r => setTimeout(r, 500));
      addLine("");
      await typeText(">> WELCOME, UPSTANDING CITIZEN.", 25);
      await new Promise(r => setTimeout(r, 300));
      addLine("");
      await typeText(">> I HAVE QUESTIONS FOR YOU.", 25);
      await new Promise(r => setTimeout(r, 500));
      addLine("");
      await typeText(">> ANSWER CORRECTLY, OR FACE MY DISAPPOINTMENT.", 25);
      await new Promise(r => setTimeout(r, 700));
      addLine("");
      addLine("");
      await typeText(`>> RIDDLE #1:`, 25);
      await new Promise(r => setTimeout(r, 200));
      addLine("");
      await typeText(`>> ${RIDDLES[0].question}`, 20);
      await new Promise(r => setTimeout(r, 300));
      addLine("");
      setShowInput(true);
    };

    const runResumeSequence = async () => {
      addLine(">> RECONNECTING TO RATAALADA.COM...");
      await new Promise(r => setTimeout(r, 500));
      addLine(">> CONNECTION RESTORED.");
      await new Promise(r => setTimeout(r, 300));
      addLine("");
      
      if (completed) {
        addLine(">> YOU HAVE ALREADY PROVEN YOUR WORTH.");
        addLine(">> THE TRUTH AWAITS.");
        for (const line of FINAL_MESSAGE.split('\n').filter(l => l)) {
          addLine(line);
        }
      } else {
        addLine(`>> RESUMING AT RIDDLE #${currentRiddle + 1}...`);
        await new Promise(r => setTimeout(r, 300));
        addLine("");
        await typeText(`>> RIDDLE #${currentRiddle + 1}:`, 25);
        await new Promise(r => setTimeout(r, 200));
        addLine("");
        await typeText(`>> ${RIDDLES[currentRiddle].question}`, 20);
        await new Promise(r => setTimeout(r, 300));
        addLine("");
        setShowInput(true);
      }
    };

    if (savedProgress.currentRiddle > 0 || savedProgress.completed) {
      runResumeSequence();
    } else {
      runBootSequence();
    }
  }, []);

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [displayedLines]);

  useEffect(() => {
    if (showInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showInput]);

  const resetProgress = useCallback(() => {
    localStorage.removeItem("batcomputer_rataalada_progress");
    window.location.reload();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    const answer = userInput.toLowerCase().trim();
    const riddle = RIDDLES[currentRiddle];
    
    addLine(`>> ${userInput.toUpperCase()}`);
    setUserInput("");
    setShowInput(false);

    await new Promise(r => setTimeout(r, 300));

    if (riddle.answers.includes(answer)) {
      addLine("");
      await typeText(`>> ${riddle.successMessage}`, 25);
      await new Promise(r => setTimeout(r, 500));

      if (currentRiddle < RIDDLES.length - 1) {
        const nextRiddle = currentRiddle + 1;
        setCurrentRiddle(nextRiddle);
        setWrongAttempts(0);
        saveProgress({ currentRiddle: nextRiddle, completed: false });
        addLine("");
        addLine("");
        await typeText(`>> RIDDLE #${nextRiddle + 1}:`, 25);
        await new Promise(r => setTimeout(r, 200));
        addLine("");
        await typeText(`>> ${RIDDLES[nextRiddle].question}`, 20);
        await new Promise(r => setTimeout(r, 300));
        addLine("");
        setShowInput(true);
      } else {
        setCompleted(true);
        saveProgress({ currentRiddle: currentRiddle, completed: true });
        addLine("");
        for (const line of FINAL_MESSAGE.split('\n').filter(l => l)) {
          await typeText(line, 30);
          addLine("");
          await new Promise(r => setTimeout(r, 200));
        }
      }
    } else {
      // Call Riddler AI for emotional response
      let riddlerResponse = riddle.taunts[Math.min(wrongAttempts, riddle.taunts.length - 1)];
      
      try {
        const response = await fetch("/api/riddler/respond", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            answer: answer,
            riddle: riddle.question,
            correctAnswer: riddle.answers[0],
            wrongAttempts
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.response) {
            riddlerResponse = data.response;
          }
        }
      } catch (error) {
        console.error("Riddler AI error:", error);
      }
      
      addLine("");
      await typeText(`>> ${riddlerResponse}`, 25);
      setWrongAttempts(prev => prev + 1);
      await new Promise(r => setTimeout(r, 400));
      addLine("");
      setShowInput(true);
    }
  };

  return (
    <div 
      className="min-h-screen bg-black text-[#00FF00] font-mono flex items-center justify-center"
      onClick={() => inputRef.current?.focus()}
      data-testid="rataalada-container"
    >
      <div className="fixed top-2 right-2 z-50 flex items-center gap-2">
        <div className="text-[#00FF00]/50 text-[10px]" data-testid="text-progress">
          {completed ? "COMPLETE" : `${currentRiddle + 1}/${RIDDLES.length}`}
        </div>
        <button 
          onClick={resetProgress}
          className="text-[#00FF00]/50 hover:text-[#00FF00] transition-colors"
          data-testid="button-reset"
          title="Reset"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
        <Link href="/">
          <button className="text-[#00FF00]/50 hover:text-[#00FF00] transition-colors" data-testid="button-back" title="Exit">
            <ArrowLeft className="w-3 h-3" />
          </button>
        </Link>
      </div>

      <div className="w-full max-w-md px-4">
        <motion.div 
          className="text-center mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5 }}
        >
          <div className="text-[#00FF00] select-none inline-flex items-center" style={{ fontFamily: 'monospace', textShadow: '0 0 20px #00FF00' }}>
            <span className="text-2xl">&lt;</span>
            <span className="text-4xl font-black">?</span>
            <span className="text-2xl">&gt;</span>
          </div>
        </motion.div>

        <div 
          ref={terminalRef}
          className="max-h-[60vh] overflow-y-auto text-xs leading-relaxed scrollbar-thin scrollbar-thumb-[#00FF00]/20 scrollbar-track-transparent"
          style={{ fontFamily: "'Courier New', monospace" }}
        >
          {displayedLines.map((line, index) => (
            <div 
              key={index} 
              className="whitespace-pre-wrap break-words"
              style={{ textShadow: '0 0 5px #00FF00' }}
            >
              {line || '\u00A0'}
            </div>
          ))}
          
          {showInput && !completed && (
            <form onSubmit={handleSubmit} className="flex items-center mt-1">
              <span className="mr-1 text-xs" style={{ textShadow: '0 0 5px #00FF00' }}>&gt;&gt;</span>
              <input
                ref={inputRef}
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value.toUpperCase())}
                className="flex-1 bg-transparent border-none outline-none text-[#00FF00] uppercase text-xs"
                style={{ 
                  fontFamily: "'Courier New', monospace",
                  textShadow: '0 0 5px #00FF00',
                  caretColor: '#00FF00'
                }}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                data-testid="input-riddle-answer"
              />
              <motion.span
                animate={{ opacity: [1, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatType: "reverse" }}
                className="w-2 h-3 bg-[#00FF00]"
                style={{ boxShadow: '0 0 5px #00FF00' }}
              />
            </form>
          )}
        </div>
      </div>

      <div 
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `repeating-linear-gradient(
            0deg,
            transparent,
            transparent 1px,
            rgba(0, 255, 0, 0.1) 1px,
            rgba(0, 255, 0, 0.1) 2px
          )`
        }}
      />
    </div>
  );
}