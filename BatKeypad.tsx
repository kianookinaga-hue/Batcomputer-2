import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Delete, CornerDownLeft, X } from "lucide-react";

interface BatKeypadProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (value: string) => void;
  mode?: "numeric" | "alphanumeric" | "command";
  title?: string;
  maxLength?: number;
  masked?: boolean;
}

const NUMERIC_KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["CLR", "0", "DEL"],
];

const ALPHA_KEYS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["SHIFT", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
  ["123", "SPACE", "ENTER"],
];

const NUM_ROW_KEYS = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
];

const COMMAND_KEYS = [
  ["STATUS", "SCAN", "ALERT"],
  ["TRACK", "ANALYZE", "LOG"],
  ["GADGETS", "LENSES", "MAP"],
  ["CLR", "CUSTOM", "SEND"],
];

export function BatKeypad({
  isOpen,
  onClose,
  onSubmit,
  mode = "alphanumeric",
  title = "ENTER CODE",
  maxLength = 20,
  masked = false,
}: BatKeypadProps) {
  const [value, setValue] = useState("");
  const [showNumbers, setShowNumbers] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [isUppercase, setIsUppercase] = useState(true);

  useEffect(() => {
    if (!isOpen) {
      setValue("");
      setShowNumbers(false);
    }
  }, [isOpen]);

  const playKeySound = useCallback(() => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const osc = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    osc.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    osc.frequency.value = 1200;
    osc.type = "square";
    
    gainNode.gain.setValueAtTime(0.08, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.03);
    
    osc.start();
    osc.stop(audioContext.currentTime + 0.03);
  }, []);

  const handleKey = useCallback((key: string) => {
    playKeySound();
    setLastKey(key);
    setTimeout(() => setLastKey(null), 100);

    if (navigator.vibrate) {
      navigator.vibrate(10);
    }

    switch (key) {
      case "DEL":
        setValue((v) => v.slice(0, -1));
        break;
      case "CLR":
        setValue("");
        break;
      case "ENTER":
      case "SEND":
        if (value.length > 0) {
          onSubmit(value);
          setValue("");
        }
        break;
      case "SPACE":
        if (value.length < maxLength) {
          setValue((v) => v + " ");
        }
        break;
      case "123":
        setShowNumbers(true);
        break;
      case "ABC":
        setShowNumbers(false);
        break;
      case "SHIFT":
        setIsUppercase((u) => !u);
        break;
      case "CUSTOM":
        break;
      default:
        if (value.length < maxLength) {
          if (mode === "command" && !["STATUS", "SCAN", "ALERT", "TRACK", "ANALYZE", "LOG", "GADGETS", "LENSES", "MAP"].includes(key)) {
            setValue((v) => v + key);
          } else if (mode === "command") {
            onSubmit(key.toLowerCase());
          } else {
            const char = isUppercase ? key : key.toLowerCase();
            setValue((v) => v + char);
          }
        }
    }
  }, [value, maxLength, mode, onSubmit, playKeySound, isUppercase]);

  const renderKey = (key: string, isWide = false) => {
    const isPressed = lastKey === key;
    const isAction = ["DEL", "CLR", "ENTER", "SEND", "123", "ABC", "SPACE", "SHIFT"].includes(key);
    const isCommand = mode === "command" && !["DEL", "CLR", "SEND", "CUSTOM"].includes(key);
    const isShiftActive = key === "SHIFT" && isUppercase;
    const isLetter = /^[A-Z]$/.test(key);
    const displayKey = isLetter && !isUppercase ? key.toLowerCase() : key;

    return (
      <motion.button
        key={key}
        whileTap={{ scale: 0.92 }}
        onClick={() => handleKey(key)}
        className={`
          relative flex items-center justify-center
          ${isWide ? "flex-1" : mode === "alphanumeric" ? "w-8 h-12" : "flex-1 h-16"}
          ${mode === "numeric" ? "h-18" : ""}
          rounded font-mono text-base font-bold
          transition-all duration-50
          ${isPressed || isShiftActive
            ? "bg-[#d22] text-black shadow-[0_0_20px_#d22,inset_0_0_15px_rgba(255,255,255,0.3)]" 
            : "bg-gradient-to-b from-[#1a0a0a] to-[#0a0000] text-[#d22]"
          }
          ${isAction && !isShiftActive
            ? "bg-gradient-to-b from-[#2a0a0a] to-[#1a0000] text-[#ff4444] border-[#d22]/40" 
            : ""
          }
          ${isCommand 
            ? "bg-gradient-to-b from-[#200808] to-[#100404] border-[#d22]/50" 
            : ""
          }
          border border-[#d22]/30
          hover:border-[#d22] hover:shadow-[0_0_10px_rgba(221,34,34,0.3)]
          active:bg-[#d22] active:text-black
        `}
        style={{
          textShadow: (isPressed || isShiftActive) ? "none" : "0 0 8px rgba(221, 34, 34, 0.8)",
        }}
        data-testid={`key-${key.toLowerCase()}`}
      >
        {key === "DEL" ? (
          <Delete className="w-5 h-5" />
        ) : key === "ENTER" || key === "SEND" ? (
          <CornerDownLeft className="w-5 h-5" />
        ) : key === "SHIFT" ? (
          <span className="text-xs">{isUppercase ? "ABC" : "abc"}</span>
        ) : (
          displayKey
        )}
        <div 
          className={`absolute inset-0 rounded transition-opacity duration-50 pointer-events-none
            ${isPressed ? "opacity-100" : "opacity-0"}
          `}
          style={{
            boxShadow: "0 0 25px #d22, 0 0 50px #d22, inset 0 0 20px rgba(221, 34, 34, 0.5)",
          }}
        />
        {!isPressed && (
          <div 
            className="absolute inset-0 rounded pointer-events-none opacity-20"
            style={{
              background: "linear-gradient(135deg, rgba(221,34,34,0.1) 0%, transparent 50%, rgba(0,0,0,0.3) 100%)",
            }}
          />
        )}
      </motion.button>
    );
  };

  const getKeys = () => {
    if (mode === "numeric") return NUMERIC_KEYS;
    if (mode === "command") return COMMAND_KEYS;
    if (showNumbers) return [...NUM_ROW_KEYS, ["ABC", "SPACE", "DEL", "ENTER"]];
    return ALPHA_KEYS;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9998] flex flex-col"
          style={{
            background: "linear-gradient(180deg, #0b0b0b 0%, #0a0000 50%, #0b0b0b 100%)",
          }}
          data-testid="bat-keypad-overlay"
        >
          <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(221,34,34,0.03)_2px,rgba(221,34,34,0.03)_4px)] pointer-events-none" />
          <div className="absolute inset-0 pointer-events-none" style={{
            background: "radial-gradient(ellipse at center, rgba(221,34,34,0.05) 0%, transparent 70%)",
          }} />
          
          <div className="flex items-center justify-between p-4 border-b border-[#d22]/40" style={{
            background: "linear-gradient(90deg, transparent 0%, rgba(221,34,34,0.1) 50%, transparent 100%)",
          }}>
            <h2 className="text-[#d22] font-mono text-lg tracking-wider" style={{ textShadow: "0 0 10px rgba(221,34,34,0.5)" }}>{title}</h2>
            <button
              onClick={onClose}
              className="p-2 text-[#d22]/50 hover:text-[#d22] transition-colors hover:shadow-[0_0_10px_rgba(221,34,34,0.5)]"
              data-testid="button-close-keypad"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center p-6">
            <div 
              className="w-full max-w-md h-20 mb-8 flex items-center justify-center px-6 rounded"
              style={{
                background: "linear-gradient(180deg, #0a0000 0%, #050000 100%)",
                border: "2px solid rgba(221, 34, 34, 0.4)",
                boxShadow: "0 0 30px rgba(221, 34, 34, 0.2), inset 0 0 40px rgba(0, 0, 0, 0.9), inset 0 2px 0 rgba(221, 34, 34, 0.1)",
              }}
            >
              <span 
                className="font-mono text-3xl tracking-[0.4em] text-[#d22]"
                style={{ textShadow: "0 0 15px rgba(221, 34, 34, 0.8), 0 0 30px rgba(221, 34, 34, 0.4)" }}
              >
                {masked ? "•".repeat(value.length) : value}
                <motion.span
                  animate={{ opacity: [1, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity }}
                  className="ml-1 text-[#ff4444]"
                >
                  |
                </motion.span>
              </span>
            </div>

            <div className="w-full max-w-md space-y-2">
              {getKeys().map((row, rowIndex) => (
                <div key={rowIndex} className="flex gap-1 justify-center">
                  {row.map((key) => renderKey(key, key === "SPACE" || key === "ENTER" || key === "ABC"))}
                </div>
              ))}
            </div>
          </div>

          <div className="p-4 text-center border-t border-[#d22]/20">
            <p className="text-[10px] font-mono text-[#d22]/40 tracking-widest uppercase">
              Batcomputer Secure Input Protocol
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useBatKeypad() {
  const [isOpen, setIsOpen] = useState(false);
  const [config, setConfig] = useState<Omit<BatKeypadProps, "isOpen" | "onClose" | "onSubmit">>({});
  const [resolver, setResolver] = useState<((value: string) => void) | null>(null);

  const openKeypad = useCallback((options?: Partial<Omit<BatKeypadProps, "isOpen" | "onClose" | "onSubmit">>) => {
    return new Promise<string>((resolve) => {
      setConfig(options || {});
      setResolver(() => resolve);
      setIsOpen(true);
    });
  }, []);

  const closeKeypad = useCallback(() => {
    setIsOpen(false);
    setResolver(null);
  }, []);

  const handleSubmit = useCallback((value: string) => {
    if (resolver) {
      resolver(value);
    }
    closeKeypad();
  }, [resolver, closeKeypad]);

  const KeypadComponent = (
    <BatKeypad
      isOpen={isOpen}
      onClose={closeKeypad}
      onSubmit={handleSubmit}
      {...config}
    />
  );

  return { openKeypad, closeKeypad, KeypadComponent };
}
