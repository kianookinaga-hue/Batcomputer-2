import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Eye, Shield, Cpu, CheckCircle, AlertTriangle, UserPlus, UserCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as faceapi from "face-api.js";
import batmanAudio from "@assets/Thebatman_1767179085865.m4a";

interface BootSequenceProps {
  onComplete: () => void;
}

type Phase = "boot" | "loading_models" | "scan_thermal" | "scan_mesh" | "scan_biometric" | "scan_verify" | "enrolling" | "verifying" | "access_denied" | "retina" | "password" | "suitup" | "success";

type ScanStage = "thermal" | "mesh" | "biometric" | "verify";

const CORRECT_PASSWORD = "vengeance";
const FACE_STORAGE_KEY = "batcomputer_face_data";
const FACES_STORAGE_KEY = "batcomputer_faces"; // New key for multiple faces

interface StoredFace {
  name: string;
  descriptor: number[];
}

export function BootSequence({ onComplete }: BootSequenceProps) {
  const [phase, setPhase] = useState<Phase>("boot");
  const [bootLine, setBootLine] = useState(0);
  const [scanPercent, setScanPercent] = useState(0);
  const [stagePercent, setStagePercent] = useState(0);
  const [retinaPercent, setRetinaPercent] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [suitupLine, setSuitupLine] = useState(0);
  const [faceStatus, setFaceStatus] = useState<string>("Initializing...");
  const [faceDetected, setFaceDetected] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [enrolledFaces, setEnrolledFaces] = useState<StoredFace[]>([]);
  const [accessDeniedReason, setAccessDeniedReason] = useState<string>("");
  const [addingNewFace, setAddingNewFace] = useState(false);
  const [newFaceName, setNewFaceName] = useState("");
  const [completedStages, setCompletedStages] = useState<ScanStage[]>([]);
  const [eyePosition, setEyePosition] = useState<{ x: number; y: number } | null>(null);
  
  // Keep legacy single face for backward compatibility
  const [enrolledFace, setEnrolledFace] = useState<Float32Array | null>(null);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const detectionRef = useRef<number | null>(null);

  const bootLines = [
    "BATCOMPUTER v7.2.1 INITIALIZING...",
    "WAYNE ENTERPRISES SECURE BOOT",
    "LOADING NEURAL NETWORK...",
    "ENCRYPTION: AES-256 ACTIVE",
    "HONOLULU NODE: CONNECTED",
    "BIOMETRIC SCAN REQUIRED"
  ];

  const suitupGear = [
    { name: "COWL", status: "NEURAL LINK ACTIVE" },
    { name: "CONTACT LENSES", status: "RECORDING ENABLED" },
    { name: "CHEST ARMOR", status: "KEVLAR INTEGRITY 100%" },
    { name: "GAUNTLETS", status: "TASER CHARGED" },
    { name: "GRAPPLE GUN", status: "LOADED" },
    { name: "BATARANGS", status: "12 UNITS READY" },
    { name: "SMOKE PELLETS", status: "FULL STOCK" },
    { name: "ADRENALINE SHOT", status: "STANDBY" },
    { name: "BATMOBILE LINK", status: "CONNECTED" },
    { name: "VENGEANCE MODE", status: "ACTIVATED" },
  ];

  // Check for enrolled faces on mount (supports multiple faces)
  useEffect(() => {
    // First check for new multi-face format
    const storedFaces = localStorage.getItem(FACES_STORAGE_KEY);
    if (storedFaces) {
      try {
        const parsed: StoredFace[] = JSON.parse(storedFaces);
        setEnrolledFaces(parsed);
        // Also set legacy enrolledFace for backward compatibility (use first face)
        if (parsed.length > 0) {
          setEnrolledFace(new Float32Array(parsed[0].descriptor));
        }
      } catch (e) {
        console.error("Failed to load enrolled faces:", e);
      }
    } else {
      // Check for legacy single face format and migrate
      const stored = localStorage.getItem(FACE_STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const legacyFace = new Float32Array(parsed);
          setEnrolledFace(legacyFace);
          // Migrate to new format
          const migratedFaces: StoredFace[] = [{
            name: "Kiano Okinaga-Yee",
            descriptor: Array.from(legacyFace)
          }];
          setEnrolledFaces(migratedFaces);
          localStorage.setItem(FACES_STORAGE_KEY, JSON.stringify(migratedFaces));
        } catch (e) {
          console.error("Failed to load enrolled face:", e);
        }
      }
    }
  }, []);

  // Preload audio on mount
  useEffect(() => {
    // Only stop our own audio, not all audio on the page
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    // Create fresh audio instance
    const audio = new Audio(batmanAudio);
    audio.volume = 0.7;
    audio.load();
    audioRef.current = audio;
    
    return () => {
      // Cleanup audio on unmount
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Stop camera
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (detectionRef.current) {
      cancelAnimationFrame(detectionRef.current);
      detectionRef.current = null;
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      stopCamera();
    };
  }, []);

  // Load face-api models
  const loadModels = async () => {
    setFaceStatus("Loading face recognition models...");
    try {
      const MODEL_URL = "/models";
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      ]);
      setModelsLoaded(true);
      setFaceStatus("Models loaded");
      return true;
    } catch (err) {
      console.error("Failed to load models:", err);
      setFaceStatus("Failed to load models");
      return false;
    }
  };

  // Boot phase - show lines one by one, then load models
  useEffect(() => {
    if (phase === "boot") {
      intervalRef.current = setInterval(() => {
        setBootLine(prev => {
          if (prev >= bootLines.length - 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            // Go to model loading phase
            setTimeout(() => setPhase("loading_models"), 500);
            return prev;
          }
          return prev + 1;
        });
      }, 400);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase]);

  // Loading models phase
  useEffect(() => {
    if (phase === "loading_models") {
      loadModels().then(success => {
        if (success) {
          setTimeout(() => startScan(), 500);
        } else {
          // If models fail, skip to password (fallback)
          setTimeout(() => setPhase("password"), 1000);
        }
      });
    }
  }, [phase]);

  // Start camera and scan
  const startScan = async () => {
    setFaceStatus("Starting camera...");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user", width: 640, height: 480 } 
      });
      streamRef.current = stream;
      setCameraReady(true);
      setStagePercent(0);
      setCompletedStages([]);
      setPhase("scan_thermal");
    } catch (e) {
      console.log("Camera not available");
      setFaceStatus("Camera not available");
      setCameraReady(false);
      // Skip to password if no camera
      setTimeout(() => setPhase("password"), 1000);
    }
  };

  // Helper to check if we're in any scan stage
  const isScanning = phase === "scan_thermal" || phase === "scan_mesh" || phase === "scan_biometric" || phase === "scan_verify";
  
  // Get current scan stage info
  const getCurrentStage = (): { name: string; stage: ScanStage; icon: string } => {
    switch (phase) {
      case "scan_thermal": return { name: "THERMAL IMAGING", stage: "thermal", icon: "🌡️" };
      case "scan_mesh": return { name: "3D MESH MAPPING", stage: "mesh", icon: "📐" };
      case "scan_biometric": return { name: "BIOMETRIC ANALYSIS", stage: "biometric", icon: "👁️" };
      case "scan_verify": return { name: "IDENTITY VERIFICATION", stage: "verify", icon: "✓" };
      default: return { name: "SCANNING", stage: "thermal", icon: "📡" };
    }
  };

  // Attach camera to video when ready
  useEffect(() => {
    if (isScanning && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [phase, cameraReady, isScanning]);

  // Store detected face descriptor for final verification
  const detectedDescriptorRef = useRef<Float32Array | null>(null);

  // Store multiple descriptors for averaging (more accurate)
  const descriptorSamplesRef = useRef<Float32Array[]>([]);
  const landmarkSamplesRef = useRef<faceapi.FaceLandmarks68[]>([]);

  // Run multi-stage face scan - requires face to be detected at each stage
  useEffect(() => {
    if (!isScanning || !modelsLoaded || !videoRef.current) return;

    const stageOrder: Phase[] = ["scan_thermal", "scan_mesh", "scan_biometric", "scan_verify"];
    const currentStageIndex = stageOrder.indexOf(phase);
    
    let progress = 0;
    let consecutiveDetections = 0;
    let noFaceFrames = 0;
    const requiredConsecutive = 3; // Need 3 consecutive detections to progress
    const samplesNeeded = 6; // Collect 6 samples per stage for accuracy
    
    // Reset samples at start of each stage
    if (phase === "scan_thermal") {
      descriptorSamplesRef.current = [];
      landmarkSamplesRef.current = [];
    }

    const runStageDetection = async () => {
      if (!videoRef.current || !isScanning) return;

      try {
        // Use balanced detection for reliability
        const detection = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ 
            inputSize: 320, // Balanced resolution for speed and accuracy
            scoreThreshold: 0.45 // Balanced detection threshold
          }))
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (detection) {
          // Strict position checks for thorough scanning
          const box = detection.detection.box;
          const videoWidth = videoRef.current.videoWidth || 640;
          const videoHeight = videoRef.current.videoHeight || 480;
          const faceRatio = (box.width * box.height) / (videoWidth * videoHeight);
          const centerX = box.x + box.width / 2;
          const centerY = box.y + box.height / 2;
          
          // Relaxed centering requirements for better usability
          const isCentered = centerX > videoWidth * 0.25 && centerX < videoWidth * 0.75 && 
                            centerY > videoHeight * 0.15 && centerY < videoHeight * 0.75;
          const isCloseEnough = faceRatio > 0.06; // Face must be at least 6% of frame
          const isNotTooClose = faceRatio < 0.65; // Allow closer faces
          
          // Check face angle using landmarks (must be facing forward)
          const landmarks = detection.landmarks;
          const leftEye = landmarks.getLeftEye();
          const rightEye = landmarks.getRightEye();
          const nose = landmarks.getNose();
          
          // Calculate eye level difference (should be minimal if facing forward)
          const leftEyeCenter = leftEye.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
          const rightEyeCenter = rightEye.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
          leftEyeCenter.x /= leftEye.length;
          leftEyeCenter.y /= leftEye.length;
          rightEyeCenter.x /= rightEye.length;
          rightEyeCenter.y /= rightEye.length;
          
          const eyeLevelDiff = Math.abs(leftEyeCenter.y - rightEyeCenter.y);
          const eyeDistance = Math.abs(leftEyeCenter.x - rightEyeCenter.x);
          const isFacingForward = eyeLevelDiff < eyeDistance * 0.35; // More forgiving head tilt
          
          // Check nose is centered between eyes (not turned sideways)
          const noseCenter = nose[3]; // Tip of nose
          const expectedNoseX = (leftEyeCenter.x + rightEyeCenter.x) / 2;
          const noseCentered = Math.abs(noseCenter.x - expectedNoseX) < eyeDistance * 0.45;
          
          if (isCentered && isCloseEnough && isNotTooClose && isFacingForward && noseCentered) {
            setFaceDetected(true);
            consecutiveDetections++;
            noFaceFrames = 0;
            
            // Track eye position for iris scanner (use right eye, mirrored for camera)
            const displayWidth = 288; // w-72
            const displayHeight = 288; // h-72
            const scaleX = displayWidth / videoWidth;
            const scaleY = displayHeight / videoHeight;
            // Mirror the X coordinate since video is flipped
            const eyeX = displayWidth - (rightEyeCenter.x * scaleX);
            const eyeY = rightEyeCenter.y * scaleY;
            setEyePosition({ x: eyeX, y: eyeY });
            
            // Collect samples for averaging
            descriptorSamplesRef.current.push(detection.descriptor);
            landmarkSamplesRef.current.push(detection.landmarks);
            
            // Keep only recent samples
            if (descriptorSamplesRef.current.length > samplesNeeded * 2) {
              descriptorSamplesRef.current = descriptorSamplesRef.current.slice(-samplesNeeded);
              landmarkSamplesRef.current = landmarkSamplesRef.current.slice(-samplesNeeded);
            }
            
            // Calculate average descriptor for more accurate matching
            if (descriptorSamplesRef.current.length >= 3) {
              const avgDescriptor = new Float32Array(128);
              for (let i = 0; i < 128; i++) {
                let sum = 0;
                for (const desc of descriptorSamplesRef.current) {
                  sum += desc[i];
                }
                avgDescriptor[i] = sum / descriptorSamplesRef.current.length;
              }
              detectedDescriptorRef.current = avgDescriptor;
            } else {
              detectedDescriptorRef.current = detection.descriptor;
            }
            
            // Progress once we have stable detection
            if (consecutiveDetections >= requiredConsecutive) {
              progress = Math.min(100, progress + 4); // Faster progress for better UX
              setStagePercent(progress);
            }
            
            // Stage-specific detailed status messages
            const stageMessages: Record<Phase, string[]> = {
              "scan_thermal": [
                "Detecting infrared signature...", 
                "Mapping facial heat zones...", 
                "Analyzing vascular patterns...", 
                "Measuring skin temperature variance...",
                "Thermal profile locked"
              ],
              "scan_mesh": [
                "Scanning facial topology...", 
                "Constructing 3D point cloud...", 
                "Mapping 68 facial landmarks...", 
                "Calculating geometric ratios...",
                "3D mesh structure complete"
              ],
              "scan_biometric": [
                "Analyzing inter-pupillary distance...", 
                "Measuring nose-to-chin ratio...", 
                "Scanning unique facial markers...", 
                "Computing biometric hash...",
                "Biometric signature captured"
              ],
              "scan_verify": [
                `Comparing ${descriptorSamplesRef.current.length} samples...`, 
                "Cross-referencing stored profile...", 
                "Validating geometric match...", 
                "Confirming identity markers...",
                "Identity verification complete"
              ],
              "boot": [""], "loading_models": [""], "enrolling": [""], "verifying": [""], "access_denied": [""], "retina": [""], "password": [""], "suitup": [""], "success": [""]
            };
            const msgs = stageMessages[phase] || ["Processing..."];
            const msgIndex = Math.min(Math.floor(progress / 20), msgs.length - 1);
            setFaceStatus(msgs[msgIndex]);
          } else {
            setFaceDetected(false);
            consecutiveDetections = 0;
            
            // Detailed positioning feedback
            if (!isCentered) {
              const xDir = centerX < videoWidth * 0.35 ? "right" : centerX > videoWidth * 0.65 ? "left" : "";
              const yDir = centerY < videoHeight * 0.25 ? "down" : centerY > videoHeight * 0.65 ? "up" : "";
              setFaceStatus(`Move face ${yDir} ${xDir}`.trim() || "Center your face");
            } else if (!isCloseEnough) {
              setFaceStatus("Move closer to camera");
            } else if (!isNotTooClose) {
              setFaceStatus("Move back slightly");
            } else if (!isFacingForward) {
              setFaceStatus("Keep head level - don't tilt");
            } else if (!noseCentered) {
              setFaceStatus("Face the camera directly");
            }
          }
        } else {
          setFaceDetected(false);
          consecutiveDetections = 0;
          noFaceFrames++;
          setFaceStatus("No face detected - position face in frame");
          
          // Decay progress if face is lost
          if (noFaceFrames > 15 && progress > 0) {
            progress = Math.max(0, progress - 2);
            setStagePercent(progress);
          }
        }

        // Check if stage is complete
        if (progress >= 100) {
          const currentStage = getCurrentStage().stage;
          setCompletedStages(prev => [...prev, currentStage]);
          
          // Move to next stage or finish
          if (phase === "scan_thermal") {
            setStagePercent(0);
            setTimeout(() => setPhase("scan_mesh"), 500);
          } else if (phase === "scan_mesh") {
            setStagePercent(0);
            setTimeout(() => setPhase("scan_biometric"), 500);
          } else if (phase === "scan_biometric") {
            setStagePercent(0);
            setTimeout(() => setPhase("scan_verify"), 500);
          } else if (phase === "scan_verify") {
            // Final verification stage - check identity
            const descriptor = detectedDescriptorRef.current;
            if (!descriptor) {
              stopCamera();
              setAccessDeniedReason("Failed to capture biometrics");
              setPhase("access_denied");
              return;
            }
            
            if (addingNewFace) {
              setPhase("enrolling");
              setFaceStatus(`Enrolling new face: ${newFaceName || "Unknown"}...`);
              
              const descriptorArray = Array.from(descriptor);
              const newFace: StoredFace = {
                name: newFaceName || `Face ${enrolledFaces.length + 1}`,
                descriptor: descriptorArray
              };
              
              const updatedFaces = [...enrolledFaces, newFace];
              localStorage.setItem(FACES_STORAGE_KEY, JSON.stringify(updatedFaces));
              setEnrolledFaces(updatedFaces);
              setAddingNewFace(false);
              setNewFaceName("");
              
              setTimeout(() => {
                setFaceStatus(`Face "${newFace.name}" enrolled!`);
                setTimeout(() => {
                  stopCamera();
                  setPhase("retina");
                }, 1000);
              }, 1500);
            } else if (enrolledFaces.length > 0 || enrolledFace) {
              setPhase("verifying");
              setFaceStatus("Running comprehensive identity check...");
              
              let matched = false;
              let matchedName = "";
              let bestDistance = Infinity;
              const threshold = 0.48; // Balanced threshold for recognition
              
              // Use averaged descriptor for most accurate comparison
              const sampledDescriptor = detectedDescriptorRef.current;
              if (!sampledDescriptor) {
                stopCamera();
                setAccessDeniedReason("Insufficient biometric samples");
                setPhase("access_denied");
                return;
              }
              
              // Check we have enough samples for reliable match
              if (descriptorSamplesRef.current.length < 4) {
                stopCamera();
                setAccessDeniedReason("Scan incomplete - not enough samples captured");
                setPhase("access_denied");
                return;
              }
              
              // Compare against all enrolled faces
              for (const face of enrolledFaces) {
                const storedDescriptor = new Float32Array(face.descriptor);
                const distance = faceapi.euclideanDistance(sampledDescriptor, storedDescriptor);
                console.log(`Match distance to ${face.name}: ${distance.toFixed(4)}`);
                
                if (distance < bestDistance) {
                  bestDistance = distance;
                  if (distance < threshold) {
                    matched = true;
                    matchedName = face.name;
                  }
                }
              }
              
              // Also check legacy single face if no match yet
              if (!matched && enrolledFace) {
                const distance = faceapi.euclideanDistance(sampledDescriptor, enrolledFace);
                console.log(`Match distance to legacy: ${distance.toFixed(4)}`);
                if (distance < threshold && distance < bestDistance) {
                  matched = true;
                  matchedName = "Kiano Okinaga-Yee";
                  bestDistance = distance;
                }
              }
              
              if (matched) {
                const confidence = Math.round((1 - bestDistance / threshold) * 100);
                setFaceStatus(`Identity confirmed: ${matchedName} (${confidence}% confidence)`);
                setTimeout(() => {
                  stopCamera();
                  setPhase("retina");
                }, 1500);
              } else {
                stopCamera();
                const closeness = bestDistance < 0.6 ? "Partial match detected but insufficient" : "No match found";
                setAccessDeniedReason(`ACCESS DENIED: ${closeness}`);
                setPhase("access_denied");
              }
            } else {
              setPhase("enrolling");
              setFaceStatus("Enrolling as Kiano Okinaga-Yee...");
              
              const descriptorArray = Array.from(descriptor);
              const newFace: StoredFace = { name: "Kiano Okinaga-Yee", descriptor: descriptorArray };
              const newFaces = [newFace];
              localStorage.setItem(FACES_STORAGE_KEY, JSON.stringify(newFaces));
              setEnrolledFaces(newFaces);
              setEnrolledFace(descriptor);
              
              setTimeout(() => {
                setFaceStatus("Face enrolled as Kiano Okinaga-Yee!");
                setTimeout(() => {
                  stopCamera();
                  setPhase("retina");
                }, 1000);
              }, 1500);
            }
          }
          return;
        }

        // Continue detection loop
        if (isScanning) {
          detectionRef.current = requestAnimationFrame(runStageDetection);
        }
      } catch (err) {
        console.error("Detection error:", err);
        if (isScanning) {
          detectionRef.current = requestAnimationFrame(runStageDetection);
        }
      }
    };

    const timeout = setTimeout(() => {
      runStageDetection();
    }, 500);

    return () => {
      clearTimeout(timeout);
      if (detectionRef.current) {
        cancelAnimationFrame(detectionRef.current);
      }
    };
  }, [phase, modelsLoaded, isScanning, enrolledFace, enrolledFaces, addingNewFace, newFaceName]);

  // Start camera for retina scan
  const startRetinaScan = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "user", width: 640, height: 480 } 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch (e) {
      console.log("Camera not available for retina scan");
    }
  };

  // Retina phase - use camera with eye tracking
  useEffect(() => {
    if (phase === "retina") {
      startRetinaScan();
      
      // Track eye position during retina scan
      const trackEye = async () => {
        if (!videoRef.current || !modelsLoaded) return;
        
        try {
          const detection = await faceapi
            .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ 
              inputSize: 320, 
              scoreThreshold: 0.4 
            }))
            .withFaceLandmarks();
            
          if (detection) {
            const landmarks = detection.landmarks;
            const rightEye = landmarks.getRightEye();
            const rightEyeCenter = rightEye.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
            rightEyeCenter.x /= rightEye.length;
            rightEyeCenter.y /= rightEye.length;
            
            const videoWidth = videoRef.current.videoWidth || 640;
            const videoHeight = videoRef.current.videoHeight || 480;
            const displayWidth = 288;
            const displayHeight = 288;
            const scaleX = displayWidth / videoWidth;
            const scaleY = displayHeight / videoHeight;
            const eyeX = displayWidth - (rightEyeCenter.x * scaleX);
            const eyeY = rightEyeCenter.y * scaleY;
            setEyePosition({ x: eyeX, y: eyeY });
          }
        } catch (e) {
          // Silent fail for tracking
        }
      };
      
      const eyeTrackInterval = setInterval(trackEye, 100);
      
      intervalRef.current = setInterval(() => {
        setRetinaPercent(prev => {
          if (prev >= 100) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            clearInterval(eyeTrackInterval);
            stopCamera();
            setTimeout(() => setPhase("password"), 500);
            return 100;
          }
          return prev + 2;
        });
      }, 50);
      
      return () => {
        clearInterval(eyeTrackInterval);
      };
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase, modelsLoaded]);

  // Focus input when password phase starts
  useEffect(() => {
    if (phase === "password" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [phase]);

  // Handle password submit
  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.toLowerCase() === CORRECT_PASSWORD) {
      setPasswordError(false);
      
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(err => {
          console.log("Audio play failed:", err);
        });
      }
      setPhase("suitup");
    } else {
      setPasswordError(true);
      setPassword("");
    }
  };

  // Reset all face enrollments
  const resetFaceEnrollment = () => {
    localStorage.removeItem(FACE_STORAGE_KEY);
    localStorage.removeItem(FACES_STORAGE_KEY);
    setEnrolledFace(null);
    setEnrolledFaces([]);
    setScanPercent(0);
    setFaceDetected(false);
    setFaceStatus("Initializing...");
    setPhase("loading_models");
  };

  // Add a new face (like Batman cowl) without removing existing ones
  const startAddNewFace = (faceName: string) => {
    setAddingNewFace(true);
    setNewFaceName(faceName);
    setScanPercent(0);
    setFaceDetected(false);
    setFaceStatus(`Ready to enroll: ${faceName}`);
    setPhase("loading_models");
  };

  // Suit up phase
  useEffect(() => {
    if (phase === "suitup") {
      intervalRef.current = setInterval(() => {
        setSuitupLine(prev => {
          if (prev >= suitupGear.length - 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            setTimeout(() => setPhase("success"), 800);
            return prev;
          }
          return prev + 1;
        });
      }, 350);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [phase]);

  // Success phase
  useEffect(() => {
    if (phase === "success") {
      setTimeout(onComplete, 2000);
    }
  }, [phase, onComplete]);

  return (
    <div className="fixed inset-0 bg-[#0a0a0a] z-50 flex items-center justify-center font-mono text-[#d22]">
      {/* Scanlines */}
      <div className="absolute inset-0 pointer-events-none opacity-20" style={{
        background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.3) 2px, rgba(0,0,0,0.3) 4px)"
      }} />

      <div className="w-full max-w-2xl px-6">
        
        {/* BOOT PHASE */}
        {phase === "boot" && (
          <div className="space-y-4">
            <h1 className="text-3xl font-bold text-center tracking-widest mb-8">BATCOMPUTER</h1>
            <div className="border border-[#3a0000] p-4 min-h-[200px]">
              {bootLines.slice(0, bootLine + 1).map((line, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="mb-2 text-sm"
                >
                  <span className="text-[#5a0000] mr-2">&gt;</span>{line}
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {/* LOADING MODELS PHASE */}
        {phase === "loading_models" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-6"
          >
            <Cpu className="w-16 h-16 mx-auto animate-pulse" />
            <h2 className="text-xl font-bold tracking-widest">INITIALIZING NEURAL NETWORK</h2>
            <p className="text-sm text-[#d22]/60">{faceStatus}</p>
            <div className="max-w-xs mx-auto">
              <motion.div 
                className="h-2 bg-[#3a0000]"
                initial={{ width: "0%" }}
              >
                <motion.div 
                  className="h-full bg-[#d22]"
                  animate={{ width: ["0%", "100%"] }}
                  transition={{ duration: 2, ease: "linear" }}
                />
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* MULTI-STAGE SCAN PHASES */}
        {(isScanning || phase === "enrolling" || phase === "verifying") && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-3"
          >
            {/* Stage Progress Indicator */}
            <div className="flex justify-center gap-2 mb-2">
              {(["thermal", "mesh", "biometric", "verify"] as ScanStage[]).map((stage, i) => {
                const isComplete = completedStages.includes(stage);
                const isCurrent = getCurrentStage().stage === stage && isScanning;
                return (
                  <div key={stage} className="flex items-center gap-2">
                    <motion.div 
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                        isComplete ? 'bg-green-500 border-green-500 text-black' :
                        isCurrent ? 'border-[#d22] text-[#d22] bg-[#d22]/20' :
                        'border-[#3a0000] text-[#3a0000]'
                      }`}
                      animate={isCurrent ? { scale: [1, 1.1, 1], boxShadow: ["0 0 0px #d22", "0 0 15px #d22", "0 0 0px #d22"] } : {}}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      {isComplete ? <CheckCircle className="w-4 h-4" /> : i + 1}
                    </motion.div>
                    {i < 3 && <div className={`w-6 h-0.5 ${isComplete ? 'bg-green-500' : 'bg-[#3a0000]'}`} />}
                  </div>
                );
              })}
            </div>
            
            <h2 className="text-xl font-bold tracking-widest">
              {phase === "enrolling" ? "ENROLLING BIOMETRICS" : 
               phase === "verifying" ? "FINAL VERIFICATION" : 
               getCurrentStage().name}
            </h2>
            
            {isScanning && !enrolledFace && completedStages.length === 0 && (
              <p className="text-sm text-[#d22]/60">First time? Your biometrics will be enrolled for future access.</p>
            )}
            
            <div className="relative mx-auto w-72 h-72 border-2 border-[#d22] bg-black overflow-hidden" style={{ boxShadow: faceDetected ? "0 0 40px rgba(34, 197, 94, 0.4)" : "0 0 40px rgba(221, 34, 34, 0.4)" }}>
              {/* Main video feed */}
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="absolute inset-0 w-full h-full object-cover"
                style={{ 
                  filter: phase === "scan_thermal" 
                    ? (faceDetected ? "brightness(1.2) contrast(1.3) saturate(1.5) sepia(0.3)" : "brightness(0.8) contrast(1.2) saturate(0.5)")
                    : phase === "scan_mesh"
                    ? "brightness(0.9) contrast(1.4) saturate(0)"
                    : phase === "scan_biometric"
                    ? (faceDetected ? "brightness(1) contrast(1.1)" : "brightness(0.8) contrast(1.2)")
                    : "brightness(1) contrast(1.2)",
                  transform: "scaleX(-1)" 
                }}
              />
              <canvas ref={canvasRef} className="hidden" />
              
              {/* STAGE 1: Thermal/Heat Vision Overlay - Only during thermal phase */}
              {phase === "scan_thermal" && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.6 }}
                  className="absolute inset-0 pointer-events-none mix-blend-overlay"
                  style={{
                    background: faceDetected 
                      ? "radial-gradient(ellipse at 50% 35%, rgba(255,200,0,0.8) 0%, rgba(255,100,0,0.6) 30%, rgba(200,0,0,0.4) 60%, rgba(100,0,100,0.3) 100%)"
                      : "radial-gradient(ellipse at 50% 35%, rgba(255,50,0,0.4) 0%, rgba(150,0,0,0.3) 50%, rgba(50,0,50,0.2) 100%)"
                  }}
                />
              )}
              
              {/* STAGE 2: 3D Wireframe Mesh - Only during mesh phase */}
              {phase === "scan_mesh" && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.5 }}
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      backgroundImage: `
                        linear-gradient(${faceDetected ? '#22c55e' : '#d22'} 1px, transparent 1px),
                        linear-gradient(90deg, ${faceDetected ? '#22c55e' : '#d22'} 1px, transparent 1px),
                        linear-gradient(45deg, ${faceDetected ? '#22c55e' : '#d22'} 1px, transparent 1px),
                        linear-gradient(-45deg, ${faceDetected ? '#22c55e' : '#d22'} 1px, transparent 1px)
                      `,
                      backgroundSize: "20px 20px, 20px 20px, 28px 28px, 28px 28px"
                    }}
                  />
                  <svg className="absolute inset-0 w-full h-full pointer-events-none">
                    <motion.ellipse 
                      cx="50%" cy="40%" rx="28%" ry="38%"
                      fill="none" 
                      stroke={faceDetected ? "#22c55e" : "#d22"} 
                      strokeWidth="2"
                      strokeDasharray="8,4"
                      animate={{ strokeDashoffset: [0, 24] }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.line x1="30%" y1="30%" x2="30%" y2="50%" stroke={faceDetected ? "#22c55e" : "#d22"} strokeWidth="1.5" opacity="0.7" />
                    <motion.line x1="70%" y1="30%" x2="70%" y2="50%" stroke={faceDetected ? "#22c55e" : "#d22"} strokeWidth="1.5" opacity="0.7" />
                    <motion.line x1="40%" y1="60%" x2="60%" y2="60%" stroke={faceDetected ? "#22c55e" : "#d22"} strokeWidth="1.5" opacity="0.7" />
                  </svg>
                </>
              )}
              
              {/* STAGE 3: REALISTIC IRIS SCANNER - Tracks actual eye position */}
              {phase === "scan_biometric" && (
                <>
                  {/* Dark overlay to focus on eye area */}
                  <div className="absolute inset-0 bg-black/60 pointer-events-none" />
                  
                  {/* Eye tracking scanner - follows detected eye */}
                  <motion.div 
                    className="absolute pointer-events-none"
                    style={{
                      left: eyePosition ? eyePosition.x - 50 : '50%',
                      top: eyePosition ? eyePosition.y - 50 : '30%',
                      width: 100,
                      height: 100,
                      marginLeft: eyePosition ? 0 : -50,
                      marginTop: eyePosition ? 0 : 0,
                    }}
                    animate={eyePosition ? {} : { x: [-5, 5, -5], y: [-3, 3, -3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    {/* Outer scanning ring */}
                    <motion.div
                      className="absolute inset-0 rounded-full border-2"
                      style={{ 
                        borderColor: faceDetected ? '#22c55e' : '#d22',
                        boxShadow: faceDetected ? '0 0 30px #22c55e, inset 0 0 20px rgba(34,197,94,0.3)' : '0 0 30px #d22, inset 0 0 20px rgba(221,34,34,0.3)'
                      }}
                      animate={{ rotate: 360 }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                    />
                    
                    {/* Middle scanning ring */}
                    <motion.div
                      className="absolute rounded-full border"
                      style={{ 
                        inset: 10,
                        borderColor: faceDetected ? '#22c55e' : '#d22',
                        borderStyle: 'dashed'
                      }}
                      animate={{ rotate: -360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    />
                    
                    {/* Inner iris ring */}
                    <motion.div
                      className="absolute rounded-full border-2"
                      style={{ 
                        inset: 20,
                        borderColor: faceDetected ? '#22c55e' : '#d22',
                        boxShadow: faceDetected ? 'inset 0 0 15px #22c55e' : 'inset 0 0 15px #d22'
                      }}
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    
                    {/* Pupil center dot */}
                    <motion.div
                      className="absolute rounded-full"
                      style={{ 
                        inset: 35,
                        background: faceDetected ? 'radial-gradient(circle, #22c55e 0%, transparent 70%)' : 'radial-gradient(circle, #d22 0%, transparent 70%)'
                      }}
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.5, repeat: Infinity }}
                    />
                    
                    {/* Crosshairs */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className={`absolute w-full h-[1px] ${faceDetected ? 'bg-green-500/50' : 'bg-red-500/50'}`} />
                      <div className={`absolute h-full w-[1px] ${faceDetected ? 'bg-green-500/50' : 'bg-red-500/50'}`} />
                    </div>
                    
                    {/* Corner brackets */}
                    <div className={`absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 ${faceDetected ? 'border-green-500' : 'border-red-500'}`} />
                    <div className={`absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 ${faceDetected ? 'border-green-500' : 'border-red-500'}`} />
                    <div className={`absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 ${faceDetected ? 'border-green-500' : 'border-red-500'}`} />
                    <div className={`absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 ${faceDetected ? 'border-green-500' : 'border-red-500'}`} />
                  </motion.div>
                  
                  {/* Scanning beam effect */}
                  <motion.div
                    className="absolute pointer-events-none"
                    style={{
                      left: eyePosition ? eyePosition.x - 60 : 'calc(50% - 60px)',
                      top: eyePosition ? eyePosition.y - 60 : 'calc(30% - 10px)',
                      width: 120,
                      height: 2,
                      background: `linear-gradient(90deg, transparent, ${faceDetected ? '#22c55e' : '#d22'}, transparent)`,
                    }}
                    animate={{ 
                      y: [0, 120, 0],
                      opacity: [0.3, 1, 0.3]
                    }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                  
                  {/* Status text overlay */}
                  <div className="absolute bottom-4 left-0 right-0 text-center">
                    <motion.p 
                      className={`text-xs font-mono tracking-widest ${faceDetected ? 'text-green-500' : 'text-red-500'}`}
                      animate={{ opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      {faceDetected ? 'IRIS PATTERN LOCKED' : 'ACQUIRING IRIS...'}
                    </motion.p>
                  </div>
                </>
              )}
              
              {/* STAGE 4: Verification - Targeting Reticle */}
              {phase === "scan_verify" && (
                <>
                  <motion.div 
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 pointer-events-none"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                  >
                    <div className={`absolute inset-0 border-4 ${faceDetected ? 'border-green-500' : 'border-[#d22]'} rounded-full`} style={{ boxShadow: faceDetected ? "0 0 20px #22c55e" : "0 0 20px #d22" }} />
                    <div className={`absolute top-1/2 left-0 w-full h-1 ${faceDetected ? 'bg-green-500' : 'bg-[#d22]'}`} />
                    <div className={`absolute left-1/2 top-0 w-1 h-full ${faceDetected ? 'bg-green-500' : 'bg-[#d22]'}`} />
                  </motion.div>
                  <motion.div 
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 pointer-events-none"
                    animate={{ rotate: -360 }}
                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                  >
                    <div className={`absolute inset-0 border-2 border-dashed ${faceDetected ? 'border-green-400' : 'border-[#d22]/70'} rounded-full`} />
                  </motion.div>
                  {faceDetected && (
                    <motion.div 
                      className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-green-500 font-bold text-lg"
                      animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
                      transition={{ duration: 0.5, repeat: Infinity }}
                    >
                      MATCH
                    </motion.div>
                  )}
                </>
              )}
              
              {/* Universal Scan Line */}
              <motion.div 
                className={`absolute left-0 right-0 h-1 ${faceDetected ? 'bg-green-500' : 'bg-[#d22]'}`}
                style={{ boxShadow: faceDetected ? "0 0 20px #22c55e" : "0 0 20px #d22" }}
                animate={{ top: ["0%", "100%"] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              />
              
              {/* Corners */}
              <div className={`absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2 ${faceDetected ? 'border-green-500' : 'border-[#d22]'}`} />
              <div className={`absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2 ${faceDetected ? 'border-green-500' : 'border-[#d22]'}`} />
              <div className={`absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2 ${faceDetected ? 'border-green-500' : 'border-[#d22]'}`} />
              <div className={`absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2 ${faceDetected ? 'border-green-500' : 'border-[#d22]'}`} />
              
              {/* HUD Data */}
              <div className="absolute top-2 left-10 text-[8px] font-mono" style={{ color: faceDetected ? "#22c55e" : "#d22" }}>
                STAGE {completedStages.length + 1}/4
              </div>
              <div className="absolute top-2 right-10 text-[8px] font-mono" style={{ color: faceDetected ? "#22c55e" : "#d22" }}>
                <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.5, repeat: Infinity }}>REC</motion.span>
              </div>
              
              {/* Status indicator */}
              <div className={`absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 text-xs uppercase tracking-wider font-bold ${faceDetected ? 'bg-green-500/90 text-black' : 'bg-[#d22]/90 text-black'}`} style={{ boxShadow: faceDetected ? "0 0 20px #22c55e" : "0 0 20px #d22" }}>
                {faceDetected ? "LOCKED" : "SCANNING"}
              </div>
              
              {/* No camera fallback */}
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/80">
                  <Eye className="w-16 h-16 animate-pulse" />
                </div>
              )}
            </div>
            
            {/* Current stage progress */}
            <div className="max-w-xs mx-auto space-y-1">
              <div className="flex justify-between gap-4 text-xs">
                <span className={faceDetected ? "text-green-500" : "text-[#d22]"}>{faceStatus}</span>
                <span className={faceDetected ? "text-green-500" : "text-[#d22]"}>{stagePercent}%</span>
              </div>
              <div className="h-3 bg-[#1a0000] border border-[#3a0000]">
                <motion.div 
                  className={`h-full ${faceDetected ? 'bg-green-500' : 'bg-[#d22]'}`}
                  style={{ width: `${stagePercent}%`, boxShadow: faceDetected ? "0 0 10px #22c55e" : "0 0 10px #d22" }}
                />
              </div>
            </div>
            
            {addingNewFace && isScanning && (
              <p className="text-xs text-[#d22]/80 animate-pulse">Encoding new biometric profile: {newFaceName}</p>
            )}
            {!addingNewFace && (enrolledFaces.length > 0 || enrolledFace) && isScanning && (
              <p className="text-xs text-[#d22]/40">Verifying against enrolled users...</p>
            )}
          </motion.div>
        )}

        {/* ACCESS DENIED PHASE */}
        {phase === "access_denied" && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 0.5 }}
            >
              <AlertTriangle className="w-24 h-24 mx-auto text-red-500" />
            </motion.div>
            <h2 className="text-3xl font-bold tracking-widest text-red-500">ACCESS DENIED</h2>
            <p className="text-lg text-red-400">{accessDeniedReason}</p>
            <p className="text-sm text-[#d22]/60">Only authorized users may access the Batcomputer.</p>
            
            <div className="flex flex-col gap-3 max-w-xs mx-auto">
              <Button 
                onClick={() => startAddNewFace("Batman")}
                className="bg-[#d22] hover:bg-[#ff4444] text-black font-bold"
                data-testid="button-add-batman-face"
              >
                <UserPlus className="w-4 h-4 mr-2" /> Add Batman Face
              </Button>
              <Button 
                onClick={resetFaceEnrollment}
                className="bg-[#3a0000] hover:bg-[#5a0000] text-[#d22] font-bold"
                data-testid="button-retry-face"
              >
                <UserPlus className="w-4 h-4 mr-2" /> Re-enroll All Faces
              </Button>
              <Button 
                onClick={() => {
                  setScanPercent(0);
                  setFaceDetected(false);
                  setFaceStatus("Initializing...");
                  setPhase("loading_models");
                }}
                variant="outline"
                className="border-[#3a0000] text-[#d22]"
                data-testid="button-try-again"
              >
                Try Again
              </Button>
              {enrolledFaces.length > 0 && (
                <p className="text-xs text-[#d22]/50 mt-2">
                  Enrolled faces: {enrolledFaces.map(f => f.name).join(", ")}
                </p>
              )}
            </div>
          </motion.div>
        )}

        {/* RETINA PHASE - Realistic Eye Tracking Scanner */}
        {phase === "retina" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-6"
          >
            <h2 className="text-xl font-bold tracking-widest text-green-500">RETINAL SCAN</h2>
            <p className="text-xs text-green-500/60">
              {retinaPercent < 25 ? "ACQUIRING RETINA..." : 
               retinaPercent < 50 ? "MAPPING BLOOD VESSELS" :
               retinaPercent < 75 ? "ANALYZING IRIS PATTERN" : "IDENTITY CONFIRMED"}
            </p>
            
            <div className="relative mx-auto w-72 h-72 flex items-center justify-center overflow-hidden rounded-lg border-2 border-green-500/50" style={{ boxShadow: "0 0 30px rgba(34, 197, 94, 0.3)" }}>
              {/* Video feed */}
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="absolute inset-0 w-full h-full object-cover"
                style={{ 
                  filter: "brightness(0.8) contrast(1.3) saturate(0.4) hue-rotate(80deg)",
                  transform: "scaleX(-1)"
                }}
              />
              
              {/* Dark overlay to focus on eye */}
              <div className="absolute inset-0 bg-black/70 pointer-events-none" />
              
              {/* Eye tracking scanner - follows detected eye */}
              <motion.div 
                className="absolute pointer-events-none"
                style={{
                  left: eyePosition ? eyePosition.x - 55 : '50%',
                  top: eyePosition ? eyePosition.y - 55 : '50%',
                  width: 110,
                  height: 110,
                  marginLeft: eyePosition ? 0 : -55,
                  marginTop: eyePosition ? 0 : -55,
                }}
              >
                {/* Outer scanning ring */}
                <motion.div
                  className="absolute inset-0 rounded-full border-2 border-green-500"
                  style={{ boxShadow: '0 0 40px #22c55e, inset 0 0 25px rgba(34,197,94,0.4)' }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                />
                
                {/* Secondary ring */}
                <motion.div
                  className="absolute rounded-full border border-green-400"
                  style={{ inset: 8, borderStyle: 'dashed' }}
                  animate={{ rotate: -360 }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                />
                
                {/* Inner iris detection ring */}
                <motion.div
                  className="absolute rounded-full border-2 border-green-300"
                  style={{ inset: 20, boxShadow: 'inset 0 0 20px rgba(34,197,94,0.5)' }}
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 1.2, repeat: Infinity }}
                />
                
                {/* Pupil core */}
                <motion.div
                  className="absolute rounded-full"
                  style={{ 
                    inset: 35,
                    background: 'radial-gradient(circle, #22c55e 0%, rgba(34,197,94,0.3) 50%, transparent 70%)'
                  }}
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 0.6, repeat: Infinity }}
                />
                
                {/* Crosshairs */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="absolute w-full h-[1px] bg-green-500/60" />
                  <div className="absolute h-full w-[1px] bg-green-500/60" />
                </div>
                
                {/* Corner brackets */}
                <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-green-400" />
                <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-green-400" />
                <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-green-400" />
                <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-green-400" />
                
                {/* Blood vessel pattern lines (retina-specific) */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 110 110">
                  <motion.path 
                    d="M 55 55 Q 30 40 20 55 Q 30 70 55 55" 
                    fill="none" stroke="#22c55e" strokeWidth="0.5" opacity="0.6"
                    animate={{ opacity: [0.3, 0.7, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <motion.path 
                    d="M 55 55 Q 80 40 90 55 Q 80 70 55 55" 
                    fill="none" stroke="#22c55e" strokeWidth="0.5" opacity="0.6"
                    animate={{ opacity: [0.3, 0.7, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                  />
                  <motion.path 
                    d="M 55 55 Q 40 30 55 20 Q 70 30 55 55" 
                    fill="none" stroke="#4ade80" strokeWidth="0.5" opacity="0.5"
                    animate={{ opacity: [0.2, 0.6, 0.2] }}
                    transition={{ duration: 1.8, repeat: Infinity }}
                  />
                  <motion.path 
                    d="M 55 55 Q 40 80 55 90 Q 70 80 55 55" 
                    fill="none" stroke="#4ade80" strokeWidth="0.5" opacity="0.5"
                    animate={{ opacity: [0.2, 0.6, 0.2] }}
                    transition={{ duration: 1.8, repeat: Infinity, delay: 0.3 }}
                  />
                </svg>
              </motion.div>
              
              {/* Scanning beam */}
              <motion.div
                className="absolute pointer-events-none"
                style={{
                  left: eyePosition ? eyePosition.x - 65 : 'calc(50% - 65px)',
                  top: eyePosition ? eyePosition.y - 65 : 'calc(50% - 65px)',
                  width: 130,
                  height: 2,
                  background: 'linear-gradient(90deg, transparent, #22c55e, transparent)',
                }}
                animate={{ y: [0, 130, 0], opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
              
              {/* Progress indicator */}
              {retinaPercent >= 75 && (
                <motion.div 
                  className="absolute bottom-4 left-0 right-0 text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <motion.p 
                    className="text-green-400 font-mono text-sm font-bold"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 0.3, repeat: Infinity }}
                  >
                    MATCH FOUND
                  </motion.p>
                </motion.div>
              )}
              
              <motion.div 
                className="absolute left-0 right-0 h-0.5 bg-green-400/80"
                style={{ boxShadow: "0 0 10px #22c55e" }}
                animate={{ top: ["0%", "100%"] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              />
              
              <div className="absolute top-2 left-2 text-[8px] font-mono text-green-400/60">
                ZOOM: {retinaPercent < 25 ? "1.0x" : retinaPercent < 50 ? "1.5x" : retinaPercent < 75 ? "2.5x" : "3.5x"}
              </div>
              <div className="absolute top-2 right-2 text-[8px] font-mono text-green-400/60">
                <motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.5, repeat: Infinity }}>REC</motion.span>
              </div>
              <div className="absolute bottom-2 left-2 text-[8px] font-mono text-green-400/60">
                FRAME: {Math.floor(retinaPercent * 2.4)}
              </div>
              <div className="absolute bottom-2 right-2 text-[8px] font-mono text-green-400/60">
                {retinaPercent}%
              </div>
              
              <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-green-500/60" />
              <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-green-500/60" />
              <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-green-500/60" />
              <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-green-500/60" />
            </div>
            
            <p className="text-sm text-green-500 font-mono">
              {retinaPercent < 25 ? "TRACKING EYE MOVEMENT..." : 
               retinaPercent < 50 ? "ENHANCING IMAGE..." : 
               retinaPercent < 75 ? "SCANNING IRIS PATTERN..." :
               retinaPercent < 100 ? "IDENTITY CONFIRMED" : "ACCESS GRANTED"}
            </p>
            
            <div className="max-w-xs mx-auto">
              <div className="flex justify-between text-xs mb-1 text-green-500">
                <span>ANALYSIS</span>
                <span>{retinaPercent}%</span>
              </div>
              <div className="h-2 bg-[#0a2a0a] border border-green-500/30">
                <motion.div 
                  className="h-full bg-green-500" 
                  style={{ width: `${retinaPercent}%`, boxShadow: "0 0 10px #22c55e" }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* PASSWORD PHASE */}
        {phase === "password" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center space-y-8"
          >
            <div className="space-y-2">
              <Shield className="w-16 h-16 mx-auto mb-4" />
              <h2 className="text-2xl font-bold tracking-widest">AUTHORIZATION REQUIRED</h2>
              <p className="text-sm text-[#d22]/60">Enter access code to continue</p>
            </div>
            
            <form onSubmit={handlePasswordSubmit} className="space-y-6">
              <div className="max-w-xs mx-auto">
                <input
                  ref={inputRef}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ACCESS CODE"
                  className="w-full bg-black border-2 border-[#d22] text-[#d22] px-4 py-3 text-center text-lg tracking-widest placeholder:text-[#d22]/40 focus:outline-none focus:border-[#ff4444]"
                  data-testid="input-password"
                />
                {passwordError && (
                  <motion.p 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-[#ff4444] text-sm mt-2"
                  >
                    ACCESS DENIED - INVALID CODE
                  </motion.p>
                )}
              </div>
              <Button 
                type="submit"
                className="bg-[#d22] hover:bg-[#ff4444] text-black font-bold px-10 py-6 text-lg tracking-wider"
                data-testid="button-submit-password"
              >
                AUTHENTICATE
              </Button>
            </form>
          </motion.div>
        )}

        {/* SUIT UP PHASE */}
        {phase === "suitup" && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold tracking-widest mb-2">SUITING UP</h2>
              <p className="text-sm text-[#d22]/60">Preparing tactical gear...</p>
            </div>
            
            <div className="border border-[#3a0000] p-4 max-h-[400px] overflow-hidden">
              {suitupGear.slice(0, suitupLine + 1).map((gear, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center justify-between py-2 border-b border-[#3a0000] last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-bold">{gear.name}</span>
                  </div>
                  <span className="text-xs text-[#d22]/60">{gear.status}</span>
                </motion.div>
              ))}
            </div>
            
            <div className="text-center">
              <div className="text-xs text-[#d22]/50">
                {Math.round(((suitupLine + 1) / suitupGear.length) * 100)}% COMPLETE
              </div>
              <div className="h-1 bg-[#3a0000] mt-2 max-w-xs mx-auto">
                <motion.div 
                  className="h-full bg-[#d22]" 
                  initial={{ width: 0 }}
                  animate={{ width: `${((suitupLine + 1) / suitupGear.length) * 100}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* SUCCESS PHASE */}
        {phase === "success" && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center space-y-6"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="relative"
            >
              <div className="w-32 h-32 mx-auto border-4 border-[#d22] flex items-center justify-center bg-black/50">
                <span className="text-6xl font-black text-[#d22]" style={{ fontFamily: "serif" }}>B</span>
              </div>
            </motion.div>
            <h2 className="text-3xl font-bold text-[#d22] tracking-widest">I AM VENGEANCE</h2>
            <p className="text-lg text-[#d22]/70">The night awaits, Dark Knight</p>
            <div className="text-xs text-[#d22]/40 uppercase tracking-widest">
              Gotham Protocol: Active
            </div>
          </motion.div>
        )}

      </div>
    </div>
  );
}
