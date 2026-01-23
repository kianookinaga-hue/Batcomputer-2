import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Power, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShutdownSequenceProps {
  onComplete: () => void;
}

export function ShutdownSequence({ onComplete }: ShutdownSequenceProps) {
  const [line, setLine] = useState(0);
  const [done, setDone] = useState(false);

  const lines = [
    "INITIATING SHUTDOWN...",
    "SAVING DATA...",
    "ENCRYPTING LOGS...",
    "DISCONNECTING...",
    "SYSTEM OFFLINE"
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setLine(prev => {
        if (prev >= lines.length - 1) {
          clearInterval(interval);
          setTimeout(() => setDone(true), 500);
          return prev;
        }
        return prev + 1;
      });
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-[#0a0a0a] z-50 flex items-center justify-center font-mono text-[#d22]">
      <div className="w-full max-w-md px-6 text-center space-y-8">
        <motion.div
          animate={{ rotate: done ? 0 : 360 }}
          transition={{ duration: 2, repeat: done ? 0 : Infinity, ease: "linear" }}
        >
          <Power className={`w-16 h-16 mx-auto ${done ? "text-[#3a0000]" : "text-[#d22]"}`} />
        </motion.div>

        <h1 className="text-2xl font-bold tracking-widest">
          {done ? "SYSTEM OFFLINE" : "SHUTDOWN"}
        </h1>

        <div className="border border-[#3a0000] p-4 text-left text-sm min-h-[150px]">
          {lines.slice(0, line + 1).map((l, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={i === lines.length - 1 && done ? "text-[#3a0000]" : ""}
            >
              <span className="text-[#5a0000] mr-2">&gt;</span>{l}
            </motion.div>
          ))}
        </div>

        {done && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-center gap-2 text-[#3a0000]">
              <Lock className="w-4 h-4" />
              <span className="text-xs uppercase tracking-widest">Security Active</span>
            </div>
            <Button
              onClick={onComplete}
              className="bg-[#d22] hover:bg-[#ff4444] text-black font-bold px-8 py-4"
              data-testid="button-login"
            >
              LOG IN
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
