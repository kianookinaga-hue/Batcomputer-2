import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { BatSymbol, HexCorner } from "./BatSymbol";

interface TerminalCardProps {
  title: string;
  children: ReactNode;
  className?: string;
  headerRight?: ReactNode;
  blink?: boolean;
  showBat?: boolean;
}

export function TerminalCard({ title, children, className, headerRight, blink = false, showBat = false }: TerminalCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "bg-[#0b0b0b]/95 border border-[#3a0000] flex flex-col overflow-hidden relative group",
        "hover:border-[#d22]/50 transition-all duration-300",
        "shadow-[inset_0_1px_0_rgba(221,34,34,0.1)]",
        className
      )}
      style={{
        clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))"
      }}
    >
      {/* Angular corner accents */}
      <HexCorner position="tl" />
      <HexCorner position="tr" />
      <HexCorner position="bl" />
      <HexCorner position="br" />

      {/* Subtle hex grid pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0l25.98 15v30L30 60 4.02 45V15z' fill='none' stroke='%23d22' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '30px 30px'
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[#3a0000] bg-gradient-to-r from-[#3a0000]/20 via-[#3a0000]/10 to-[#3a0000]/20 relative">
        <h3 className="text-[#d22] font-bold tracking-widest text-xs uppercase flex items-center gap-2">
          {blink && (
            <span className="w-2 h-2 bg-[#d22] rounded-full animate-pulse shadow-[0_0_8px_#d22]" />
          )}
          {showBat && <BatSymbol size="sm" className="text-[#d22]/70" />}
          {title}
        </h3>
        {headerRight && <div className="text-xs text-[#d22]/70">{headerRight}</div>}
        
        {/* Header accent line */}
        <div className="absolute bottom-0 left-4 right-4 h-px bg-gradient-to-r from-transparent via-[#d22]/30 to-transparent" />
      </div>

      {/* Content */}
      <div className="p-4 flex-1 overflow-auto custom-scrollbar relative">
        {children}
      </div>
    </motion.div>
  );
}
