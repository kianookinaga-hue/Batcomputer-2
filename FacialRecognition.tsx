import { useState, useRef, useCallback, useEffect } from "react";
import { TerminalCard } from "@/components/TerminalCard";
import { GlitchText } from "@/components/GlitchText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScanFace, ArrowLeft, Power, Camera, Upload, RefreshCw, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { Link } from "wouter";
import { useAppContext } from "@/App";

interface ScanResult {
  id: string;
  name: string;
  matchPercent: number;
  status: "WANTED" | "PERSON OF INTEREST" | "CLEARED" | "UNKNOWN";
  lastSeen?: string;
  notes?: string;
}

const MOCK_DATABASE: ScanResult[] = [
  { id: "HPD-001", name: "UNKNOWN SUBJECT", matchPercent: 0, status: "UNKNOWN" },
  { id: "HPD-002", name: "John Doe", matchPercent: 87, status: "PERSON OF INTEREST", lastSeen: "Waikiki", notes: "Suspected involvement in harbor theft" },
  { id: "HPD-003", name: "Jane Smith", matchPercent: 94, status: "WANTED", lastSeen: "Downtown", notes: "Warrant for questioning - Riddler case" },
  { id: "HPD-004", name: "Marcus Chen", matchPercent: 72, status: "CLEARED", lastSeen: "Chinatown", notes: "Cleared of all charges" },
];

