import { useState } from "react";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Database, ArrowLeft, Power, Search, FileText, Users, AlertTriangle, MapPin, Calendar } from "lucide-react";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { useQuery } from "@tanstack/react-query";
import type { CaseFile, FieldLog } from "@shared/schema";

interface CrimeRecord {
  id: string;
  type: string;
  date: string;
  location: string;
  status: "OPEN" | "CLOSED" | "PENDING";
  severity: "HIGH" | "MEDIUM" | "LOW";
  description: string;
  suspects: number;
  officer: string;
}

const MOCK_RECORDS: CrimeRecord[] = [
  { id: "HPD-2025-0847", type: "Armed Robbery", date: "2025-01-07", location: "Ala Moana Center", status: "OPEN", severity: "HIGH", description: "Armed suspect fled scene with undisclosed cash amount", suspects: 1, officer: "Det. Kahana" },
  { id: "HPD-2025-0846", type: "Vehicle Theft", date: "2025-01-07", location: "Waikiki Parking", status: "PENDING", severity: "MEDIUM", description: "2024 Toyota Camry reported stolen", suspects: 0, officer: "Off. Tanaka" },
  { id: "HPD-2025-0845", type: "Assault", date: "2025-01-06", location: "Downtown", status: "CLOSED", severity: "MEDIUM", description: "Bar altercation, victim treated and released", suspects: 2, officer: "Det. Reyes" },
  { id: "HPD-2025-0844", type: "Burglary", date: "2025-01-06", location: "Manoa", status: "OPEN", severity: "MEDIUM", description: "Residential break-in, electronics stolen", suspects: 0, officer: "Det. Kahana" },
  { id: "HPD-2025-0843", type: "Drug Possession", date: "2025-01-05", location: "Chinatown", status: "CLOSED", severity: "LOW", description: "Suspect arrested with controlled substances", suspects: 1, officer: "Off. Nakamura" },
  { id: "HPD-2025-0842", type: "Vandalism", date: "2025-01-05", location: "Kakaako", status: "PENDING", severity: "LOW", description: "Graffiti on public property", suspects: 0, officer: "Off. Silva" },
  { id: "HPD-2025-0841", type: "Homicide", date: "2025-01-04", location: "Pearl City", status: "OPEN", severity: "HIGH", description: "Investigation ongoing - details withheld", suspects: 0, officer: "Det. Yamamoto" },
];

