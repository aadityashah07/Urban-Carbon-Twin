"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

interface SensorData {
  co2: number;
  aqi: number;
  location: string;
  timestamp: number;
}

interface SensorContextType {
  liveData: SensorData | null;
  status: "connecting" | "live" | "offline";
  secondsAgo: number | null;
  lastCheckIn: string | null; // HH:MM:SS formatted
}

const SensorContext = createContext<SensorContextType | undefined>(undefined);

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function SensorProvider({ children }: { children: React.ReactNode }) {
  const [liveData, setLiveData] = useState<SensorData | null>(null);
  const [status, setStatus] = useState<"connecting" | "live" | "offline">("connecting");
  const [secondsAgo, setSecondsAgo] = useState<number | null>(null);
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null);

  // Fetch sensor data from API
  const fetchSensor = useCallback(async () => {
    try {
      const res = await fetch("/api/sensor", { cache: "no-store" });
      if (!res.ok) throw new Error("API Down");
      const json: SensorData = await res.json();

      // Validate data
      if (typeof json.co2 !== "number" || isNaN(json.co2)) return;
      if (typeof json.aqi !== "number" || isNaN(json.aqi)) return;

      setLiveData(json);
      setLastCheckIn(formatTime(json.timestamp));

      const elapsed = Math.floor((Date.now() - json.timestamp) / 1000);
      setSecondsAgo(elapsed);
      setStatus(elapsed < 10 ? "live" : "offline");
    } catch {
      setStatus("offline");
    }
  }, []);

  // Poll for new data every 2 seconds
  useEffect(() => {
    fetchSensor();
    const fetchInterval = setInterval(fetchSensor, 2000);
    return () => clearInterval(fetchInterval);
  }, [fetchSensor]);

  // Tick secondsAgo every second (no re-fetch needed)
  useEffect(() => {
    const ticker = setInterval(() => {
      if (liveData) {
        const elapsed = Math.floor((Date.now() - liveData.timestamp) / 1000);
        setSecondsAgo(elapsed);
        setStatus(elapsed < 10 ? "live" : "offline");
      }
    }, 1000);
    return () => clearInterval(ticker);
  }, [liveData]);

  return (
    <SensorContext.Provider value={{ liveData, status, secondsAgo, lastCheckIn }}>
      {children}
    </SensorContext.Provider>
  );
}

export function useSensor() {
  const context = useContext(SensorContext);
  if (context === undefined) {
    throw new Error("useSensor must be used within a SensorProvider");
  }
  return context;
}
