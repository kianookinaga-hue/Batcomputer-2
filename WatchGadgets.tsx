import { useState, useEffect } from "react";
import { format } from "date-fns";

export default function WatchGadgets() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [alertActive, setAlertActive] = useState(false);
  const [vibrating, setVibrating] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [coords, setCoords] = useState<{lat: number, lon: number} | null>(null);
  const [compassHeading, setCompassHeading] = useState<number | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (timerRunning) {
      const timer = setInterval(() => setTimerSeconds(prev => prev + 1), 1000);
      return () => clearInterval(timer);
    }
  }, [timerRunning]);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null) {
        setCompassHeading(Math.round(e.alpha));
      }
    };
    window.addEventListener("deviceorientation", handleOrientation);
    return () => window.removeEventListener("deviceorientation", handleOrientation);
  }, []);

  const triggerVibration = () => {
    setVibrating(true);
    if ("vibrate" in navigator) {
      navigator.vibrate([100, 50, 100, 50, 200]);
    }
    setTimeout(() => setVibrating(false), 500);
  };

  const triggerAlert = () => {
    setAlertActive(true);
    triggerVibration();
    setTimeout(() => setAlertActive(false), 2000);
  };

  const toggleFlash = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      const track = stream.getVideoTracks()[0];
      const capabilities = track.getCapabilities() as any;
      if (capabilities.torch) {
        await (track as any).applyConstraints({ advanced: [{ torch: !flashActive }] });
        setFlashActive(!flashActive);
      } else {
        alert("No flashlight on this device");
        stream.getTracks().forEach(t => t.stop());
      }
    } catch {
      alert("Flashlight not available");
    }
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const s = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const getDirection = (heading: number) => {
    if (heading >= 337.5 || heading < 22.5) return "N";
    if (heading >= 22.5 && heading < 67.5) return "NE";
    if (heading >= 67.5 && heading < 112.5) return "E";
    if (heading >= 112.5 && heading < 157.5) return "SE";
    if (heading >= 157.5 && heading < 202.5) return "S";
    if (heading >= 202.5 && heading < 247.5) return "SW";
    if (heading >= 247.5 && heading < 292.5) return "W";
    return "NW";
  };

  return (
    <div 
      className="pb-mobile-nav"
      style={{
        margin: 0,
        padding: "12px",
        fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif",
        background: "#0b0b0b",
        color: "#d22",
        minHeight: "100vh",
        fontSize: "14px"
      }}
    >
      <div 
        style={{
          textAlign: "center",
          borderBottom: "1px solid #3a0000",
          paddingBottom: "8px",
          marginBottom: "12px"
        }}
      >
        <div style={{ fontSize: "10px", opacity: 0.6, letterSpacing: "2px" }}>BATCOMPUTER</div>
        <div style={{ fontSize: "24px", fontWeight: "bold" }}>{format(currentTime, "HH:mm")}</div>
        <div style={{ fontSize: "10px", opacity: 0.5 }}>{format(currentTime, "MMM dd")}</div>
      </div>

      {alertActive && (
        <div 
          style={{
            background: "#d22",
            color: "#000",
            padding: "12px",
            textAlign: "center",
            marginBottom: "8px",
            fontWeight: "bold",
            animation: "pulse 0.3s infinite"
          }}
        >
          ALERT ACTIVE
        </div>
      )}

      <button 
        onClick={triggerAlert}
        style={{
          display: "block",
          width: "100%",
          padding: "16px",
          marginBottom: "8px",
          fontSize: "16px",
          background: "#d22",
          color: "#000",
          border: "none",
          borderRadius: "12px",
          fontWeight: "bold",
          cursor: "pointer"
        }}
      >
        PANIC ALERT
      </button>

      <button 
        onClick={triggerVibration}
        style={{
          display: "block",
          width: "100%",
          padding: "14px",
          marginBottom: "8px",
          fontSize: "14px",
          background: vibrating ? "#5a0000" : "#3a0000",
          color: "#d22",
          border: "1px solid #d22",
          borderRadius: "12px",
          cursor: "pointer"
        }}
      >
        VIBRATE
      </button>

      <button 
        onClick={toggleFlash}
        style={{
          display: "block",
          width: "100%",
          padding: "14px",
          marginBottom: "8px",
          fontSize: "14px",
          background: flashActive ? "#d22" : "#3a0000",
          color: flashActive ? "#000" : "#d22",
          border: "1px solid #d22",
          borderRadius: "12px",
          cursor: "pointer"
        }}
      >
        {flashActive ? "LIGHT ON" : "BAT-SIGNAL"}
      </button>

      <div 
        style={{
          display: "flex",
          gap: "8px",
          marginBottom: "8px"
        }}
      >
        <button 
          onClick={() => {
            if (timerRunning) {
              setTimerRunning(false);
            } else {
              setTimerRunning(true);
            }
          }}
          style={{
            flex: 1,
            padding: "14px 8px",
            fontSize: "14px",
            background: timerRunning ? "#5a0000" : "#3a0000",
            color: "#d22",
            border: "1px solid #d22",
            borderRadius: "12px",
            cursor: "pointer"
          }}
        >
          {timerRunning ? "STOP" : "TIMER"}
        </button>
        <button 
          onClick={() => setTimerSeconds(0)}
          style={{
            flex: 1,
            padding: "14px 8px",
            fontSize: "14px",
            background: "#3a0000",
            color: "#d22",
            border: "1px solid #d22",
            borderRadius: "12px",
            cursor: "pointer"
          }}
        >
          RESET
        </button>
      </div>

      {timerSeconds > 0 && (
        <div 
          style={{
            textAlign: "center",
            fontSize: "28px",
            fontWeight: "bold",
            marginBottom: "12px",
            fontFamily: "monospace"
          }}
        >
          {formatTimer(timerSeconds)}
        </div>
      )}

      <div 
        style={{
          background: "#1a0000",
          border: "1px solid #3a0000",
          borderRadius: "12px",
          padding: "12px",
          marginBottom: "8px"
        }}
      >
        <div style={{ fontSize: "10px", opacity: 0.6, marginBottom: "4px" }}>COMPASS</div>
        <div style={{ fontSize: "20px", fontWeight: "bold", textAlign: "center" }}>
          {compassHeading !== null ? `${compassHeading}° ${getDirection(compassHeading)}` : "---"}
        </div>
      </div>

      <div 
        style={{
          background: "#1a0000",
          border: "1px solid #3a0000",
          borderRadius: "12px",
          padding: "12px",
          marginBottom: "8px"
        }}
      >
        <div style={{ fontSize: "10px", opacity: 0.6, marginBottom: "4px" }}>GPS</div>
        <div style={{ fontSize: "12px", textAlign: "center", fontFamily: "monospace" }}>
          {coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : "Locating..."}
        </div>
      </div>

      <button 
        onClick={() => {
          if (coords) {
            const url = `https://maps.google.com/?q=${coords.lat},${coords.lon}`;
            window.open(url, "_blank");
          }
        }}
        style={{
          display: "block",
          width: "100%",
          padding: "14px",
          marginBottom: "8px",
          fontSize: "14px",
          background: "#3a0000",
          color: "#d22",
          border: "1px solid #d22",
          borderRadius: "12px",
          cursor: "pointer"
        }}
      >
        OPEN MAP
      </button>

      <div 
        style={{
          textAlign: "center",
          fontSize: "8px",
          opacity: 0.4,
          marginTop: "16px",
          letterSpacing: "1px"
        }}
      >
        WAYNE TECH WATCH v1.0
      </div>
    </div>
  );
}
