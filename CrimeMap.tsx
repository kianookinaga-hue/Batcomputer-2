import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { ArrowLeft, Power, MapPin, AlertTriangle, Filter, RefreshCw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LiveCrime } from "@shared/schema";

const HONOLULU_NEIGHBORHOODS = [
  { name: "Downtown", lat: 21.3069, lng: -157.8583, color: "#d22" },
  { name: "Waikiki", lat: 21.2793, lng: -157.8292, color: "#ff6b35" },
  { name: "Ala Moana", lat: 21.2906, lng: -157.8444, color: "#f7c948" },
  { name: "Chinatown", lat: 21.3125, lng: -157.8614, color: "#d22" },
  { name: "Kalihi", lat: 21.3350, lng: -157.8700, color: "#ff6b35" },
  { name: "Manoa", lat: 21.3156, lng: -157.8028, color: "#4ecdc4" },
  { name: "Kapahulu", lat: 21.2750, lng: -157.8167, color: "#4ecdc4" },
  { name: "Makiki", lat: 21.3097, lng: -157.8289, color: "#f7c948" },
  { name: "Pearl City", lat: 21.3972, lng: -157.9731, color: "#4ecdc4" },
  { name: "Aiea", lat: 21.3861, lng: -157.9319, color: "#f7c948" },
];

