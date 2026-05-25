"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { tamilNaduRegions, TamilNaduRegion } from "@/data/tamilNaduRegions";

interface SimulationContextProps {
  evAdoption: number;
  setEvAdoption: (val: number) => void;
  treesPlanted: number;
  setTreesPlanted: (val: number) => void;
  trafficReduction: number;
  setTrafficReduction: (val: number) => void;
  carbonCapture: number;
  setCarbonCapture: (val: number) => void;
  capturePowerMode: "GRID" | "RENEWABLE" | "NUCLEAR";
  setCapturePowerMode: (mode: "GRID" | "RENEWABLE" | "NUCLEAR") => void;
  captureUnitDensity: number;
  setCaptureUnitDensity: (val: number) => void;
  reductionPercentage: number;
  selectedRegionId: string;
  setSelectedRegionId: (id: string) => void;
  selectedRegion: TamilNaduRegion;
  activeView: string;
  setActiveView: (view: string) => void;
  mapFocusPoint: { lat: number; lng: number } | null;
  setMapFocusPoint: (point: { lat: number; lng: number } | null) => void;
}

const SimulationContext = createContext<SimulationContextProps | undefined>(
  undefined
);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [evAdoption, setEvAdoption] = useState(40);
  const [treesPlanted, setTreesPlanted] = useState(55);
  const [trafficReduction, setTrafficReduction] = useState(30);
  const [carbonCapture, setCarbonCapture] = useState(20);
  const [capturePowerMode, setCapturePowerMode] = useState<"GRID" | "RENEWABLE" | "NUCLEAR">("RENEWABLE");
  const [captureUnitDensity, setCaptureUnitDensity] = useState(60);

  const [reductionPercentage, setReductionPercentage] = useState(0);
  const [selectedRegionId, setSelectedRegionId] = useState<string>("chennai_coastal");
  const [activeView, setActiveView] = useState<string>("dashboard");
  const [mapFocusPoint, setMapFocusPoint] = useState<{ lat: number; lng: number } | null>(null);

  const selectedRegion = tamilNaduRegions.find(r => r.id === selectedRegionId) || tamilNaduRegions[0];

  // Logic: finalImpact = captureUnitDensity * efficiency[power]
  const efficiency = {
    GRID: 0.4,
    RENEWABLE: 1.0,
    NUCLEAR: 0.7
  };

  // 🔥 BACKEND CALL
  const runSimulation = async () => {
    try {
      const res = await fetch("/api/simulation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          traffic: trafficReduction,
          trees: treesPlanted,
          ev: evAdoption,
          capture: captureUnitDensity * efficiency[capturePowerMode],
        }),
      });

      const data = await res.json();

      // ✅ Use backend result
      const percent = ((data.reduction ?? 0) / 12.4) * 100;
      setReductionPercentage(percent || 0);
    } catch (err) {
      console.error("Backend failed, using fallback logic");

      // 🧠 FALLBACK
      const calculated =
        evAdoption * 0.25 +
        treesPlanted * 0.2 +
        trafficReduction * 0.25 +
        (captureUnitDensity * efficiency[capturePowerMode]) * 0.3;

      setReductionPercentage(Math.max(0, Math.min(100, calculated)));
    }
  };

  // 🔁 AUTO RUN when sliders change
  useEffect(() => {
    runSimulation();
  }, [evAdoption, treesPlanted, trafficReduction, captureUnitDensity, capturePowerMode]);

  return (
    <SimulationContext.Provider
      value={{
        evAdoption,
        setEvAdoption,
        treesPlanted,
        setTreesPlanted,
        trafficReduction,
        setTrafficReduction,
        carbonCapture,
        setCarbonCapture,
        capturePowerMode,
        setCapturePowerMode,
        captureUnitDensity,
        setCaptureUnitDensity,
        reductionPercentage,
        selectedRegionId,
        setSelectedRegionId,
        selectedRegion,
        activeView,
        setActiveView,
        mapFocusPoint,
        setMapFocusPoint,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
}

export function useSimulation() {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error("useSimulation must be used within SimulationProvider");
  }
  return context;
}