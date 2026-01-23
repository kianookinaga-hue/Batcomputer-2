import { Link } from "wouter";
import { AlertTriangle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0b0b0b] text-[#d22] font-mono p-4">
      <div className="max-w-md w-full border border-[#d22] p-8 text-center relative overflow-hidden group">
        
        {/* Decorative corners */}
        <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#d22]" />
        <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#d22]" />
        <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#d22]" />
        <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#d22]" />
        
        <AlertTriangle className="w-16 h-16 mx-auto mb-6 animate-pulse" />
        
        <h1 className="text-4xl font-bold mb-2 tracking-widest">404</h1>
        <div className="h-px w-full bg-[#3a0000] my-4" />
        <p className="text-sm mb-8 uppercase tracking-wider text-[#d22]/80">
          Data node unreachable. Signal lost.
        </p>

        <Link href="/" className="inline-block px-6 py-3 bg-[#d22] text-[#0b0b0b] font-bold uppercase tracking-widest hover:bg-[#a00] transition-colors">
          Re-establish Link
        </Link>
      </div>
    </div>
  );
}
