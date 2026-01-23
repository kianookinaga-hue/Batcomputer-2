import { useEffect, useState, useRef } from "react";
import { useCityWatch, useCameras, useFieldLogs, useCases, useSummary, useLiveCrimes, useCityPulse } from "@/hooks/use-bat-data";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { CreateLogDialog } from "@/components/CreateLogDialog";
import { CreateCaseDialog } from "@/components/CreateCaseDialog";
import { BatSymbol } from "@/components/BatSymbol";
import { ShieldAlert, Wind, Thermometer, Radio, MapPin, Video, FileText, Activity, AlertTriangle, Zap, Power, LogOut, Target, Clock, Shield, Navigation, Bell, Crosshair, Eye, Radar, Database, Hash, Lock, ScanFace, HelpCircle, Brain, Map, Newspaper, Mic, AudioLines, Skull, Phone, PhoneOff, Smile, Cat, Umbrella, CircleDot, Ghost } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useAppContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";

function VillainIcon({ iconName, className }: { iconName: string; className?: string }) {
  const iconMap: Record<string, React.ReactNode> = {
    "smile": <Smile className={className} />,
    "help-circle": <HelpCircle className={className} />,
    "cat": <Cat className={className} />,
    "umbrella": <Umbrella className={className} />,
    "circle-half": <CircleDot className={className} />,
    "ghost": <Ghost className={className} />,
    "skull": <Skull className={className} />,
  };
  return <>{iconMap[iconName] || <Skull className={className} />}</>;
}

