"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSimulation } from "@/context/SimulationContext";
import {
  calculateAfforestation,
  calculateEvTransition,
  calculateTransitFlow,
  calculateDAC,
  AreaType
} from "@/utils/mitigationIntelligence";
import { treeSpecies } from "@/data/treeSpecies";
import { Leaf, Car, Navigation, Factory, AlertTriangle, CheckCircle2, Star } from "lucide-react";
import { MitigationGuide } from "./MitigationGuide";

function InsightCard({ score, recommendation, limitation, bestMatch }: { score: string, recommendation: string, limitation: string, bestMatch?: boolean }) {
  const getScoreColor = () => {
    if (score.includes("A")) return "text-healthy border-healthy";
    if (score.includes("B") || score.includes("C")) return "text-blue-400 border-blue-400";
    if (score.includes("D")) return "text-amber-500 border-amber-500";
    return "text-damage border-damage";
  };

  return (
    <div className="mt-3 bg-black/40 border border-white/5 rounded-xl p-4">
      <div className="flex gap-4">
        <div className={`flex shrink-0 items-center justify-center font-black text-2xl w-12 h-12 rounded-lg border-2 ${getScoreColor()}`}>
          {score}
        </div>
        <div className="space-y-2 flex-1">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-healthy mt-0.5 shrink-0" />
            <p className="text-[10px] uppercase font-bold text-foreground/80 leading-snug">{recommendation}</p>
          </div>
          {limitation && (
            <div className="flex items-start gap-2 pt-1 border-t border-white/10">
              <AlertTriangle className="w-3.5 h-3.5 text-damage mt-0.5 shrink-0" />
              <p className="text-[10px] uppercase font-bold text-damage/80 leading-snug">{limitation}</p>
            </div>
          )}
        </div>
      </div>
      {bestMatch && (
        <div className="mt-3 flex items-center gap-2 bg-healthy/10 border border-healthy/20 px-3 py-1.5 rounded-lg">
          <Star className="w-3 h-3 text-healthy fill-healthy" />
          <span className="text-[9px] font-black uppercase text-healthy tracking-widest">Scientific Best Match Awarded</span>
        </div>
      )}
    </div>
  );
}

function RegionBadge({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex-1 min-w-[120px] bg-white/5 border border-white/10 rounded-lg p-2">
      <p className="text-[8px] tracking-widest uppercase font-black text-foreground/40 mb-1">{label}</p>
      <p className="text-[10px] font-bold text-white uppercase">{value}</p>
    </div>
  );
}

function SelectDropdown({ label, value, options, onChange }: { label: string, value: string, options: string[], onChange: (v: any) => void }) {
  return (
    <div className="flex-1 min-w-[120px]">
      <label className="text-[8px] tracking-widest uppercase font-black text-foreground/40 mb-1 block">{label}</label>
      <select 
        value={value} 
        onChange={e => onChange(e.target.value)}
        className="w-full bg-white/5 border border-white/10 rounded-lg text-[10px] font-bold px-2 py-1.5 outline-none focus:border-healthy/50 text-healthy"
      >
        {options.map(o => <option key={o} value={o} className="bg-neutral-900 text-white">{o}</option>)}
      </select>
    </div>
  );
}

