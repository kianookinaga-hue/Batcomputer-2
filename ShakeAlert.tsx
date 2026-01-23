import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Shield, Radio, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShakeAlertProps {
  onDismiss?: () => void;
}

export function ShakeAlert({ onDismiss }: ShakeAlertProps) {
  const [isActive, setIsActive] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [alertSent, setAlertSent] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const shakeThreshold = 25;
  const shakeCount = useRef(0);
  const lastShakeTime = useRef(0);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);

  const triggerEmergency = useCallback(() => {
    setIsActive(true);
    setCountdown(5);
    shakeCount.current = 0;
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setLocation(null)
      );
    }

    if (navigator.vibrate) {
      navigator.vibrate([200, 100, 200, 100, 200]);
    }
  }, []);

  const cancelEmergency = useCallback(() => {
    setIsActive(false);
    setCountdown(5);
    setAlertSent(false);
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
    }
    onDismiss?.();
  }, [onDismiss]);

  const sendAlert = useCallback(() => {
    setAlertSent(true);
    if (navigator.vibrate) {
      navigator.vibrate([500, 200, 500]);
    }
  }, []);

  useEffect(() => {
    if (isActive && countdown > 0 && !alertSent) {
      countdownRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            sendAlert();
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => {
        if (countdownRef.current) clearInterval(countdownRef.current);
      };
    }
  }, [isActive, alertSent, sendAlert, countdown]);

  useEffect(() => {
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc || acc.x === null || acc.y === null || acc.z === null) return;

      const totalAcceleration = Math.sqrt(acc.x ** 2 + acc.y ** 2 + acc.z ** 2);
      const now = Date.now();

      if (totalAcceleration > shakeThreshold) {
        if (now - lastShakeTime.current > 100) {
          shakeCount.current++;
          lastShakeTime.current = now;

          if (shakeCount.current >= 3 && !isActive) {
            triggerEmergency();
          }
        }
      }

      if (now - lastShakeTime.current > 1000) {
        shakeCount.current = 0;
      }
    };

    const requestPermission = async () => {
      if (typeof (DeviceMotionEvent as any).requestPermission === "function") {
        try {
          const permission = await (DeviceMotionEvent as any).requestPermission();
          if (permission === "granted") {
            window.addEventListener("devicemotion", handleMotion);
          }
        } catch (e) {
          console.log("Motion permission denied");
        }
      } else {
        window.addEventListener("devicemotion", handleMotion);
      }
    };

    requestPermission();

    return () => {
      window.removeEventListener("devicemotion", handleMotion);
    };
  }, [isActive, triggerEmergency]);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] bg-black/95 flex flex-col items-center justify-center"
          data-testid="emergency-alert-overlay"
        >
          <div className="absolute inset-0 overflow-hidden">
            <motion.div
              animate={{
                opacity: alertSent ? [0.3, 0.6, 0.3] : [0.1, 0.3, 0.1],
              }}
              transition={{ duration: alertSent ? 0.5 : 1, repeat: Infinity }}
              className="absolute inset-0 bg-[#d22]"
            />
            <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.3)_2px,rgba(0,0,0,0.3)_4px)] pointer-events-none" />
          </div>

          <div className="relative z-10 text-center px-6">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.5, repeat: Infinity }}
              className="mb-6"
            >
              <AlertTriangle className="w-24 h-24 text-[#d22] mx-auto" />
            </motion.div>

            {!alertSent ? (
              <>
                <h1 className="text-4xl font-mono font-bold text-[#d22] mb-4 tracking-wider">
                  EMERGENCY PROTOCOL
                </h1>
                <p className="text-xl font-mono text-white/80 mb-2">
                  Distress signal activating in
                </p>
                <motion.div
                  key={countdown}
                  initial={{ scale: 1.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-8xl font-mono font-bold text-[#d22] mb-8"
                >
                  {countdown}
                </motion.div>
                <Button
                  onClick={cancelEmergency}
                  variant="outline"
                  className="border-[#d22] text-[#d22] hover:bg-[#d22]/20 font-mono text-lg px-8 py-6"
                  data-testid="button-cancel-emergency"
                >
                  <X className="w-5 h-5 mr-2" />
                  CANCEL
                </Button>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="mb-6"
                >
                  <Shield className="w-20 h-20 text-[#d22] mx-auto" />
                </motion.div>
                <h1 className="text-3xl font-mono font-bold text-[#d22] mb-4 tracking-wider">
                  SIGNAL TRANSMITTED
                </h1>
                
                <div className="space-y-4 mb-8">
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2 }}
                    className="flex items-center justify-center gap-3 text-white/80 font-mono"
                  >
                    <Radio className="w-5 h-5 text-[#d22]" />
                    <span>Batwave frequency locked</span>
                  </motion.div>
                  
                  {location && (
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 }}
                      className="flex items-center justify-center gap-3 text-white/80 font-mono"
                    >
                      <MapPin className="w-5 h-5 text-[#d22]" />
                      <span>
                        {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                      </span>
                    </motion.div>
                  )}
                  
                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="flex items-center justify-center gap-3 text-white/80 font-mono"
                  >
                    <AlertTriangle className="w-5 h-5 text-[#d22]" />
                    <span>Backup en route</span>
                  </motion.div>
                </div>

                <Button
                  onClick={cancelEmergency}
                  className="bg-[#d22] hover:bg-[#d22]/80 font-mono text-lg px-8 py-6"
                  data-testid="button-dismiss-alert"
                >
                  ACKNOWLEDGED
                </Button>
              </>
            )}
          </div>

          <div className="absolute bottom-8 left-0 right-0 text-center">
            <p className="text-xs font-mono text-white/40">
              BATCOMPUTER EMERGENCY PROTOCOL v2.0
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useMotionPermission() {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const requestPermission = useCallback(async () => {
    if (typeof (DeviceMotionEvent as any).requestPermission === "function") {
      try {
        const permission = await (DeviceMotionEvent as any).requestPermission();
        setHasPermission(permission === "granted");
        return permission === "granted";
      } catch (e) {
        setHasPermission(false);
        return false;
      }
    } else {
      setHasPermission(true);
      return true;
    }
  }, []);

  return { hasPermission, requestPermission };
}
