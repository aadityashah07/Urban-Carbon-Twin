"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { LatLng, TreeZone } from "./PollutionMap";

const PollutionMap = dynamic(() => import("./PollutionMap").then(mod => mod.PollutionMap), { 
  ssr: false,
  loading: () => <div className="flex-1 bg-neutral-900 animate-pulse rounded-3xl" />
});
import { Wind, TreePine, MapPin, Activity, ShieldCheck, AlertTriangle } from "lucide-react";
import { 
  WindVector, 
  Coordinate, 
  PlumePoint, 
  calculatePollutionPlume, 
  suggestSensorPlacements, 
  SensorRecommendation 
} from "@/utils/windPropagationLogic";
import { TransitLeftControl, TransitRightInsight } from "./TransitAIPanel";
import { EVLeftControl, EVRightInsight } from "./EVIntelligencePanel";
import { CaptureLeftControl, CaptureRightInsight } from "./CaptureIntelligencePanel";
import { detectCongestionHotspots, CongestionHotspot } from "@/utils/transitLogic";
import { AgentPanel } from "./AgentPanel";
import { useSensor } from "@/context/SensorContext";
import { useSimulation } from "@/context/SimulationContext";
import { tamilNaduRegions, TamilNaduRegion } from "@/data/tamilNaduRegions";
import { generateHotspots } from "@/utils/hotspotEngine";

// Tab Types
type EcoTab = "wind" | "afforestation" | "ev" | "transit" | "capture";

const SOIL_MAPPING: Record<string, string> = {
  Coastal: "Sandy Soil",
  Urban: "Mixed Industrial Soil",
  Rural: "Loamy Soil",
  industrial: "Compact Clay Soil",
  commercial: "Paved Substrate",
  residential: "Rich Loam Soil"
};

const TREE_SPECIES = ["Neem", "Banyan", "Ficus", "Teak", "Mango"];