function Slider({ label, value, onChange, suffix }: { label: string; value: number; onChange: (val: number) => void; suffix?: string }) {
  return (
    <div className="space-y-2 w-full pt-1">
      <div className="flex items-center justify-between text-[11px] font-black text-foreground/40">
        <span className="text-scientific tracking-[0.2em]">{label}</span>
        <span className="font-mono text-foreground text-sm">{value.toFixed(0)}{suffix}</span>
      </div>
      <div className="relative group/slider">
        <input
          type="range"
          min={0}
          max={100}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-healthy relative z-10"
        />
        <div
          className="absolute top-0 left-0 h-1.5 rounded-full bg-healthy shadow-[0_0_12px_rgba(34,197,94,0.3)] pointer-events-none"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

export function IntelligentMitigationPanel() {
  const { 
    setTreesPlanted, setEvAdoption, setTrafficReduction, setCarbonCapture,
    selectedRegion 
  } = useSimulation();

  const [activeTab, setActiveTab] = useState(0);

  // States
  const [rawTrees, setRawTrees] = useState(55);
  const [areaType, setAreaType] = useState<AreaType>("urban");
  const [selectedTree, setSelectedTree] = useState("Neem");
  
  const [rawEv, setRawEv] = useState(40);
  const [rawTraffic, setRawTraffic] = useState(30);
  const [rawDac, setRawDac] = useState(20);

  // Filter available trees based on area type
  const availableTrees = treeSpecies.filter(s => s.suitableFor.includes(areaType)).map(s => s.name);
  const allTrees = treeSpecies.map(s => s.name);

  const afforestIntel = calculateAfforestation(rawTrees, selectedTree, areaType, selectedRegion.waterAvail);
  const evIntel = calculateEvTransition(rawEv, selectedRegion.chargingDensity, selectedRegion.gridCapacity);
  const transitIntel = calculateTransitFlow(rawTraffic, selectedRegion.congestionZone, selectedRegion.transitCoverage);
  const dacIntel = calculateDAC(rawDac, selectedRegion.dacBudget, selectedRegion.energySource);

  useEffect(() => { setTreesPlanted(afforestIntel.effectiveTrees); }, [afforestIntel.effectiveTrees]);
  useEffect(() => { setEvAdoption(evIntel.effectiveEv); }, [evIntel.effectiveEv]);
  useEffect(() => { setTrafficReduction(transitIntel.effectiveTraffic); }, [transitIntel.effectiveTraffic]);
  useEffect(() => { setCarbonCapture(dacIntel.effectiveCapture); }, [dacIntel.effectiveCapture]);

  const tabs = [
    { title: "Afforestation", icon: Leaf },
    { title: "Fleet EV", icon: Car },
    { title: "Transit AI", icon: Navigation },
    { title: "Capture", icon: Factory },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {tabs.map((t, i) => {
          const Icon = t.icon;
          const isActive = activeTab === i;
          return (
            <button
              key={t.title}
              onClick={() => setActiveTab(i)}
              className={`flex-1 flex flex-col items-center justify-center p-2 rounded-xl border transition-all ${
                isActive ? "bg-healthy/10 border-healthy/40 text-healthy" : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
              }`}
            >
              <Icon className="w-4 h-4 mb-1" />
              <span className="text-[9px] font-black uppercase tracking-wider">{t.title}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-black/20 rounded-2xl p-4 border border-white/5 min-h-[350px]">
        <AnimatePresence mode="wait">
          
          {activeTab === 0 && (
            <motion.div key="aff" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-4">
              <Slider label="Tree Deployment Volume" value={rawTrees} onChange={setRawTrees} suffix="k units" />
              
              <div className="flex flex-wrap gap-2">
                <SelectDropdown 
                  label="Area Classification" 
                  value={areaType} 
                  options={["urban", "coastal", "industrial", "rural", "dry", "wetland"]} 
                  onChange={setAreaType} 
                />
                <SelectDropdown 
                  label="Select Species" 
                  value={selectedTree} 
                  options={allTrees} 
                  onChange={setSelectedTree} 
                />
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10">
                <p className="text-[8px] font-black text-foreground/40 uppercase mb-2 tracking-widest text-center">AI Recommendation Engine</p>
                <div className="flex flex-wrap gap-2 justify-center">
                   {availableTrees.map(t => (
                     <div key={t} className={`px-2 py-1 rounded-md text-[8px] font-black uppercase border ${t === selectedTree ? 'bg-healthy/20 border-healthy text-healthy' : 'bg-white/5 border-white/10 text-white/40'}`}>
                       {t}
                     </div>
                   ))}
                </div>
              </div>

              <InsightCard {...afforestIntel} />
            </motion.div>
          )}

          {activeTab === 1 && (
            <motion.div key="ev" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-4">
               <Slider label="EV Transition Target" value={rawEv} onChange={setRawEv} suffix="%" />
               <div className="flex flex-wrap gap-2">
                 <RegionBadge label="Power Grid Matrix" value={selectedRegion.gridCapacity} />
               </div>
               <InsightCard {...evIntel} />
               <MitigationGuide moduleType="ev" value={rawEv} />
            </motion.div>
          )}

          {activeTab === 2 && (
            <motion.div key="transit" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-4">
               <Slider label="Traffic Optimization Matrix" value={rawTraffic} onChange={setRawTraffic} suffix="%" />
               <div className="flex flex-wrap gap-2">
                 <RegionBadge label="Public Transit Flow" value={selectedRegion.transitCoverage} />
               </div>
               <InsightCard {...transitIntel} />
               <MitigationGuide moduleType="transit" value={rawTraffic} />
            </motion.div>
          )}

          {activeTab === 3 && (
            <motion.div key="dac" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="space-y-4">
               <Slider label="Direct Air Capture Scale" value={rawDac} onChange={setRawDac} suffix="%" />
               <div className="flex flex-wrap gap-2">
                 <RegionBadge label="Power Source Core" value={selectedRegion.energySource} />
               </div>
               <InsightCard {...dacIntel} />
               <MitigationGuide moduleType="capture" value={rawDac} />
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
