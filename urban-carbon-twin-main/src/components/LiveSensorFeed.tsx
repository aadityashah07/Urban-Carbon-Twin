"use client";

import { useSpring, useTransform, motion } from "framer-motion";
import { useEffect } from "react";
import { Radio, ShieldCheck, Clock, WifiOff } from "lucide-react";
import { useSensor } from "@/context/SensorContext";

function RollingNumber({ value, precision = 1 }: { value: number; precision?: number }) {
  const spring = useSpring(value, { stiffness: 80, damping: 25 });
  const display = useTransform(spring, (v) => v.toFixed(precision));
  useEffect(() => { spring.set(value); }, [value, spring]);
  return <motion.span>{display}</motion.span>;
}

function getAqiInfo(aqi: number) {
  if (aqi <= 50)  return { label: "Excellent", color: "text-healthy",  bg: "bg-healthy/10"  };
  if (aqi <= 100) return { label: "Moderate",  color: "text-blue-400", bg: "bg-blue-400/10" };
  if (aqi <= 150) return { label: "Unhealthy", color: "text-yellow-400", bg: "bg-yellow-400/10" };
  return           { label: "Hazardous",  color: "text-red-400",  bg: "bg-red-400/10"  };
}

function formatSecondsAgo(s: number): string {
  if (s < 5)  return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ${s % 60}s ago`;
}

export function LiveSensorFeed() {
  const { liveData, status, secondsAgo, lastCheckIn } = useSensor();

  const isLive    = status === "live";
  const isOffline = status === "offline";

  const aqiInfo = liveData ? getAqiInfo(liveData.aqi) : null;

  return (
    <div className="glass-panel p-6 rounded-[2rem] border border-white/10 relative overflow-hidden group">
      <div className="absolute top-0 right-0 -m-8 h-32 w-32 rounded-full bg-blue-500/5 blur-3xl group-hover:bg-blue-500/10 transition-all" />

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl border transition-colors ${isLive ? "bg-healthy/10 border-healthy/20" : "bg-white/5 border-white/10"}`}>
            {isLive
              ? <Radio className="w-5 h-5 text-healthy animate-pulse" />
              : <WifiOff className="w-5 h-5 text-white/20" />
            }
          </div>
          <div>
            <h3 className="text-[11px] font-black uppercase text-foreground tracking-[0.2em]">Physical Sensor Feed</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-healthy animate-pulse" : "bg-red-400"}`} />
              <p className={`text-[8px] font-black uppercase tracking-widest ${isLive ? "text-healthy" : "text-red-400"}`}>
                {status === "connecting" ? "Connecting..." : isLive ? "LIVE · ESP32-MQ135" : "OFFLINE"}
              </p>
            </div>
          </div>
        </div>

        {/* Timestamp block */}
        <div className="text-right">
          <span className="text-[7px] font-black text-white/20 uppercase tracking-widest block">Last Check-in</span>
          <span className="text-[9px] font-bold text-foreground/60 tabular-nums">
            {lastCheckIn ?? "--:--:--"}
          </span>
          {secondsAgo !== null && (
            <span className={`block text-[8px] font-bold mt-0.5 ${isLive ? "text-healthy" : "text-white/30"}`}>
              {isOffline && secondsAgo > 9 ? "Stale" : `Updated ${formatSecondsAgo(secondsAgo)}`}
            </span>
          )}
        </div>
      </div>

      {/* Readings */}
      {!liveData ? (
        <div className="py-6 text-center text-[10px] font-black text-foreground/20 uppercase tracking-widest">
          No sensor data received yet
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
            <p className="text-[8px] font-black text-white/40 uppercase tracking-widest mb-1">Live CO₂</p>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-foreground">
                <RollingNumber value={liveData.co2} />
              </span>
              <span className="text-[9px] font-bold text-foreground/30">PPM</span>
            </div>
          </div>

          <div className="p-4 bg-white/5 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
            <p className="text-[8px] font-black text-white/40 uppercase tracking-widest mb-1">AQI</p>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-black ${aqiInfo?.color || "text-foreground/20"}`}>
                <RollingNumber value={liveData.aqi} precision={0} />
              </span>
              {aqiInfo && (
                <span className={`px-2 py-0.5 rounded-full text-[7px] font-black uppercase tracking-widest ${aqiInfo.bg} ${aqiInfo.color}`}>
                  {aqiInfo.label}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3 h-3 text-healthy" />
          <span className="text-[8px] font-black text-healthy uppercase tracking-tighter">Hardware Calibration Valid</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-2.5 h-2.5 text-white/20" />
          <span className="text-[8px] font-black text-foreground/30 uppercase tracking-[0.2em]">
            {liveData?.location || "--"}
          </span>
        </div>
      </div>
    </div>
  );
}