export function EcosystemIntelligenceTab() {
  const { selectedRegion, selectedRegionId, setSelectedRegionId } = useSimulation();
  
  // Tabs State
  const [activeTab, setActiveTab] = useState<EcoTab>("wind");
  const [transitOptimization, setTransitOptimization] = useState(50);

  // Toggles State
  const [showWind, setShowWind] = useState(true);
  const [showPollution, setShowPollution] = useState(true);
  const [showSensors, setShowSensors] = useState(true);
  const [showTreeZones, setShowTreeZones] = useState(true);
  const [showCaptureUnits, setShowCaptureUnits] = useState(true);

  // Derived Map Data
  // We use the first industrial zone as a source for wind/plume logic if available
  const primaryIndustrialZone = selectedRegion.zones.find(z => z.type === "industrial") || selectedRegion.zones[0];
  
  const currentWind: WindVector = { 
    speed: 5.2, 
    direction: selectedRegion.name.toLowerCase().includes("coastal") ? 90 : 270 
  };
  
  // Calculate Pollution Plume (source at primary zone)
  const sourcePoint: Coordinate = { lat: primaryIndustrialZone.lat, lng: primaryIndustrialZone.lng };
  const plumes = useMemo(() => {
    return calculatePollutionPlume(sourcePoint, primaryIndustrialZone.baseEmission, currentWind);
  }, [sourcePoint.lat, sourcePoint.lng, primaryIndustrialZone.baseEmission, currentWind.speed, currentWind.direction]);

  // Convert Plumes to Paths for the map
  const pollutionPaths = useMemo(() => {
    if (plumes.length === 0) return [];
    const path: LatLng[] = [sourcePoint, ...plumes.map(p => ({ lat: p.lat, lng: p.lng }))];
    return [path];
  }, [plumes, sourcePoint]);

  // Calculate Sensor Placements
  const sensorRecommendations = useMemo(() => {
    return suggestSensorPlacements([sourcePoint], currentWind);
  }, [sourcePoint, currentWind]);

  const sensorPlacements = sensorRecommendations.map(r => ({ lat: r.lat, lng: r.lng }));

  // Derived Tree Zones (Afforestation context)
  const { treesPlanted } = useSimulation();
  const treeZones: TreeZone[] = useMemo(() => {
    return [{
      center: { lat: primaryIndustrialZone.lat + 0.015, lng: primaryIndustrialZone.lng + 0.015 },
      radiusKm: Math.min(treesPlanted * 0.05, 5),
      area: primaryIndustrialZone.name,
      soil: SOIL_MAPPING[primaryIndustrialZone.type] || "Rich Soil",
      treeSpecies: "Neem (Native)"
    }];
  }, [primaryIndustrialZone, treesPlanted]);

  // Calculate Transit Hotspots when TransiTab is active (for local panel insight)
  const congestionHotspots = useMemo(() => {
    if (activeTab !== "transit") return [];
    return detectCongestionHotspots(selectedRegion.zones, transitOptimization);
  }, [activeTab, selectedRegion.zones, transitOptimization]);

  // Generate Universal Hotspots using the new engine
  const { treesPlanted: globalTreesPlanted, captureUnitDensity, capturePowerMode } = useSimulation();
  
  const hotspotsData = useMemo(() => {
    return generateHotspots(activeTab, selectedRegionId, selectedRegion, {
      treesPlanted: globalTreesPlanted,
      evAdoption: 50, // Using map EV adoption state
      trafficReduction: transitOptimization,
      captureUnitDensity: captureUnitDensity,
    });
  }, [activeTab, selectedRegionId, selectedRegion, globalTreesPlanted, transitOptimization, captureUnitDensity]);

  const projectedCo2Impact = ((globalTreesPlanted * 100) * 22) / 1000; // Scaling density percentage to mock tree count

  const tabs = [
    { id: "wind", label: "🌪️ Wind Intelligence" },
    { id: "afforestation", label: "🌱 Afforestation Intelligence" },
    { id: "ev", label: "🚗 EV Intelligence" },
    { id: "transit", label: "🚦 Transit AI Intelligence" },
    { id: "capture", label: "🌫️ Capture Intelligence" }
  ];

  // Logic to clear/reset visuals on tab switch
  useEffect(() => {
    // Explicitly resetting toggles to focused mode for new tab
    if (activeTab === "wind") {
      setShowWind(true);
      setShowPollution(true);
      setShowSensors(true);
    } else {
      // For other tabs, the map refactor handles strict exclusion
    }
  }, [activeTab]);

  return (
    <div className="flex flex-col w-full h-[calc(100vh-12rem)] gap-4">
      {/* TOP TAB NAVIGATOR */}
      <div className="flex gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as EcoTab)}
            className={`px-4 py-2 font-black uppercase text-[10px] tracking-widest rounded-xl transition-all border ${
              activeTab === tab.id 
                ? "bg-white text-black border-transparent shadow-[0_0_15px_rgba(255,255,255,0.4)]" 
                : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex w-full flex-1 gap-6 min-h-0">
      
      {/* LEFT PANEL: CONTROLS */}
      <div className="w-80 shrink-0 glass-panel rounded-3xl p-6 flex flex-col gap-6 overflow-y-auto border border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-healthy" />
            <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Ecosystem Controls</h3>
          </div>
          
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Target Region</label>
              <select 
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none"
                value={selectedRegionId}
                onChange={e => setSelectedRegionId(e.target.value)}
              >
                {tamilNaduRegions.map(reg => <option key={reg.id} value={reg.id} className="bg-neutral-900">{reg.name}</option>)}
              </select>
            </div>

            {activeTab === "afforestation" && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Detected Soil Type</label>
                  <div className="w-full bg-black/40 border border-white/5 rounded-xl px-3 py-2 text-xs font-bold text-white/50">
                    {selectedRegion.soilType}
                  </div>
                </div>

                <div className="space-y-2 pt-4 border-t border-white/5">
                  <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Species Selection</label>
                  <div className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none">
                    Native Species (Auto-Optimized)
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Plantation Scale</label>
                    <span className="text-xs font-black text-healthy">{treesPlanted}% Density</span>
                  </div>
                  <div className="relative pt-1">
                    <div className="overflow-hidden h-1.5 text-xs flex rounded bg-white/10">
                      <div style={{ width: `${treesPlanted}%` }} className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-healthy"></div>
                    </div>
                  </div>
                  <p className="text-[9px] text-white/40 italic">Syncing with Unified Mitigation Simulator</p>
                </div>
              </>
            )}

            {activeTab === "transit" && (
              <div className="pt-4 border-t border-white/5">
                <TransitLeftControl optimizationLevel={transitOptimization} setOptimizationLevel={setTransitOptimization} />
              </div>
            )}

            {activeTab === "ev" && (
              <div className="pt-4 border-t border-white/5">
                <EVLeftControl />
              </div>
            )}

            {activeTab === "capture" && (
              <div className="pt-4 border-t border-white/5">
                <CaptureLeftControl />
              </div>
            )}
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-white/5">
          <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider mb-3 block">Visibility Layers</label>
          <div className="space-y-2">
            {[
              ...(activeTab === "wind" ? [
                { label: "Wind Dynamics", state: showWind, setter: setShowWind },
                { label: "Pollution Plumes", state: showPollution, setter: setShowPollution },
                { label: "Sensor Array", state: showSensors, setter: setShowSensors }
              ] : []),
              ...(activeTab === "afforestation" ? [
                { label: "Afforestation Buffer", state: showTreeZones, setter: setShowTreeZones }
              ] : []),
              ...(activeTab === "capture" ? [
                { label: "Capture Array", state: showCaptureUnits, setter: setShowCaptureUnits }
              ] : []),
              ...(activeTab === "transit" ? [
                { label: "Congestion Heatmap", state: true, setter: () => {} }
              ] : []),
              ...(activeTab === "ev" ? [
                { label: "EV Recommended Zones", state: true, setter: () => {} }
              ] : [])
            ].map(toggle => (
              <label key={toggle.label} className="flex flex-row items-center justify-between cursor-pointer group">
                <span className="text-[11px] font-bold text-white/70 uppercase tracking-tight group-hover:text-white transition-colors">{toggle.label}</span>
                <div className={`w-8 h-4 rounded-full transition-colors relative ${toggle.state ? 'bg-healthy' : 'bg-white/10'}`}>
                  <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${toggle.state ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
                <input type="checkbox" className="hidden" checked={toggle.state} onChange={() => toggle.setter(!toggle.state)} />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* CENTER: MAP */}
      <div className="flex-1 glass-panel rounded-3xl overflow-hidden border border-white/10 flex flex-col relative">
        <PollutionMap 
          isEcosystemView={true}
          showWind={showWind}
          showPollutionPaths={showPollution}
          showSensorMarkers={showSensors}
          showTreeZones={showTreeZones}
          pollutionPaths={pollutionPaths}
          sensorPlacements={sensorPlacements}
          treeZones={treeZones}
          activeTab={activeTab}
          activeZoneCenter={{ lat: primaryIndustrialZone.lat, lng: primaryIndustrialZone.lng }}
          hotspots={hotspotsData}
          activeRegionBounds={selectedRegion.bounds}
        />
        <div className="absolute top-4 left-4 z-[1000] bg-black/60 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10">
          <h2 className="text-xs font-black uppercase tracking-widest text-white">Ecosystem Twin Engine</h2>
        </div>
      </div>

      {/* RIGHT PANEL: AI INSIGHTS */}
      <div className="w-80 shrink-0 glass-panel rounded-3xl p-6 flex flex-col gap-6 overflow-y-auto border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
          <Activity size={100} />
        </div>

        {activeTab === "wind" && (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Wind className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Atmospheric Insight</h3>
            </div>
            
            <div className="space-y-4">
              {sensorRecommendations.map((rec) => (
                <div key={rec.id} className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black uppercase text-blue-400">Sensor Recommendation</span>
                    <span className="text-[9px] font-black px-1.5 py-0.5 bg-blue-500/20 rounded text-blue-300 border border-blue-500/30">
                      {rec.confidence}% Match
                    </span>
                  </div>
                  <p className="text-[10px] text-white/70 font-bold leading-relaxed">{rec.reason}</p>
                </div>
              ))}

              <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex gap-3">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <div>
                  <span className="text-[10px] font-black uppercase text-red-400 block mb-1">Drift Alert</span>
                  <p className="text-[10px] text-white/70 font-bold leading-relaxed">
                    Pollution plume tracing shows intersection with residential zones downwind. Immediate mitigation required.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "afforestation" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <TreePine className="w-4 h-4 text-healthy" />
              <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Afforestation Impact</h3>
            </div>
            
            <div className="bg-healthy/10 border border-healthy/20 p-4 rounded-2xl flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2 border-b border-healthy/20">
                <span className="text-[10px] font-black uppercase text-healthy">Projected Capture</span>
                <span className="text-sm font-black text-white">{projectedCo2Impact.toFixed(1)} <span className="text-[10px] text-white/50">Tons/Yr</span></span>
              </div>
              
              <div>
                <span className="text-[10px] font-black uppercase text-healthy block mb-1">Ecological Fit</span>
                <p className="text-[10px] text-white/70 font-bold leading-relaxed">
                  High suitability for {selectedRegion.soilType}, offering excellent root retention and particulate filtering properties.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "transit" && (
          <TransitRightInsight selectedRegion={selectedRegion} optimizationLevel={transitOptimization} hotspots={congestionHotspots} />
        )}

        {activeTab === "ev" && (
          <EVRightInsight selectedRegion={selectedRegion} onEVUpdate={() => {}} />
        )}

        {activeTab === "capture" && (
          <CaptureRightInsight selectedRegion={selectedRegion} onCaptureUpdate={() => {}} />
        )}
        
        {/* Focused Agent Intelligence Mode */}
        <div className="pt-6 border-t border-white/10">
          <AgentPanel 
            activeTab={activeTab} 
            locationName={selectedRegion.name}
            windDirection={currentWind.direction}
          />
        </div>
        
        <div className="mt-auto bg-white/5 border border-white/10 p-4 rounded-2xl mt-6 flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 text-foreground/40" />
          <p className="text-[9px] text-foreground/40 font-black uppercase tracking-widest">
            AI validation complete. Mitigation strategy matches planetary boundaries.
          </p>
        </div>
      </div>
    </div>
  </div>
  );
}
