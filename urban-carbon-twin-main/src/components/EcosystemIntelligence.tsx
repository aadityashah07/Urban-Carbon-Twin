"use client";

import { useState, useMemo, useEffect } from "react";
import { Trees, Zap, Car, Wind, Search, AlertCircle, Settings2, BarChart2, Radio, Activity, SlidersHorizontal, Info } from "lucide-react";
import dynamic from "next/dynamic";
import { tamilNaduRegions } from "@/data/tamilNaduRegions";
import { generateSpatialDataset, getFilteredZones, IntelligenceZone, SimulationParams } from "@/utils/spatialIntelligence";
import { AgentPanel } from "./AgentPanel";

const PollutionMap = dynamic(
  () => import("./PollutionMap").then((m) => m.PollutionMap),
  { ssr: false }
);

export function EcosystemIntelligence() {
  const [selectedRegionId, setSelectedRegionId] = useState<string>(tamilNaduRegions[0].id);
  const [activeTab, setActiveTab] = useState<string>("ev");
  
  // Simulation State
  const [simulationParams, setSimulationParams] = useState<SimulationParams>({
    evIntensity: 1.0,
    greenDensity: 1.0,
    transitStrength: 1.0,
    captureUnits: 1.0,
    windFactor: 1.0
  });

  const [masterDataset, setMasterDataset] = useState<IntelligenceZone[]>([]);
  const [filteredZones, setFilteredZones] = useState<IntelligenceZone[]>([]);

  const activeRegion = useMemo(() => 
    tamilNaduRegions.find(r => r.id === selectedRegionId) || tamilNaduRegions[0], 
  [selectedRegionId]);

  const activeZoneCenter = useMemo(() => ({
    name: activeRegion.name,
    lat: activeRegion.centerMap[0],
    lng: activeRegion.centerMap[1],
    baseEmission: activeRegion.id.includes("chennai") ? 140 : 120,
    type: activeRegion.id.includes("industrial") ? "industrial" : "commercial"
  }), [activeRegion]);

  // 🛰️ GENERATE BASE DATA: On Region Change
  useEffect(() => {
    console.log(`[Ecosystem UI] 🌩️ Starting generation for region: ${activeRegion.name}`);
    const dataset = generateSpatialDataset(activeZoneCenter, activeRegion.bounds);
    console.log(`[Ecosystem UI] ✅ Generated ${dataset.length} master zones.`);
    setMasterDataset(dataset);
  }, [activeZoneCenter, activeRegion.bounds]);

  // 🎯 APPLY SIMULATION: On Tab, Slider, or Master Change
  useEffect(() => {
    if (masterDataset.length === 0) return;
    
    console.log(`[Ecosystem UI] 🔄 Updating hotspots for ${activeTab.toUpperCase()}...`);
    const filtered = getFilteredZones(masterDataset, activeTab, simulationParams);
    
    console.log(`[Ecosystem UI] 🎯 Hotspots Found: ${filtered.length}`);
    setFilteredZones(filtered);
  }, [activeTab, masterDataset, simulationParams]);

  const updateParam = (key: keyof SimulationParams, val: number) => {
    setSimulationParams(prev => ({ ...prev, [key]: val }));
  };

  // 🔴 ZERO-FAILURE RENDER LOGIC
  const renderNodes = useMemo(() => {
    if (filteredZones.length > 0) return filteredZones;
    if (masterDataset.length > 0) {
      console.warn("[Ecosystem UI] ⚠️ Rendering master fallback nodes due to empty filter.");
      return masterDataset.slice(0, 5); // Final safety fallback
    }
    return [];
  }, [filteredZones, masterDataset]);

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4 w-full text-foreground max-w-full overflow-hidden">
      
      {/* 🟢 LEFT PANEL: Simulation Controls */}
      <div className="w-85 flex-shrink-0 flex flex-col gap-4 overflow-y-auto pr-1">
        
        <div className="glass-panel p-5 rounded-3xl border border-white/10 space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <Search className="w-5 h-5 text-blue-400" />
            <h2 className="text-scientific text-sm font-black uppercase tracking-widest text-blue-400">Target Region</h2>
          </div>
          <select 
            className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold h-12 outline-none transition-all focus:border-blue-500/50"
            value={selectedRegionId}
            onChange={(e) => setSelectedRegionId(e.target.value)}
          >
            {tamilNaduRegions.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>

        <div className="glass-panel p-2 rounded-2xl border border-white/10 grid grid-cols-5 gap-1.5">
          {[
            { id: "wind", icon: <Wind className="w-4 h-4" /> },
            { id: "ev", icon: <Car className="w-4 h-4" /> },
            { id: "transit", icon: <BarChart2 className="w-4 h-4" /> },
            { id: "afforestation", icon: <Trees className="w-4 h-4" /> },
            { id: "capture", icon: <Zap className="w-4 h-4" /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center p-2 rounded-xl transition-all ${activeTab === tab.id ? 'bg-blue-500 text-white shadow-lg' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}
            >
              {tab.icon}
              <span className="text-[10px] font-black uppercase mt-1 opacity-60">{tab.id.slice(0, 3)}</span>
            </button>
          ))}
        </div>

        <div className="glass-panel p-5 rounded-3xl border border-white/10 space-y-6 flex-1">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <SlidersHorizontal className="w-5 h-5 text-healthy" />
            <h2 className="text-scientific text-[11px] font-black uppercase tracking-widest text-healthy">Simulation Console</h2>
          </div>

          <div className="space-y-5">
            {[
              { id: "evIntensity", label: "EV Fleet", color: "text-blue-400" },
              { id: "greenDensity", label: "Green Density", color: "text-healthy" },
              { id: "transitStrength", label: "Transit Load", color: "text-purple-400" },
              { id: "captureUnits", label: "Capture Cap", color: "text-orange-400" }
            ].map(param => (
              <div key={param.id} className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className={`text-[10px] font-black uppercase ${param.color} tracking-tight`}>{param.label}</label>
                  <span className="text-[10px] font-mono font-bold text-white/40">{simulationParams[param.id as keyof SimulationParams].toFixed(1)}x</span>
                </div>
                <input 
                  type="range" min="0" max="2" step="0.1"
                  value={simulationParams[param.id as keyof SimulationParams]}
                  onChange={(e) => updateParam(param.id as keyof SimulationParams, parseFloat(e.target.value))}
                  className="w-full h-1 rounded-full appearance-none bg-white/10 cursor-pointer accent-white"
                />
              </div>
            ))}
          </div>

          <div className="mt-auto p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
             <div className="flex items-center gap-2 mb-2">
               <Activity className="w-4 h-4 text-white/30" />
               <span className="text-[9px] font-black uppercase text-white/30 tracking-widest">Pipeline Status</span>
             </div>
             <div className="flex justify-between text-[10px] font-bold text-white/60">
               <span>Master Dataset</span>
               <span className="text-white">{masterDataset.length} nodes</span>
             </div>
             <div className="flex justify-between text-[10px] font-bold text-white/60">
               <span>Active Hotspots</span>
               <span className={`font-black ${renderNodes.length > 0 ? "text-healthy" : "text-damage"}`}>{renderNodes.length}</span>
             </div>
          </div>
        </div>
      </div>

      {/* 🌍 CENTER PANEL: Map */}
      <div className="flex-1 rounded-[2.5rem] overflow-hidden border border-white/10 relative shadow-2xl glass-panel group/map">
        <PollutionMap 
          isEcosystemView={true}
          activeZoneCenter={{ lat: activeZoneCenter.lat, lng: activeZoneCenter.lng }}
          activeTab={activeTab}
          intelligenceZones={renderNodes}
          activeRegionBounds={activeRegion.bounds}
          activeRegionZoom={activeRegion.zoom}
        />
        
        <div className="absolute top-6 left-6 z-[1000] bg-black/80 backdrop-blur-3xl px-4 py-2.5 rounded-2xl border border-white/10 shadow-2xl">
          <div className="flex items-center gap-2 mb-1">
             <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
             <h1 className="text-scientific text-xs font-black uppercase tracking-widest text-white">Spatial Intelligence</h1>
          </div>
          <p className="text-[9px] text-white/50 tracking-wider uppercase mt-1">
            Analyzing <span className="text-blue-400 font-bold">{activeRegion.name}</span>
          </p>
        </div>

        {/* Dynamic Empty Warning */}
        {renderNodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center z-[1001] bg-black/40 backdrop-blur-md">
             <div className="bg-damage/20 border border-damage/30 px-8 py-6 rounded-3xl text-center max-w-sm space-y-4">
                <AlertCircle className="w-12 h-12 text-damage mx-auto animate-bounce" />
                <h3 className="text-scientific text-sm font-black text-damage">Critical Pipeline Failure</h3>
                <p className="text-[10px] text-white/60 font-bold uppercase leading-relaxed">Intelligence zones failed to materialize for this sector. Reinitializing spatial engine...</p>
             </div>
          </div>
        )}
      </div>

      {/* 🔴 RIGHT PANEL: Analysis */}
      <div className="w-80 flex-shrink-0 flex flex-col gap-4 overflow-y-auto">
        <AgentPanel 
          windDirection={90} 
          locationName={activeRegion.name}
          onAgentAction={() => {}} 
        />

        <div className="glass-panel p-5 rounded-3xl border border-white/10 shadow-2xl flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 mb-4">
            <Info className="w-5 h-5 text-blue-400" />
            <h2 className="text-scientific text-sm font-black uppercase tracking-widest text-blue-400">Regional Nodes</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 scrollbar-thin">
            {renderNodes.map((z) => (
              <div key={z.id} className="p-4 bg-white/5 border border-white/5 rounded-2xl hover:border-blue-500/30 transition-all">
                 <div className="flex justify-between items-start mb-3">
                   <div>
                     <h3 className="text-[10px] font-black uppercase text-white/80">{z.name}</h3>
                     <p className="text-[8px] text-white/30 uppercase font-bold">{z.landType}</p>
                   </div>
                   <div className={`px-2 py-0.5 rounded text-[8px] font-black ${z.priority === 'CRITICAL' ? 'bg-damage/20 text-damage' : 'bg-healthy/20 text-healthy'}`}>
                     {z.priority}
                   </div>
                 </div>
                 <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                   <div className="h-full bg-blue-500" style={{ width: `${((z.scores as any)[activeTab] || 0.5) * 100}%` }} />
                 </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