export default function HPDDatabase() {
  const { shutdown } = useAppContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSeverity, setFilterSeverity] = useState<string>("all");
  const [selectedRecord, setSelectedRecord] = useState<CrimeRecord | null>(null);

  const { data: casesData } = useQuery<CaseFile[]>({
    queryKey: ["/api/cases"],
  });

  const { data: logsData } = useQuery<FieldLog[]>({
    queryKey: ["/api/fieldlog/recent"],
  });

  const filteredRecords = MOCK_RECORDS.filter(record => {
    const matchesSearch = searchQuery === "" || 
      record.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.location.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === "all" || record.status === filterStatus;
    const matchesSeverity = filterSeverity === "all" || record.severity === filterSeverity;
    
    return matchesSearch && matchesStatus && matchesSeverity;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "HIGH": return "bg-red-900/50 text-red-400 border-red-500";
      case "MEDIUM": return "bg-yellow-900/50 text-yellow-400 border-yellow-500";
      case "LOW": return "bg-green-900/50 text-green-400 border-green-500";
      default: return "bg-gray-900/50 text-gray-400";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN": return "text-red-400";
      case "CLOSED": return "text-green-400";
      case "PENDING": return "text-yellow-400";
      default: return "text-gray-400";
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Database className="w-8 h-8" />
            <div>
              <GlitchText text="HPD Database" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">HONOLULU POLICE DEPARTMENT RECORDS</p>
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

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-black/30 border border-[#3a0000] text-center">
            <FileText className="w-6 h-6 mx-auto mb-2 text-[#d22]/60" />
            <p className="text-2xl font-bold">{MOCK_RECORDS.length + (casesData?.length || 0)}</p>
            <p className="text-[10px] text-[#d22]/60">TOTAL RECORDS</p>
          </div>
          <div className="p-4 bg-black/30 border border-[#3a0000] text-center">
            <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-red-400" />
            <p className="text-2xl font-bold text-red-400">{MOCK_RECORDS.filter(r => r.status === "OPEN").length}</p>
            <p className="text-[10px] text-[#d22]/60">OPEN CASES</p>
          </div>
          <div className="p-4 bg-black/30 border border-[#3a0000] text-center">
            <Users className="w-6 h-6 mx-auto mb-2 text-yellow-400" />
            <p className="text-2xl font-bold text-yellow-400">{MOCK_RECORDS.filter(r => r.severity === "HIGH").length}</p>
            <p className="text-[10px] text-[#d22]/60">HIGH PRIORITY</p>
          </div>
          <div className="p-4 bg-black/30 border border-[#3a0000] text-center">
            <MapPin className="w-6 h-6 mx-auto mb-2 text-[#d22]/60" />
            <p className="text-2xl font-bold">{logsData?.length || 0}</p>
            <p className="text-[10px] text-[#d22]/60">FIELD REPORTS</p>
          </div>
        </div>

        <TerminalCard title="Search & Filter">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#d22]/40" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by case ID, type, or location..."
                className="pl-10 bg-black/50 border-[#3a0000] text-[#d22]"
                data-testid="input-search"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-40 bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-status">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="CLOSED">Closed</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-full md:w-40 bg-black/50 border-[#3a0000] text-[#d22]" data-testid="select-severity">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent className="bg-[#0b0b0b] border-[#3a0000]">
                <SelectItem value="all">All Severity</SelectItem>
                <SelectItem value="HIGH">High</SelectItem>
                <SelectItem value="MEDIUM">Medium</SelectItem>
                <SelectItem value="LOW">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </TerminalCard>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <TerminalCard title="Crime Records">
              <ScrollArea className="h-[400px]">
                <div className="space-y-2">
                  {filteredRecords.map((record) => (
                    <div
                      key={record.id}
                      onClick={() => setSelectedRecord(record)}
                      className={`p-3 border cursor-pointer transition-colors ${
                        selectedRecord?.id === record.id
                          ? "border-[#d22] bg-[#d22]/10"
                          : "border-[#3a0000] hover:border-[#d22]/50"
                      }`}
                      data-testid={`record-${record.id}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm">{record.id}</span>
                            <Badge className={`${getSeverityColor(record.severity)} border text-[10px]`}>
                              {record.severity}
                            </Badge>
                          </div>
                          <p className="text-sm mt-1">{record.type}</p>
                          <div className="flex items-center gap-4 mt-1 text-[10px] text-[#d22]/60">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {record.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {record.date}
                            </span>
                          </div>
                        </div>
                        <span className={`text-xs font-bold ${getStatusColor(record.status)}`}>
                          {record.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TerminalCard>
          </div>

          <div>
            <TerminalCard title="Record Details">
              {selectedRecord ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{selectedRecord.id}</span>
                    <Badge className={`${getSeverityColor(selectedRecord.severity)} border`}>
                      {selectedRecord.severity}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Type:</span>
                      <span>{selectedRecord.type}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Status:</span>
                      <span className={getStatusColor(selectedRecord.status)}>{selectedRecord.status}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Date:</span>
                      <span>{selectedRecord.date}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Location:</span>
                      <span>{selectedRecord.location}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Suspects:</span>
                      <span>{selectedRecord.suspects}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Officer:</span>
                      <span>{selectedRecord.officer}</span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[#d22]/60 text-xs">Description:</span>
                    <p className="text-xs mt-1 p-2 bg-black/30 border border-[#3a0000]">
                      {selectedRecord.description}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-[#d22]/40">
                  <FileText className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">Select a record to view details</p>
                </div>
              )}
            </TerminalCard>
          </div>
        </div>
      </main>
    </div>
  );
}
