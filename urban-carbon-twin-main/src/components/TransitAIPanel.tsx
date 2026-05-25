"use client";

import React, { useState } from "react";
import { Car, TrafficCone, AlertTriangle, ShieldCheck, Route } from "lucide-react";
import { generateTransitRecommendation, calculateTransitImpact, detectCongestionHotspots, CongestionLevel, CongestionHotspot } from "@/utils/transitLogic";

interface TransitLeftPanelProps {
  optimizationLevel: number;
  setOptimizationLevel: (val: number) => void;
}

export function TransitLeftControl({ optimizationLevel, setOptimizationLevel }: TransitLeftPanelProps) {
  return (
    <>
      <div className="flex items-center gap-2 mb-4">
        <TrafficCone className="w-4 h-4 text-orange-400" />
        <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Transit Controls</h3>
      </div>
      
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">AI Optimization Level</label>
            <span className="text-xs font-black text-orange-400">{optimizationLevel}%</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="100" 
            step="5"
            value={optimizationLevel} 
            onChange={(e) => setOptimizationLevel(Number(e.target.value))} 
            className="w-full accent-orange-400 h-1.5 bg-white/10 rounded-full appearance-none"
          />
          <p className="text-[9px] text-foreground/40 font-bold leading-relaxed pt-2">
            Higher optimization increases signal coordination distance and expands dynamic rerouting perimeters, reducing critical congestion nodes.
          </p>
        </div>
      </div>
    </>
  );
}

interface TransitRightPanelProps {
  selectedRegion: any;
  optimizationLevel: number;
  hotspots: CongestionHotspot[];
}

export function TransitRightInsight({ selectedRegion, optimizationLevel, hotspots }: TransitRightPanelProps) {
  if (!selectedRegion) {
    return (
      <div className="bg-white/5 border border-white/10 p-4 rounded-2xl text-center">
        <p className="text-[10px] font-black text-white/20 uppercase tracking-widest italic">
          Regional data pending...
        </p>
      </div>
    );
  }

  // Compute overall level from passed hotspots
  const criticals = hotspots.filter(h => h.level === "CRITICAL" || h.level === "HIGH");
  let overallLevel: CongestionLevel = "LOW";
  if (criticals.some(h => h.level === "CRITICAL")) overallLevel = "CRITICAL";
  else if (criticals.some(h => h.level === "HIGH")) overallLevel = "HIGH";
  else if (hotspots.some(h => h.level === "MEDIUM")) overallLevel = "MEDIUM";

  const recommendation = generateTransitRecommendation(overallLevel, selectedRegion?.name?.includes("Central") ? "Urban" : "Commercial");
  const impact = calculateTransitImpact(optimizationLevel);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Route className="w-4 h-4 text-orange-400" />
          <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Regional Flow Intelligence</h3>
        </div>
        
        <div className="space-y-4">
          {/* Status Metrics */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Load Profile</span>
              <span className="text-xs font-black text-white/60">{selectedRegion?.congestionZone || "Unknown"}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Public Transit</span>
              <span className="text-xs font-black text-white/60">{selectedRegion?.transitCoverage || "Neutral"}</span>
            </div>
          </div>

           {overallLevel === "CRITICAL" || overallLevel === "HIGH" ? (
             <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex gap-3">
               <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
               <div>
                 <span className="text-[10px] font-black uppercase text-red-400 block mb-1">Bottlenecks Detected</span>
                 <p className="text-[10px] text-white/70 font-bold leading-relaxed">
                   Active {overallLevel.toLowerCase()} congestion at {hotspots.length} sites. {selectedRegion?.transitCoverage === "Poor" ? "Infrastructure gaps compounding delay." : "Flow exceeding corridor capacity."}
                 </p>
               </div>
             </div>
           ) : (
             <div className="bg-orange-500/10 border border-orange-500/20 p-4 rounded-2xl flex gap-3">
               <ShieldCheck className="w-4 h-4 text-orange-400 shrink-0" />
               <div>
                 <span className="text-[10px] font-black uppercase text-orange-400 block mb-1">AI Flow Optimized</span>
                 <p className="text-[10px] text-white/70 font-bold leading-relaxed">
                   Traffic is flowing efficiently. Current AI coordination reduced idle time by {impact.idleTimeSaved} mins.
                 </p>
               </div>
             </div>
           )}

          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-3">
            <div className="flex justify-between items-center mb-1">
              <h4 className="text-[10px] font-black uppercase text-orange-400">Mitigation Strategy</h4>
              <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Calculated by TransitAI</span>
            </div>
            <div className="space-y-3">
              <div className="pb-3 border-b border-white/5">
                <span className="text-xs font-black text-white block mb-1">{recommendation.title}</span>
                <p className="text-[9px] text-white/40 font-bold italic">{recommendation.impactDesc}</p>
              </div>
              <ul className="space-y-2">
                {recommendation.actions.map((act, i) => (
                  <li key={i} className="flex items-start gap-4 text-[9px] font-bold text-white/60">
                    <div className="w-1.5 h-1.5 rounded-full bg-orange-400 shrink-0 mt-1" />
                    {act}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-6 border-t border-white/5 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Car className="w-4 h-4 text-eco-accent" />
          <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Simulated Net Impact</h3>
        </div>
        
        <div className="bg-eco-accent/10 border border-eco-accent/20 p-4 rounded-2xl flex flex-col gap-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <Route size={60} />
          </div>
          <div className="flex justify-between items-center pb-2 border-b border-eco-accent/20">
            <span className="text-[10px] font-black uppercase text-eco-accent">System-Wide Offset</span>
            <span className="text-sm font-black text-white">{impact.CO2Reduction} <span className="text-[10px] text-white/50">Tons/Day</span></span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[10px] font-black uppercase text-eco-accent block mb-1">Idle Saved</span>
              <p className="text-sm font-black text-white">{impact.idleTimeSaved} <span className="text-[10px] text-white/50">Mins</span></p>
            </div>
            <div>
              <span className="text-[10px] font-black uppercase text-eco-accent block mb-1">Fuel Economy</span>
              <p className="text-sm font-black text-white">{impact.fuelSaved} <span className="text-[10px] text-white/50">L/Day</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