export default function FacialRecognition() {
  const { shutdown } = useAppContext();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (error) {
      console.error("Camera access denied:", error);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0);
        setCapturedImage(canvasRef.current.toDataURL("image/png"));
        stopCamera();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setCapturedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const runScan = useCallback(() => {
    if (!capturedImage) return;
    
    setIsScanning(true);
    setScanProgress(0);
    setResult(null);

    const interval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          const randomResult = MOCK_DATABASE[Math.floor(Math.random() * MOCK_DATABASE.length)];
          setResult({
            ...randomResult,
            matchPercent: randomResult.status === "UNKNOWN" ? 0 : Math.floor(Math.random() * 30) + 70
          });
          return 100;
        }
        return prev + 2;
      });
    }, 50);
  }, [capturedImage]);

  const reset = () => {
    setCapturedImage(null);
    setResult(null);
    setScanProgress(0);
    setIsScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "WANTED": return "bg-red-900/50 text-red-400 border-red-500";
      case "PERSON OF INTEREST": return "bg-yellow-900/50 text-yellow-400 border-yellow-500";
      case "CLEARED": return "bg-green-900/50 text-green-400 border-green-500";
      default: return "bg-gray-900/50 text-gray-400 border-gray-500";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "WANTED": return <AlertTriangle className="w-4 h-4" />;
      case "PERSON OF INTEREST": return <AlertTriangle className="w-4 h-4" />;
      case "CLEARED": return <CheckCircle className="w-4 h-4" />;
      default: return <XCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-[#d22] font-mono pb-mobile-nav">
      <div className="scanline z-50 pointer-events-none fixed inset-0" />

      <header className="sticky top-0 z-30 bg-[#0b0b0b]/95 backdrop-blur border-b border-[#3a0000] p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ScanFace className="w-8 h-8" />
            <div>
              <GlitchText text="Facial Recognition" className="text-xl font-bold uppercase tracking-widest" />
              <p className="text-xs text-[#d22]/60">HPD DATABASE INTERFACE</p>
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

      <main className="max-w-4xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TerminalCard title="Image Capture">
            <div className="space-y-4">
              <div className="relative aspect-video bg-black/80 border border-[#3a0000] overflow-hidden flex items-center justify-center">
                {cameraActive ? (
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                ) : capturedImage ? (
                  <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-[#d22]/40">
                    <ScanFace className="w-16 h-16 mx-auto mb-2 opacity-40" />
                    <p className="text-xs">No image loaded</p>
                  </div>
                )}
                
                {isScanning && (
                  <div className="absolute inset-0 bg-[#d22]/10 flex items-center justify-center">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-[#d22] animate-pulse" style={{ width: `${scanProgress}%` }} />
                    <div className="absolute inset-0 border-2 border-[#d22] animate-pulse" />
                    <div className="absolute w-full h-0.5 bg-[#d22]/50 animate-bounce" style={{ top: `${scanProgress}%` }} />
                  </div>
                )}

                <div className="absolute top-2 left-2 text-[8px] text-[#d22]/60">
                  <p>REC {cameraActive ? "[LIVE]" : capturedImage ? "[CAPTURED]" : "[STANDBY]"}</p>
                </div>
              </div>

              <canvas ref={canvasRef} className="hidden" />

              <div className="flex gap-2 flex-wrap">
                {!cameraActive && !capturedImage && (
                  <>
                    <Button onClick={startCamera} variant="outline" className="border-[#3a0000] text-[#d22]" data-testid="button-start-camera">
                      <Camera className="w-4 h-4 mr-2" /> Camera
                    </Button>
                    <label>
                      <Button variant="outline" className="border-[#3a0000] text-[#d22]" asChild>
                        <span><Upload className="w-4 h-4 mr-2" /> Upload</span>
                      </Button>
                      <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" data-testid="input-upload" />
                    </label>
                  </>
                )}
                {cameraActive && (
                  <>
                    <Button onClick={captureImage} className="bg-[#d22]/20 border border-[#d22] text-[#d22]" data-testid="button-capture">
                      <Camera className="w-4 h-4 mr-2" /> Capture
                    </Button>
                    <Button onClick={stopCamera} variant="outline" className="border-[#3a0000] text-[#d22]/70" data-testid="button-stop-camera">
                      Cancel
                    </Button>
                  </>
                )}
                {capturedImage && !isScanning && (
                  <>
                    <Button onClick={runScan} className="bg-[#d22]/20 border border-[#d22] text-[#d22]" data-testid="button-scan">
                      <ScanFace className="w-4 h-4 mr-2" /> Run Scan
                    </Button>
                    <Button onClick={reset} variant="outline" className="border-[#3a0000] text-[#d22]/70" data-testid="button-reset">
                      <RefreshCw className="w-4 h-4 mr-2" /> Reset
                    </Button>
                  </>
                )}
              </div>
            </div>
          </TerminalCard>

          <TerminalCard title="Scan Results">
            <div className="space-y-4">
              {isScanning && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>SCANNING HPD DATABASE...</span>
                    <span>{scanProgress}%</span>
                  </div>
                  <Progress value={scanProgress} className="h-2 bg-[#3a0000]" />
                  <div className="text-[10px] text-[#d22]/60 space-y-1">
                    <p>{scanProgress > 20 && "Analyzing facial geometry..."}</p>
                    <p>{scanProgress > 40 && "Cross-referencing HPD records..."}</p>
                    <p>{scanProgress > 60 && "Checking BOLO alerts..."}</p>
                    <p>{scanProgress > 80 && "Finalizing match..."}</p>
                  </div>
                </div>
              )}

              {result && !isScanning && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge className={`${getStatusColor(result.status)} border`}>
                      {getStatusIcon(result.status)}
                      <span className="ml-1">{result.status}</span>
                    </Badge>
                    <span className="text-xs text-[#d22]/60">{result.id}</span>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Subject:</span>
                      <span className="font-bold">{result.name}</span>
                    </div>
                    <div className="flex justify-between border-b border-[#3a0000] pb-1">
                      <span className="text-[#d22]/60">Match Confidence:</span>
                      <span className={result.matchPercent > 80 ? "text-[#d22]" : "text-yellow-500"}>
                        {result.matchPercent}%
                      </span>
                    </div>
                    {result.lastSeen && (
                      <div className="flex justify-between border-b border-[#3a0000] pb-1">
                        <span className="text-[#d22]/60">Last Seen:</span>
                        <span>{result.lastSeen}</span>
                      </div>
                    )}
                    {result.notes && (
                      <div className="pt-2">
                        <span className="text-[#d22]/60 text-xs">Notes:</span>
                        <p className="text-xs mt-1 text-[#d22]/80">{result.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!isScanning && !result && (
                <div className="text-center py-8 text-[#d22]/40">
                  <ScanFace className="w-12 h-12 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">Capture or upload an image to begin scan</p>
                </div>
              )}
            </div>
          </TerminalCard>
        </div>

        <TerminalCard title="HPD Database Status">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-3 bg-black/30 border border-[#3a0000]">
              <p className="text-2xl font-bold text-[#d22]">1,247</p>
              <p className="text-[10px] text-[#d22]/60">RECORDS</p>
            </div>
            <div className="p-3 bg-black/30 border border-[#3a0000]">
              <p className="text-2xl font-bold text-red-500">23</p>
              <p className="text-[10px] text-[#d22]/60">WANTED</p>
            </div>
            <div className="p-3 bg-black/30 border border-[#3a0000]">
              <p className="text-2xl font-bold text-yellow-500">89</p>
              <p className="text-[10px] text-[#d22]/60">POI</p>
            </div>
            <div className="p-3 bg-black/30 border border-[#3a0000]">
              <p className="text-2xl font-bold text-green-500">ONLINE</p>
              <p className="text-[10px] text-[#d22]/60">STATUS</p>
            </div>
          </div>
        </TerminalCard>
      </main>
    </div>
  );
}
