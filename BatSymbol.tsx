import { cn } from "@/lib/utils";
import batSymbolImage from "@assets/IMG_1245_1767946752325.jpeg";

interface BatSymbolProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  glow?: boolean;
}

export function BatSymbol({ className, size = "md", glow = false }: BatSymbolProps) {
  const sizes = {
    sm: "w-6 h-auto",
    md: "w-10 h-auto",
    lg: "w-16 h-auto",
    xl: "w-24 h-auto"
  };

  return (
    <img
      src={batSymbolImage}
      alt=""
      className={cn(
        sizes[size],
        "object-contain",
        glow && "drop-shadow-[0_0_12px_rgba(221,34,34,0.8)]",
        className
      )}
      data-testid="img-bat-symbol"
    />
  );
}

export function BatDivider({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#d22]/30 to-[#d22]/50" />
      <BatSymbol size="sm" className="opacity-40" />
      <div className="flex-1 h-px bg-gradient-to-l from-transparent via-[#d22]/30 to-[#d22]/50" />
    </div>
  );
}

export function HexCorner({ position, className }: { position: "tl" | "tr" | "bl" | "br"; className?: string }) {
  const corners = {
    tl: "top-0 left-0 border-t-2 border-l-2",
    tr: "top-0 right-0 border-t-2 border-r-2",
    bl: "bottom-0 left-0 border-b-2 border-l-2",
    br: "bottom-0 right-0 border-b-2 border-r-2"
  };

  return (
    <div 
      className={cn(
        "absolute w-4 h-4 border-[#d22] opacity-60 group-hover:opacity-100 transition-opacity",
        corners[position],
        className
      )} 
    />
  );
}