export default function CrimeMap() {
  const { shutdown } = useAppContext();
  const [selectedType, setSelectedType] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<string>("24h");

  const { data: crimeData, isLoading, refetch, isFetching } = useQuery<{ incidents: LiveCrime[], lastUpdated: string }>({
    queryKey: ["/api/livecrime", 100],
  });

  const incidents = crimeData?.incidents || [];

  const offenseTypes = Array.from(new Set(incidents.map(i => i.offense))).sort();

  const filteredIncidents = incidents.filter(i => {
    if (selectedType !== "all" && i.offense !== selectedType) return false;
    return true;
  });

  const getNeighborhoodStats = () => {
    const stats: Record<string, number> = {};
    filteredIncidents.forEach(i => {
      const loc = i.location || "Unknown";
      const neighborhood = HONOLULU_NEIGHBORHOODS.find(n => 
        loc.toLowerCase().includes(n.name.toLowerCase())
      )?.name || "Other";
      stats[neighborhood] = (stats[neighborhood] || 0) + 1;
    });
    return Object.entries(stats).sort((a, b) => b[1] - a[1]);
  };

  const neighborhoodStats = getNeighborhoodStats();

  const getHeatLevel = (count: number) => {
    if (count > 10) return "CRITICAL";
    if (count > 5) return "HIGH";
    if (count > 2) return "MODERATE";
    return "LOW";
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none" />

      <header className="mb-6 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#d22] flex items-center justify-center bg-black/50">
            <MapPin className="w-6 h-6 text-[#d22]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tighter uppercase">
              <GlitchText text="CRIME MAP" />
            </h1>
            <p className="text-xs text-[#d22]/60 uppercase tracking-widest">Real-Time Honolulu Crime Data</p>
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
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <TerminalCard title="Incident Map">
            <div className="flex flex-wrap gap-3 mb-4">
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-48 bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-offense-type">
                  <Filter className="w-3 h-3 mr-2" />
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                  <SelectItem value="all">All Offenses</SelectItem>
                  {offenseTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32 bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-time-range">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                  <SelectItem value="24h">Last 24h</SelectItem>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refetch()} 
                disabled={isFetching}
                className="border-[#3a0000] text-[#d22]/70"
                data-testid="button-refresh"
              >
                <RefreshCw className={`w-4 h-4 mr-1 ${isFetching ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>

            <div className="relative bg-[#1a0a0a] border border-[#3a0000] rounded-md p-4 min-h-[400px]">
              <div className="absolute inset-0 opacity-20" style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'%3E%3Cpath d='M50,150 Q100,50 200,100 T350,150 Q300,250 200,200 T50,150' fill='none' stroke='%23d22' stroke-width='0.5'/%3E%3C/svg%3E")`,
                backgroundSize: "cover"
              }} />
              
              <div className="relative grid grid-cols-3 gap-2">
                {HONOLULU_NEIGHBORHOODS.map(neighborhood => {
                  const count = neighborhoodStats.find(s => s[0] === neighborhood.name)?.[1] || 0;
                  const heatLevel = getHeatLevel(count);
                  return (
                    <div 
                      key={neighborhood.name}
                      className={`p-3 border border-[#3a0000] bg-black/40 hover:bg-[#3a0000]/30 transition-colors cursor-pointer`}
                      data-testid={`zone-${neighborhood.name.toLowerCase().replace(' ', '-')}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase">{neighborhood.name}</span>
                        <span className={`text-[10px] px-1 ${
                          heatLevel === "CRITICAL" ? "bg-[#d22] text-black animate-pulse" :
                          heatLevel === "HIGH" ? "bg-[#ff6b35] text-black" :
                          heatLevel === "MODERATE" ? "bg-[#f7c948] text-black" :
                          "bg-[#3a0000] text-[#d22]"
                        }`}>
                          {heatLevel}
                        </span>
                      </div>
                      <div className="text-2xl font-bold">{count}</div>
                      <div className="text-[10px] text-[#d22]/50">incidents</div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t border-[#3a0000]">
                <div className="flex items-center gap-4 text-[10px] text-[#d22]/60">
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-[#d22]" /> CRITICAL (10+)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-[#ff6b35]" /> HIGH (5-10)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-[#f7c948]" /> MODERATE (2-5)
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-[#3a0000]" /> LOW (0-2)
                  </span>
                </div>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Recent Incidents" blink>
            {isLoading ? (
              <div className="text-center py-8 text-[#d22]/50">Loading real-time data...</div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {filteredIncidents.slice(0, 20).map((incident, i) => (
                  <div 
                    key={incident.id || i}
                    className="p-3 bg-[#3a0000]/20 border border-[#3a0000] flex flex-wrap gap-2 justify-between items-start"
                    data-testid={`incident-${i}`}
                  >
                    <div className="flex-1 min-w-[200px]">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertTriangle className="w-3 h-3 text-[#d22]" />
                        <span className="text-sm font-bold uppercase">{incident.offense}</span>
                      </div>
                      <div className="text-xs text-[#d22]/60">
                        <span>{incident.location || "Location unavailable"}</span>
                        {incident.beat && <span className="ml-2">Beat: {incident.beat}</span>}
                      </div>
                    </div>
                    <div className="text-xs text-[#d22]/50 text-right">
                      {incident.date}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TerminalCard>
        </div>

        <div className="space-y-6">
          <TerminalCard title="Statistics">
            <div className="space-y-4">
              <div className="bg-[#3a0000]/20 p-3 border border-[#3a0000]">
                <div className="text-xs text-[#d22]/60 uppercase mb-1">Total Incidents</div>
                <div className="text-3xl font-bold">{filteredIncidents.length}</div>
              </div>

              <div className="bg-[#3a0000]/20 p-3 border border-[#3a0000]">
                <div className="text-xs text-[#d22]/60 uppercase mb-1">Last Updated</div>
                <div className="text-sm">{crimeData?.lastUpdated || "Loading..."}</div>
              </div>

              <div className="bg-[#3a0000]/20 p-3 border border-[#3a0000]">
                <div className="text-xs text-[#d22]/60 uppercase mb-2">Data Source</div>
                <div className="text-[10px] text-[#d22]/70">
                  Honolulu Police Department Open Data Portal - Real-time crime incident reports
                </div>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Hotspots">
            <div className="space-y-2">
              {neighborhoodStats.slice(0, 5).map(([name, count], i) => (
                <div 
                  key={name}
                  className="flex items-center justify-between p-2 bg-[#3a0000]/20 border border-[#3a0000]"
                  data-testid={`hotspot-${i}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-[#d22]/50">#{i + 1}</span>
                    <span className="text-sm uppercase">{name}</span>
                  </div>
                  <span className="text-xl font-bold">{count}</span>
                </div>
              ))}
            </div>
          </TerminalCard>

          <TerminalCard title="Offense Breakdown">
            <div className="space-y-1 max-h-[200px] overflow-y-auto">
              {offenseTypes.slice(0, 10).map(type => {
                const count = filteredIncidents.filter(i => i.offense === type).length;
                const pct = Math.round((count / filteredIncidents.length) * 100) || 0;
                return (
                  <div key={type} className="flex items-center gap-2">
                    <div className="flex-1 text-[10px] uppercase truncate">{type}</div>
                    <div className="w-20 h-2 bg-[#3a0000]/30 overflow-hidden">
                      <div 
                        className="h-full bg-[#d22]" 
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-[10px] w-8 text-right">{count}</div>
                  </div>
                );
              })}
            </div>
          </TerminalCard>
        </div>
      </div>
    </div>
  );
}