export default function Dashboard() {
  const { shutdown, villainCall, acceptVillainCall, declineVillainCall } = useAppContext();
  const [, setLocation] = useLocation();
  const { data: cityWatch } = useCityWatch();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasAnnouncedRef = useRef<string | null>(null);

  useEffect(() => {
    const villain = villainCall.pendingVillain;
    if (villain && hasAnnouncedRef.current !== villain.id) {
      hasAnnouncedRef.current = villain.id;
      const announceVillain = async () => {
        try {
          const text = `Sir, incoming transmission from ${villain.name}. Shall I connect?`;
          const res = await apiRequest("POST", "/api/tts", { text });
          if (res.ok) {
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            if (audioRef.current) {
              audioRef.current.pause();
            }
            const audio = new Audio(url);
            audio.volume = 0.8;
            audioRef.current = audio;
            audio.play().catch(() => {});
          }
        } catch (e) {
          console.log("TTS unavailable");
        }
      };
      announceVillain();
    }
    if (!villain) {
      hasAnnouncedRef.current = null;
    }
  }, [villainCall.pendingVillain]);

  const handleAcceptCall = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    acceptVillainCall();
    setLocation("/rogues");
  };

  const handleDeclineCall = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    declineVillainCall();
  };
  const { data: cameras } = useCameras();
  const { data: logs } = useFieldLogs();
  const { data: cases } = useCases();
  const { data: summary } = useSummary();
  const { data: liveCrimes, isLoading: liveCrimesLoading } = useLiveCrimes(15);
  const { data: cityPulseAlerts } = useCityPulse();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeCameraIndex, setActiveCameraIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const riskLevel = cityWatch?.risk || "NORMAL";
  const isHighRisk = riskLevel === "ELEVATED";

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 overflow-x-hidden pb-mobile-nav">
      {/* CRT Scanline Effect */}
      <div className="scanline z-50 pointer-events-none" />
      
      {/* Header */}
      <header className="mb-8 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-end gap-4 relative">
        {/* Bat symbol watermark background */}
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.06] pointer-events-none overflow-hidden">
          <BatSymbol size="xl" className="w-96 h-48 text-[#d22]" />
        </div>
        
        <div className="flex items-center gap-6 relative z-10">
          <div 
            className="w-16 h-16 border-2 border-[#d22] flex items-center justify-center bg-black/80 flex-shrink-0 relative overflow-hidden"
            style={{
              clipPath: "polygon(0 8px, 8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px))"
            }}
          >
            <BatSymbol size="md" className="text-[#d22] drop-shadow-[0_0_8px_rgba(221,34,34,0.6)]" glow />
          </div>
          <div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tighter uppercase text-glow">
              <GlitchText text="BATCOMPUTER" />
            </h1>
            <p className="text-sm tracking-[0.5em] text-[#d22]/70 mt-1 uppercase">
              Operator: The Batman | Node: Honolulu
            </p>
          </div>
        </div>
        <div className="flex items-end gap-4 relative z-10">
          <div className="text-right hidden md:block">
            <div className="text-xs text-[#d22]/50 uppercase tracking-widest mb-1">I Am Vengeance</div>
            <div className="text-xl font-bold">{format(currentTime, "HH:mm:ss")}</div>
            <div className="text-xs text-[#d22]/50 uppercase tracking-widest">{format(currentTime, "dd MMM yyyy")}</div>
          </div>
          <Link href="/rogues">
            <Button
              variant="ghost"
              size="icon"
              className="text-[#9b59b6]/50 hover:text-[#9b59b6] hover:bg-[#9b59b6]/10 transition-colors"
              data-testid="button-rogues"
            >
              <Skull className="w-5 h-5" />
            </Button>
          </Link>
          <Link href="/rataalada">
            <Button
              variant="ghost"
              size="icon"
              className="text-[#00FF00]/30 hover:text-[#00FF00] hover:bg-[#00FF00]/10 transition-colors"
              data-testid="button-rataalada"
            >
              <span className="text-xl font-bold">?</span>
            </Button>
          </Link>
          <Button
            variant="outline"
            size="sm"
            onClick={shutdown}
            className="border-[#3a0000] bg-transparent hover:bg-[#3a0000] text-[#d22]/70 uppercase tracking-wider text-xs gap-2"
            style={{
              clipPath: "polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))"
            }}
            data-testid="button-shutdown"
          >
            <Power className="w-4 h-4" />
            <span className="hidden sm:inline">Shutdown</span>
          </Button>
        </div>
      </header>

      {/* Villain Incoming Call Notification */}
      <AnimatePresence>
        {villainCall.pendingVillain && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="mb-6"
            data-testid="villain-call-notification"
          >
            <div 
              className="max-w-xl mx-auto p-4 border-2 animate-pulse"
              style={{ 
                backgroundColor: villainCall.pendingVillain.theme.primary,
                borderColor: villainCall.pendingVillain.theme.secondary,
                boxShadow: `0 0 30px ${villainCall.pendingVillain.theme.secondary}40`
              }}
            >
              <div className="flex items-center gap-4">
                <div 
                  className="w-14 h-14 rounded-full flex items-center justify-center border-2"
                  style={{ borderColor: villainCall.pendingVillain.theme.secondary, color: villainCall.pendingVillain.theme.secondary }}
                >
                  <VillainIcon iconName={villainCall.pendingVillain.icon} className="w-7 h-7" />
                </div>
                <div className="flex-1">
                  <div className="text-xs uppercase tracking-widest opacity-70" style={{ color: villainCall.pendingVillain.theme.secondary }}>
                    Incoming Transmission
                  </div>
                  <div className="text-lg font-bold" style={{ color: villainCall.pendingVillain.theme.secondary }} data-testid="text-incoming-villain">
                    {villainCall.pendingVillain.name}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={handleAcceptCall}
                    size="icon"
                    className="rounded-full"
                    style={{ backgroundColor: "#2ecc71", color: "#000" }}
                    data-testid="button-accept-villain-call"
                  >
                    <Phone className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={handleDeclineCall}
                    size="icon"
                    variant="outline"
                    className="rounded-full border-[#d22] text-[#d22]"
                    data-testid="button-decline-villain-call"
                  >
                    <PhoneOff className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* === COLUMN 1: City Pulse & Cameras (3 cols) === */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* City Pulse Panel */}
          <TerminalCard title="City Pulse" blink>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-[#3a0000]">
                <span className="text-xs uppercase text-[#d22]/70">Threat Level</span>
                <span className={`font-bold px-2 py-0.5 text-xs uppercase ${
                  isHighRisk ? "bg-[#d22] text-[#0b0b0b] animate-pulse" : "bg-[#3a0000] text-[#d22]"
                }`}>
                  {riskLevel}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col bg-[#3a0000]/20 p-2">
                  <div className="flex items-center gap-1 text-[#d22]/60 mb-1">
                    <Thermometer className="w-3 h-3" />
                    <span className="text-[10px] uppercase">Temp</span>
                  </div>
                  <span className="text-lg">{cityWatch?.temp_c ?? "--"}°C</span>
                </div>
                
                <div className="flex flex-col bg-[#3a0000]/20 p-2">
                  <div className="flex items-center gap-1 text-[#d22]/60 mb-1">
                    <Wind className="w-3 h-3" />
                    <span className="text-[10px] uppercase">Wind</span>
                  </div>
                  <span className="text-lg">{cityWatch?.wind_kmh ?? "--"}k</span>
                </div>
              </div>

              <div className="bg-[#3a0000]/20 p-2">
                <div className="flex items-center gap-1 text-[#d22]/60 mb-1">
                  <ShieldAlert className="w-3 h-3" />
                  <span className="text-[10px] uppercase">Conditions</span>
                </div>
                <span className="text-sm uppercase tracking-wider">{cityWatch?.conditions || "UNKNOWN"}</span>
              </div>

              {cityPulseAlerts?.alerts && cityPulseAlerts.alerts.length > 0 && (
                <div className="pt-3 border-t border-[#3a0000]">
                  <div className="flex items-center gap-1 text-[#d22]/60 mb-2">
                    <Bell className="w-3 h-3" />
                    <span className="text-[10px] uppercase">Active Alerts</span>
                  </div>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {cityPulseAlerts.alerts.map((alert, i) => (
                      <div 
                        key={i} 
                        className={`text-[10px] leading-tight p-1.5 rounded border ${
                          alert.severity === "critical" 
                            ? "bg-red-900/30 border-red-500/50 text-red-400" 
                            : alert.severity === "warning"
                            ? "bg-yellow-900/30 border-yellow-500/50 text-yellow-400"
                            : "bg-[#3a0000]/30 border-[#3a0000] text-[#d22]/70"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <div className="flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              alert.severity === "critical" ? "bg-red-500 animate-pulse" 
                              : alert.severity === "warning" ? "bg-yellow-500"
                              : "bg-[#d22]/50"
                            }`} />
                            <span className="font-bold uppercase text-[8px]">
                              {alert.type} • {alert.source}
                            </span>
                          </div>
                          {alert.time && (
                            <span className="text-[8px] opacity-60">
                              {format(new Date(alert.time), "HH:mm")}
                            </span>
                          )}
                        </div>
                        <div>{alert.title}</div>
                        {alert.description && (
                          <div className="text-[9px] opacity-70 mt-0.5">{alert.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TerminalCard>

          {/* Cameras Panel - Live Honolulu DOT Traffic Cameras */}
          <TerminalCard title="Surveillance" headerRight={<Video className="w-4 h-4 animate-pulse" />}>
            <div className="space-y-3">
              {cameras?.cameras?.length && cameras.cameras[activeCameraIndex] ? (
                <>
                  <div className="relative aspect-video bg-[#000] border border-[#3a0000] overflow-hidden">
                    {/* YouTube Live Stream - Continuous Video */}
                    <iframe
                      src={cameras.cameras[activeCameraIndex].url}
                      className="w-full h-full"
                      allow="autoplay; encrypted-media"
                      title={cameras.cameras[activeCameraIndex].name}
                      data-testid={`iframe-camera-${activeCameraIndex}`}
                    />
                    <div className="absolute top-1 left-1 bg-[#0b0b0b]/90 px-2 py-0.5 text-[10px] text-[#d22] uppercase border border-[#3a0000] z-10 pointer-events-none">
                      {cameras.cameras[activeCameraIndex].name}
                    </div>
                    <div className="absolute top-1 right-1 flex items-center gap-1 z-10 pointer-events-none">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-[8px] text-red-500 uppercase">Live</span>
                    </div>
                    <div className="absolute bottom-1 left-1 bg-[#0b0b0b]/90 px-2 py-0.5 text-[8px] text-[#d22]/60 uppercase border border-[#3a0000] z-10 pointer-events-none">
                      {cameras.cameras[activeCameraIndex].type}
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-1 justify-center">
                    {cameras.cameras.map((cam, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveCameraIndex(idx)}
                        className={`w-2 h-2 transition-all ${
                          idx === activeCameraIndex 
                            ? "bg-[#d22] scale-125" 
                            : "bg-[#3a0000] hover:bg-[#d22]/50"
                        }`}
                        data-testid={`button-camera-dot-${idx}`}
                      />
                    ))}
                  </div>
                  
                  <div className="text-[10px] text-center text-[#d22]/40 uppercase tracking-wider">
                    Live Stream ({activeCameraIndex + 1}/{cameras.cameras.length})
                  </div>
                </>
              ) : (
                <div className="h-32 flex flex-col items-center justify-center text-[#d22]/40 border border-[#3a0000] border-dashed">
                  <Video className="w-8 h-8 mb-2 opacity-50" />
                  <span className="text-xs uppercase tracking-widest">Loading feeds...</span>
                </div>
              )}
            </div>
          </TerminalCard>

          {/* Summary / Stats */}
          <TerminalCard title="Analytics">
             <div className="space-y-4">
               <div>
                 <div className="text-xs uppercase text-[#d22]/50 mb-2">Hot Zones (7d)</div>
                 <div className="space-y-1">
                   {summary?.hot_locations_7d?.map((loc, i) => (
                     <div key={i} className="flex justify-between text-xs border-b border-[#3a0000] pb-1 last:border-0">
                       <span>{loc.location}</span>
                       <span className="font-bold">{loc.n}</span>
                     </div>
                   ))}
                   {!summary?.hot_locations_7d?.length && <div className="text-xs text-[#3a0000]">No data available</div>}
                 </div>
               </div>
               
               <div>
                 <div className="text-xs uppercase text-[#d22]/50 mb-2">Crime Types (30d)</div>
                 <div className="space-y-1">
                   {summary?.top_case_types_30d?.map((type, i) => (
                     <div key={i} className="flex justify-between text-xs border-b border-[#3a0000] pb-1 last:border-0">
                       <span>{type.crime_type}</span>
                       <span className="font-bold">{type.n}</span>
                     </div>
                   ))}
                 </div>
               </div>
             </div>
          </TerminalCard>
        </div>

        {/* === COLUMN 2: Case Files (5 cols) === */}
        <div className="lg:col-span-5 space-y-6">
          <TerminalCard 
            title="Active Case Files" 
            className="h-full min-h-[500px]"
            headerRight={<CreateCaseDialog />}
          >
            <div className="space-y-2">
              {cases?.map((c) => (
                <motion.div 
                  key={c.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-[#3a0000]/10 border border-[#3a0000] p-3 hover:bg-[#3a0000]/20 transition-colors group cursor-pointer relative overflow-hidden"
                >
                  <div className="absolute right-0 top-0 p-1">
                    <span className={`text-[10px] uppercase px-1 border ${
                      c.status === 'Open' ? 'border-[#d22] text-[#d22]' : 'border-gray-600 text-gray-500'
                    }`}>
                      {c.status}
                    </span>
                  </div>
                  
                  <div className="flex items-baseline gap-2 mb-1">
                    <span className="text-xs font-bold text-[#d22] bg-[#3a0000]/30 px-1">{c.caseId}</span>
                    <span className="text-sm font-bold uppercase">{c.crimeType}</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 text-xs text-[#d22]/70 mb-2">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {c.location}
                    </div>
                    <div className="flex items-center gap-1">
                      <Radio className="w-3 h-3" /> {c.source}
                    </div>
                  </div>
                  
                  {c.notes && (
                    <div className="text-xs text-[#d22]/50 font-mono pl-2 border-l border-[#3a0000] line-clamp-2">
                      {c.notes}
                    </div>
                  )}
                  
                  <div className="absolute bottom-1 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <FileText className="w-4 h-4 text-[#d22]" />
                  </div>
                </motion.div>
              ))}
              
              {!cases?.length && (
                <div className="text-center py-10 text-[#d22]/30 italic">
                  No active cases found in database.
                </div>
              )}
            </div>
          </TerminalCard>
        </div>

        {/* === COLUMN 3: Field Logs (4 cols) === */}
        <div className="lg:col-span-4 space-y-6">
          <TerminalCard 
            title="Field Operations Log" 
            className="h-full min-h-[500px]"
            headerRight={<CreateLogDialog />}
          >
            <div className="relative border-l border-[#3a0000] ml-3 space-y-6 pl-6 py-2">
              {logs?.map((log, idx) => (
                <motion.div 
                  key={log.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="relative"
                >
                  {/* Timeline dot */}
                  <div className="absolute -left-[29px] top-1 w-3 h-3 bg-[#0b0b0b] border border-[#d22] rounded-full flex items-center justify-center">
                    <div className="w-1 h-1 bg-[#d22] rounded-full" />
                  </div>
                  
                  <div className="text-[10px] text-[#d22]/50 uppercase tracking-widest mb-1 flex justify-between">
                    <span>{format(new Date(log.ts), "HH:mm")} • {log.location}</span>
                    <span className="text-[#3a0000]">{format(new Date(log.ts), "MMM dd")}</span>
                  </div>
                  
                  <div className="text-sm text-[#d22]/90 font-mono leading-relaxed break-words bg-[#3a0000]/5 p-2 border-l-2 border-[#3a0000] hover:border-[#d22] transition-colors">
                    {log.text}
                  </div>
                </motion.div>
              ))}

              {!logs?.length && (
                <div className="text-center py-10 text-[#d22]/30 italic">
                  Log encryption key pending... No entries.
                </div>
              )}
            </div>
          </TerminalCard>
        </div>

      </div>

      {/* Live Crime Feed from HPD */}
      <div className="mt-6">
        <TerminalCard 
          title="Live Crime Feed" 
          headerRight={
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#d22] animate-pulse" />
              <span className="text-[10px] uppercase text-[#d22]/50">HPD Open Data</span>
            </div>
          }
        >
          <div className="text-[10px] text-[#d22]/40 mb-3 uppercase tracking-wider">
            Real incidents from Honolulu Police Department • Auto-refreshes every 60s
            {liveCrimes?.lastUpdated && (
              <span className="ml-2">• Last sync: {format(new Date(liveCrimes.lastUpdated), "HH:mm:ss")}</span>
            )}
          </div>
          
          {liveCrimesLoading ? (
            <div className="text-center py-8 text-[#d22]/30">
              <AlertTriangle className="w-8 h-8 mx-auto mb-2 animate-pulse" />
              <span className="text-xs uppercase">Connecting to HPD network...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              <AnimatePresence>
                {liveCrimes?.incidents?.map((crime, idx) => (
                  <motion.div
                    key={crime.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="bg-[#3a0000]/10 border border-[#3a0000] p-3 hover:bg-[#3a0000]/20 transition-colors"
                    data-testid={`crime-incident-${crime.id}`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className="text-sm font-bold uppercase text-[#d22] truncate flex-1">
                        {crime.offense}
                      </span>
                      <AlertTriangle className="w-3 h-3 text-[#d22]/50 flex-shrink-0" />
                    </div>
                    
                    <div className="text-[10px] text-[#d22]/50 space-y-0.5">
                      {crime.location && (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">{crime.location}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1">
                        <Activity className="w-3 h-3" />
                        <span>{crime.date ? format(new Date(crime.date), "MMM dd, yyyy") : "Unknown date"}</span>
                        {crime.beat && <span className="ml-1">• Beat {crime.beat}</span>}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              
              {!liveCrimes?.incidents?.length && (
                <div className="col-span-full text-center py-8 text-[#d22]/30 italic">
                  No live crime data available.
                </div>
              )}
            </div>
          )}
        </TerminalCard>
      </div>

      {/* Utility Belt - Batman Tools */}
      <div className="mt-6">
        <TerminalCard 
          title="Utility Belt" 
          headerRight={
            <Link href="/gadgets">
              <Button variant="outline" size="sm" className="border-[#3a0000] bg-transparent hover:bg-[#3a0000] text-[#d22]/70 uppercase text-xs gap-2" data-testid="link-gadgets">
                <Shield className="w-3 h-3" /> Physical Gadgets
              </Button>
            </Link>
          }
        >
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Tool 1: Incident Logger */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-incident-logger"
              onClick={() => {
                const now = new Date();
                const timestamp = format(now, "yyyy-MM-dd HH:mm:ss");
                alert(`Incident logged at: ${timestamp}\nLocation: Honolulu\nStatus: Recording...`);
              }}
            >
              <Clock className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
              <span className="text-[10px] uppercase text-[#d22]/70">Log Incident</span>
            </button>

            {/* Tool 2: Alert Scanner */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-alert-scanner"
              onClick={() => {
                alert(`SCANNING FREQUENCIES...\n\n• Police Band: Active\n• Fire/EMS: Monitoring\n• Maritime: Clear\n• Aviation: Normal\n\nNo critical alerts detected.`);
              }}
            >
              <Radar className="w-6 h-6 text-[#d22] group-hover:animate-spin" />
              <span className="text-[10px] uppercase text-[#d22]/70">Scanner</span>
            </button>

            {/* Tool 3: Threat Calculator */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-threat-calc"
              onClick={() => {
                const threatLevel = Math.floor(Math.random() * 40) + 30;
                const status = threatLevel > 60 ? "ELEVATED" : threatLevel > 40 ? "MODERATE" : "LOW";
                alert(`THREAT ASSESSMENT\n\nCurrent Level: ${threatLevel}%\nStatus: ${status}\n\nFactors:\n• Crime Index: ${Math.floor(Math.random() * 30) + 20}%\n• Weather Risk: ${Math.floor(Math.random() * 20) + 5}%\n• Event Activity: ${Math.floor(Math.random() * 25) + 10}%`);
              }}
            >
              <Target className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">Threat Calc</span>
            </button>

            {/* Tool 4: GPS Tracker */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-gps"
              onClick={() => {
                alert(`GPS TRACKING ACTIVE\n\nCurrent Position:\nLat: 21.3069° N\nLon: 157.8583° W\n\nLocation: Honolulu, Oahu\nAltitude: 5m ASL\nAccuracy: ±3m\n\nPatrol Route: Downtown → Waikiki → Ala Moana`);
              }}
            >
              <Navigation className="w-6 h-6 text-[#d22] group-hover:rotate-45 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">GPS</span>
            </button>

            {/* Tool 5: Alert System */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-alerts"
              onClick={() => {
                alert(`ALERT SYSTEM STATUS\n\n✓ Push Notifications: Enabled\n✓ Emergency Broadcast: Armed\n✓ Silent Alarm: Ready\n✓ Bat-Signal Detector: Active\n\nNo pending alerts.`);
              }}
            >
              <Bell className="w-6 h-6 text-[#d22] group-hover:animate-bounce" />
              <span className="text-[10px] uppercase text-[#d22]/70">Alerts</span>
            </button>

            {/* Tool 6: Criminal Database */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-database"
              onClick={() => {
                alert(`CRIMINAL DATABASE\n\nTotal Records: 12,847\nActive Warrants: 234\nRecent Arrests: 47 (7d)\n\nMost Wanted:\n• Unknown Subject #1 - Armed Robbery\n• Unknown Subject #2 - Assault\n• Unknown Subject #3 - Theft\n\nDatabase: Synced with HPD`);
              }}
            >
              <Database className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">Database</span>
            </button>

            {/* Tool 7: Evidence Tracker */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-evidence"
              onClick={() => {
                const now = new Date();
                alert(`EVIDENCE TRACKER\n\nNew Evidence Logged:\nTimestamp: ${format(now, "yyyy-MM-dd HH:mm:ss")}\nCase: Pending Assignment\nType: Digital Record\nChain of Custody: Initiated\n\nTotal Items Tracked: ${Math.floor(Math.random() * 50) + 100}`);
              }}
            >
              <Crosshair className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
              <span className="text-[10px] uppercase text-[#d22]/70">Evidence</span>
            </button>

            {/* Tool 8: Night Vision */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-night-vision"
              onClick={() => {
                document.body.style.filter = document.body.style.filter === "invert(1) hue-rotate(180deg)" ? "" : "invert(1) hue-rotate(180deg)";
              }}
            >
              <Eye className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">Night Mode</span>
            </button>

            {/* Tool 9: Case ID Generator */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-case-id"
              onClick={() => {
                const caseId = `HNL-${Date.now().toString(36).toUpperCase()}`;
                alert(`NEW CASE ID GENERATED\n\n${caseId}\n\nCopied to clipboard.\nReady for field assignment.`);
                navigator.clipboard?.writeText(caseId);
              }}
            >
              <Hash className="w-6 h-6 text-[#d22] group-hover:rotate-12 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">Case ID</span>
            </button>

            {/* Tool 10: Comms Check */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-comms"
              onClick={() => {
                alert(`COMMUNICATIONS STATUS\n\n✓ Encrypted Channel: Online\n✓ Backup Frequency: Ready\n✓ Satellite Link: Connected\n✓ Local Net: Active\n\nSignal Strength: Excellent\nLatency: 12ms`);
              }}
            >
              <Radio className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
              <span className="text-[10px] uppercase text-[#d22]/70">Comms</span>
            </button>

            {/* Tool 11: Patrol Status */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-patrol"
              onClick={() => {
                const now = new Date();
                const hours = now.getHours();
                const shift = hours >= 6 && hours < 14 ? "DAY" : hours >= 14 && hours < 22 ? "SWING" : "NIGHT";
                alert(`PATROL STATUS\n\nCurrent Shift: ${shift}\nStart Time: ${format(now, "HH:mm")}\nZone: Downtown Honolulu\n\nCheckpoints Completed: ${Math.floor(Math.random() * 5) + 1}/8\nMiles Covered: ${(Math.random() * 20 + 5).toFixed(1)}\n\nNext Checkpoint: Waikiki Beachfront`);
              }}
            >
              <Shield className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
              <span className="text-[10px] uppercase text-[#d22]/70">Patrol</span>
            </button>

            {/* Tool 12: System Status */}
            <button 
              className="bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
              data-testid="tool-system"
              onClick={() => {
                alert(`BATCOMPUTER SYSTEM STATUS\n\n✓ CPU: 23% utilization\n✓ Memory: 4.2GB / 16GB\n✓ Network: Secure (TLS 1.3)\n✓ Storage: 847GB available\n✓ Uptime: ${Math.floor(Math.random() * 72) + 24} hours\n\nAll systems operational.`);
              }}
            >
              <Activity className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
              <span className="text-[10px] uppercase text-[#d22]/70">System</span>
            </button>
          </div>
        </TerminalCard>
      </div>

      {/* Real-Time Intelligence - Live Data */}
      <div className="mt-6">
        <TerminalCard title="Real-Time Intelligence">
          <p className="text-[10px] text-[#d22]/60 mb-4 uppercase tracking-wide">Live data feeds - Honolulu open data</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Link href="/crimemap">
              <button 
                className="w-full bg-[#d22]/10 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-crimemap"
              >
                <Map className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
                <span className="text-[10px] uppercase text-[#d22]/70">Crime Map</span>
                <span className="text-[8px] text-[#d22]/40">Live HPD Data</span>
              </button>
            </Link>

            <Link href="/news">
              <button 
                className="w-full bg-[#d22]/10 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-news"
              >
                <Newspaper className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
                <span className="text-[10px] uppercase text-[#d22]/70">News Monitor</span>
                <span className="text-[8px] text-[#d22]/40">OSINT Feed</span>
              </button>
            </Link>

            <Link href="/voice">
              <button 
                className="w-full bg-[#d22]/10 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-voice"
              >
                <Mic className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
                <span className="text-[10px] uppercase text-[#d22]/70">Voice Changer</span>
                <span className="text-[8px] text-[#d22]/40">Real Microphone</span>
              </button>
            </Link>

            <Link href="/audio">
              <button 
                className="w-full bg-[#d22]/10 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-audio"
              >
                <AudioLines className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
                <span className="text-[10px] uppercase text-[#d22]/70">Audio Analyzer</span>
                <span className="text-[8px] text-[#d22]/40">Stress Detection</span>
              </button>
            </Link>

            <Link href="/quicklog">
              <button 
                className="w-full bg-[#d22]/10 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-quicklog"
              >
                <AlertTriangle className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
                <span className="text-[10px] uppercase text-[#d22]/70">Quick Log</span>
                <span className="text-[8px] text-[#d22]/40">Paste Alerts</span>
              </button>
            </Link>
          </div>
        </TerminalCard>
      </div>

      {/* Detective Tools - Batman Analysis Suite */}
      <div className="mt-6">
        <TerminalCard title="Detective Analysis Suite">
          <p className="text-[10px] text-[#d22]/60 mb-4 uppercase tracking-wide">Advanced forensic and intelligence modules</p>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Link href="/cipher">
              <button 
                className="w-full bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-cipher"
              >
                <Lock className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
                <span className="text-[10px] uppercase text-[#d22]/70">Cipher Tool</span>
                <span className="text-[8px] text-[#d22]/40">Code Breaking</span>
              </button>
            </Link>

            <Link href="/facial">
              <button 
                className="w-full bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-facial"
              >
                <ScanFace className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
                <span className="text-[10px] uppercase text-[#d22]/70">Face Scan</span>
                <span className="text-[8px] text-[#d22]/40">Recognition</span>
              </button>
            </Link>

            <Link href="/hpd">
              <button 
                className="w-full bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-hpd"
              >
                <Database className="w-6 h-6 text-[#d22] group-hover:scale-110 transition-transform" />
                <span className="text-[10px] uppercase text-[#d22]/70">HPD Database</span>
                <span className="text-[8px] text-[#d22]/40">Simulated Records</span>
              </button>
            </Link>

            <Link href="/puzzle">
              <button 
                className="w-full bg-[#3a0000]/20 border border-[#3a0000] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-puzzle"
              >
                <HelpCircle className="w-6 h-6 text-[#d22] group-hover:rotate-12 transition-transform" />
                <span className="text-[10px] uppercase text-[#d22]/70">Puzzles</span>
                <span className="text-[8px] text-[#d22]/40">Riddler Decoder</span>
              </button>
            </Link>

            <Link href="/oracle">
              <button 
                className="w-full bg-[#3a0000]/20 border border-[#d22] p-4 hover:bg-[#3a0000]/40 transition-colors flex flex-col items-center gap-2 group"
                data-testid="tool-oracle"
              >
                <Brain className="w-6 h-6 text-[#d22] group-hover:animate-pulse" />
                <span className="text-[10px] uppercase text-[#d22]/70">Loona AI</span>
                <span className="text-[8px] text-[#d22]/40">Ask Anything</span>
              </button>
            </Link>
          </div>
        </TerminalCard>
      </div>

      {/* Footer Status Bar */}
      <footer className="mt-8 pt-4 border-t border-[#3a0000] text-xs text-[#d22]/40 flex flex-wrap gap-4 justify-between uppercase tracking-widest">
        <div className="flex flex-wrap gap-4">
          <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> Network: Secure</span>
          <span>Encryption: AES-256</span>
          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> Cameras: {cameras?.cameras?.length || 0} Active</span>
        </div>
        <div>
          Wayne Enterprises © 2024
        </div>
      </footer>
    </div>
  );
}
