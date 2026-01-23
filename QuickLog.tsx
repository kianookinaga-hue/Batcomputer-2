import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "wouter";
import { useAppContext } from "@/App";
import { ArrowLeft, Power, Send, AlertTriangle, FileText, MapPin, Clock, Shield } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

type AnalysisResult = {
  logged: boolean;
  caseId: string;
  crimeType: string;
  threatLevel: string;
  location: string;
  analysis: string;
  timestamp: string;
};

export default function QuickLog() {
  const { shutdown } = useAppContext();
  const [alertText, setAlertText] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);

  const analyzeAlert = useMutation({
    mutationFn: async (text: string) => {
      const res = await apiRequest("POST", "/api/quicklog", { text });
      return res.json() as Promise<AnalysisResult>;
    },
    onSuccess: (data) => {
      setResult(data);
      setAlertText("");
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
    },
  });

  const handleSubmit = () => {
    if (alertText.trim().length > 5) {
      analyzeAlert.mutate(alertText.trim());
    }
  };

  const getThreatColor = (level: string) => {
    switch (level.toUpperCase()) {
      case "CRITICAL": return "text-red-500";
      case "HIGH": return "text-orange-500";
      case "MEDIUM": return "text-yellow-500";
      case "LOW": return "text-green-500";
      default: return "text-[#d22]/60";
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono p-4 md:p-6 pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none" />

      <header className="mb-6 border-b-2 border-[#d22] pb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 border-2 border-[#d22] flex items-center justify-center bg-black/50">
            <AlertTriangle className="w-6 h-6 text-[#d22]" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tighter uppercase">
              <GlitchText text="QUICK LOG" />
            </h1>
            <p className="text-xs text-[#d22]/60 uppercase tracking-widest">Alert Analysis & Logging</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <TerminalCard title="Paste Crime Alert">
            <div className="space-y-4">
              <p className="text-xs text-[#d22]/60">
                Paste notifications from Citizen, Neighbors, or other crime apps. Loona will analyze and log them automatically.
              </p>
              
              <Textarea
                value={alertText}
                onChange={(e) => setAlertText(e.target.value)}
                placeholder="Paste your crime alert here...

Example: Robbery in progress at Ala Moana Center, suspect fleeing on foot wearing dark hoodie"
                className="min-h-[200px] bg-black/50 border-[#3a0000] text-[#d22] placeholder:text-[#d22]/30 font-mono text-sm resize-none"
                data-testid="input-alert"
              />

              <div className="flex justify-between items-center">
                <span className="text-xs text-[#d22]/40">
                  {alertText.length} characters
                </span>
                <Button
                  onClick={handleSubmit}
                  disabled={alertText.trim().length < 6 || analyzeAlert.isPending}
                  className="bg-[#d22]/20 border border-[#d22] text-[#d22]"
                  data-testid="button-analyze"
                >
                  {analyzeAlert.isPending ? (
                    <>Analyzing...</>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Send to Loona
                    </>
                  )}
                </Button>
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="How It Works">
            <div className="space-y-3 text-xs text-[#d22]/60">
              <div className="flex items-start gap-2">
                <span className="text-[#d22] font-bold">1.</span>
                <span>Copy a notification from your crime alert app (Citizen, Neighbors, etc.)</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#d22] font-bold">2.</span>
                <span>Paste it into the text box above</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#d22] font-bold">3.</span>
                <span>Loona analyzes the alert: extracts crime type, location, threat level</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-[#d22] font-bold">4.</span>
                <span>Automatically logs it to your Case Files for tracking</span>
              </div>
            </div>
          </TerminalCard>
        </div>

        <div className="space-y-6">
          <TerminalCard title="Loona Analysis">
            {analyzeAlert.isPending ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 border-4 border-[#d22]/30 border-t-[#d22] rounded-full animate-spin mb-4" />
                <p className="text-sm text-[#d22]/60">Loona is analyzing the alert...</p>
              </div>
            ) : result ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#d22]/40" data-testid="result-timestamp">
                  <Clock className="w-3 h-3" />
                  <span data-testid="text-timestamp">{new Date(result.timestamp).toLocaleString()}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-[#3a0000]/30 border border-[#3a0000]" data-testid="result-caseid">
                    <div className="text-[10px] text-[#d22]/50 uppercase mb-1">Case ID</div>
                    <div className="text-sm font-bold flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      <span data-testid="text-caseid">{result.caseId}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-[#3a0000]/30 border border-[#3a0000]" data-testid="result-crimetype">
                    <div className="text-[10px] text-[#d22]/50 uppercase mb-1">Crime Type</div>
                    <div className="text-sm font-bold" data-testid="text-crimetype">{result.crimeType}</div>
                  </div>
                  <div className="p-3 bg-[#3a0000]/30 border border-[#3a0000]" data-testid="result-threatlevel">
                    <div className="text-[10px] text-[#d22]/50 uppercase mb-1">Threat Level</div>
                    <div className={`text-sm font-bold flex items-center gap-1 ${getThreatColor(result.threatLevel)}`}>
                      <Shield className="w-3 h-3" />
                      <span data-testid="text-threatlevel">{result.threatLevel}</span>
                    </div>
                  </div>
                  <div className="p-3 bg-[#3a0000]/30 border border-[#3a0000]" data-testid="result-location">
                    <div className="text-[10px] text-[#d22]/50 uppercase mb-1">Location</div>
                    <div className="text-sm font-bold flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span data-testid="text-location">{result.location || "Unknown"}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-[#3a0000]/20 border border-[#d22]/50" data-testid="result-analysis">
                  <div className="text-[10px] text-[#d22]/50 uppercase mb-2">Loona Assessment</div>
                  <p className="text-sm leading-relaxed" data-testid="text-analysis">{result.analysis}</p>
                </div>

                <div className="flex items-center gap-2 text-xs text-green-500" data-testid="status-logged">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  Alert logged to Case Files
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-[#d22]/40">
                <AlertTriangle className="w-12 h-12 mb-4 opacity-30" />
                <p className="text-sm">Paste an alert to begin analysis</p>
              </div>
            )}
          </TerminalCard>

          {analyzeAlert.isError && (
            <TerminalCard title="Error">
              <div className="text-red-500 text-sm">
                Failed to analyze alert. Please try again.
              </div>
            </TerminalCard>
          )}
        </div>
      </div>
    </div>
  );
}
