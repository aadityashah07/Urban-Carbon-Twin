"use client";

import React, { useEffect } from "react";
import { BatteryCharging, Zap, Info, MapPin, Gauge, AlertTriangle, CheckCircle2 } from "lucide-react";

export function EVLeftControl() {
  return (
    <>
      <div className="flex items-center gap-2 mb-4">
        <BatteryCharging className="w-4 h-4 text-cyan-400" />
        <h3 className="text-xs font-black uppercase tracking-widest text-foreground">EV Infrastructure</h3>
      </div>
      
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Detection Mode</label>
          <div className="w-full bg-cyan-400/20 border border-cyan-400/30 rounded-xl px-3 py-2 text-xs font-bold text-cyan-300">
            Automated Infrastructure Gap Analysis
          </div>
          <p className="text-[9px] text-foreground/40 font-bold leading-relaxed pt-2">
            The AI engine scans regional charging density, grid stability, and commercial traffic volume to identify optimal Level 3 Fast Charging sites.
          </p>
        </div>
      </div>
    </>
  );
}

export function EVRightInsight({ selectedRegion, onEVUpdate }: { selectedRegion: any, onEVUpdate: (nodes: any[]) => void }) {
  if (!selectedRegion) return null;

  // Logic: Identify charging gaps based on region metadata
  // If chargingDensity is Poor or Adequate, we look for commercial/industrial zones to place news nodes.
  const needsInfrastructure = selectedRegion?.chargingDensity === "Poor" || selectedRegion?.chargingDensity === "Adequate";
  const gridStrained = selectedRegion?.gridCapacity === "Strained";

  const recommendedNodes = (selectedRegion?.zones || [])
    .filter((z: any) => z.type === "commercial" || (z.type === "industrial" && needsInfrastructure))
    .map((z: any) => ({
      lat: z.lat,
      lng: z.lng,
      name: z.name,
      reason: gridStrained ? "High Grid Load Area" : "Commercial Traffic Hub",
      priority: z.baseEmission > 100 ? "CRITICAL" : "HIGH"
    }));

  // Sync nodes with map
  useEffect(() => {
    onEVUpdate(recommendedNodes);
  }, [selectedRegion, onEVUpdate]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Infrastructure Intelligence</h3>
        </div>
        
        <div className="space-y-4">
          {/* Dashboard Stats */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Grid Status</span>
              <span className={`text-xs font-black ${gridStrained ? 'text-damage animate-pulse' : 'text-healthy'}`}>
                {selectedRegion?.gridCapacity}
              </span>
            </div>
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Charging Density</span>
              <span className="text-xs font-black text-white/60">{selectedRegion?.chargingDensity}</span>
            </div>
          </div>

          {recommendedNodes.length > 0 ? (
            <>
              <div className="bg-cyan-500/10 border border-cyan-500/20 p-4 rounded-2xl flex gap-3">
                <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-black uppercase text-cyan-400 block mb-1">Infrastructure Gap Detected</span>
                  <p className="text-[10px] text-white/70 font-bold leading-relaxed">
                    Selected region shows {(selectedRegion?.chargingDensity || "").toLowerCase()} charging coverage. Deploying strategic Fast-Charging nodes is recommended for emission offset.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase text-white/40 tracking-widest block px-1">Recommended Sites</label>
                {recommendedNodes.slice(0, 3).map((node: any) => (
                  <div key={node.name} className="bg-white/5 border border-white/10 p-4 rounded-3xl space-y-3 relative overflow-hidden group">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-cyan-500/10 flex items-center justify-center border border-cyan-500/20">
                          <BatteryCharging className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div>
                          <h4 className="text-[10px] font-black text-white uppercase tracking-wider">{node.name}</h4>
                          <p className="text-[9px] text-white/40 font-bold uppercase">{node.reason}</p>
                        </div>
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${node.priority === 'CRITICAL' ? 'border-damage text-damage' : 'border-cyan-500/30 text-cyan-400'}`}>
                        {node.priority}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-healthy/5 border border-healthy/10 p-8 rounded-3xl text-center">
              <CheckCircle2 className="w-8 h-8 text-healthy mx-auto mb-3 opacity-20" />
              <p className="text-[10px] font-black text-healthy uppercase tracking-[0.2em] italic">
                EV Infrastructure Optimized for {selectedRegion.name}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
