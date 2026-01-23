import { motion } from "framer-motion";

interface GlitchTextProps {
  text: string;
  className?: string;
}

export function GlitchText({ text, className }: GlitchTextProps) {
  return (
    <div className={`relative inline-block ${className}`}>
      <motion.span
        className="relative z-10"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {text}
      </motion.span>
      <motion.span
        className="absolute top-0 left-0 -z-10 text-[#d22] opacity-70"
        animate={{
          x: [-2, 2, -1, 0],
          y: [1, -1, 0],
          opacity: [0.5, 0.2, 0]
        }}
        transition={{
          repeat: Infinity,
          repeatType: "mirror",
          duration: 0.2,
          repeatDelay: 3
        }}
      >
        {text}
      </motion.span>
      <motion.span
        className="absolute top-0 left-0 -z-10 text-blue-500 opacity-70 mix-blend-screen"
        animate={{
          x: [2, -2, 1, 0],
          y: [-1, 1, 0],
          opacity: [0.5, 0.2, 0]
        }}
        transition={{
          repeat: Infinity,
          repeatType: "mirror",
          duration: 0.3,
          repeatDelay: 4
        }}
      >
        {text}
      </motion.span>
    </div>
  );
}
