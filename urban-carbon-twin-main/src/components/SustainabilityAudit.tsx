"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BrainCircuit, 
  Leaf, 
  Car, 
  Route, 
  Factory, 
  ChevronRight, 
  AlertTriangle, 
  ShieldCheck, 
  ArrowUpRight, 
  TrendingDown,
  Info,
  Focus,
  Activity,
  Zap
} from "lucide-react";
import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  Tooltip as RechartsTooltip,
} from "recharts";
import { useSimulation } from "@/context/SimulationContext";
import { urbanCarbonDatasets } from "@/data/urbanCarbonDatasets";
import { runSustainabilityAudit, SectorScore } from "@/utils/sustainabilityScoringEngine";

interface MetricCardProps {
  title: string;
  icon: React.ReactNode;
  data: SectorScore;
  color: string;
  isExpanded: boolean;
  onToggle: () => void;
}

function MetricCard({ 
  title, icon, data, color, isExpanded, onToggle 
}: MetricCardProps) {
  return (
    <motion.div 
      layout
      className={`glass-panel overflow-hidden rounded-[2rem] border border-white/10 transition-all ${isExpanded ? 'ring-2 ring-white/20' : ''}`}
    >
      <div 
        className="p-6 cursor-pointer flex items-center justify-between" 
        onClick={onToggle}
      >
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-2xl bg-${color}/10 border border-${color}/20`}>
            {React.isValidElement(icon) ? React.cloneElement(icon as React.ReactElement<any>, { className: `w-5 h-5 text-${color}` }) : icon}
          </div>
          <div>
            <h4 className="text-[10px] font-black uppercase tracking-widest text-white/40">{title}</h4>
            <div className="flex items-baseline gap-2">
              <motion.span 
                key={data.score}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xl font-black"
              >
                {data.score.toFixed(0)}%
              </motion.span>
              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded bg-${color}/20 text-${color} border border-${color}/30 uppercase`}>Score {data.label}</span>
            </div>
          </div>
        </div>
        <motion.div animate={{ rotate: isExpanded ? 90 : 0 }}>
          <ChevronRight className="w-4 h-4 text-white/20" />
        </motion.div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-6 pb-6 space-y-4"
          >
            <div className={`p-4 rounded-2xl bg-${color}/5 border border-${color}/10 space-y-2`}>
              <div className="flex items-start gap-2">
                <Info className={`w-3.5 h-3.5 text-${color} shrink-0 mt-0.5`} />
                <p className="text-[10px] font-bold text-white/70 leading-relaxed uppercase">{data.insight}</p>
              </div>
              {data.riskDetected && (
                <div className="flex items-start gap-2 pt-2 border-t border-white/5">
                  <AlertTriangle className="w-3.5 h-3.5 text-damage shrink-0 mt-0.5" />
                  <p className="text-[10px] font-bold text-damage/70 leading-relaxed uppercase">{data.riskDetected}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function SustainabilityAudit() {
  const { 
    selectedRegionId,
    selectedRegion,
    setActiveView,
    setMapFocusPoint
  } = useSimulation();

  const [expandedCard, setExpandedCard] = useState<string | null>("ev");

  // Get dynamic data for the selected region
  const urbanData = useMemo(() => {
    return urbanCarbonDatasets[selectedRegionId] || urbanCarbonDatasets["chennai_coastal"];
  }, [selectedRegionId]);

  // Run the Sustainability Scoring Engine
  const auditResults = useMemo(() => {
    return runSustainabilityAudit(urbanData);
  }, [urbanData]);

  const impactData = [
    { name: "EV Transition", value: auditResults.evTransition.score, fullMark: 100, color: "#22d3ee" },
    { name: "Afforestation", value: auditResults.urbanReforestation.score, fullMark: 100, color: "#22c55e" },
    { name: "Transit AI", value: auditResults.transitIntelligence.score, fullMark: 100, color: "#fb923c" },
    { name: "Direct Capture", value: auditResults.pointSourceCapture.score, fullMark: 100, color: "#a855f7" },
  ];

  const handleActionClick = (index: number) => {
    const zone = selectedRegion.zones[index % selectedRegion.zones.length];
    if (zone) {
      setMapFocusPoint({ lat: zone.lat, lng: zone.lng });
      setActiveView("map");
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* 🚀 TOP ROW: HEADER & GLOBAL SUMMARY */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 glass-panel p-10 rounded-[2.5rem] border border-white/10 relative overflow-hidden flex flex-col justify-center">
            <div className="absolute top-0 right-0 -m-8 h-64 w-64 rounded-full bg-healthy/5 blur-[80px]" />
            <div className="relative">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-healthy/10 rounded-2xl border border-healthy/20">
                        <ShieldCheck className="w-6 h-6 text-healthy" />
                    </div>
                    <div>
                        <h2 className="text-scientific text-[12px] font-black text-foreground uppercase tracking-[0.3em]">Planetary Health Audit</h2>
                        <div className="flex items-center gap-2">
                            <motion.span 
                                key={auditResults.riskProfile}
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className={`text-3xl font-black ${auditResults.riskProfile === 'LOW' ? 'text-healthy' : auditResults.riskProfile === 'MEDIUM' ? 'text-amber-500' : 'text-damage'}`}
                            >
                                {auditResults.riskProfile} RISK PROFILE
                            </motion.span>
                        </div>
                    </div>
                </div>
                <p className="text-lg font-black leading-tight text-foreground/90 uppercase mb-8 max-w-xl">
                    "{auditResults.riskProfile === 'HIGH' ? 'Critical systemic overlaps detected. Sectoral inefficiencies are compounding climate risks.' : 'System stability is maintaining planetary boundaries through optimized sector synchronization.'}"
                </p>
                <div className="flex gap-4">
                    <div className="px-5 py-3 bg-white/5 border border-white/10 rounded-2xl">
                        <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">System Efficiency</p>
                        <motion.p className="text-xl font-black text-white">
                          {auditResults.systemEfficiency.toFixed(1)}%
                        </motion.p>
                    </div>
                    <div className="px-5 py-3 bg-white/5 border border-white/10 rounded-2xl">
                        <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">Co₂ Offset Efficacy</p>
                        <motion.p className="text-xl font-black text-healthy">
                          {auditResults.co2OffsetEfficacy.toFixed(1)}x
                        </motion.p>
                    </div>
                </div>
            </div>
        </div>

        <div className="glass-panel p-8 rounded-[2.5rem] border border-white/10 flex flex-col gap-6">
            <div className="flex items-center gap-2 mb-2">
                <BrainCircuit className="w-5 h-5 text-blue-400" />
                <h3 className="text-[11px] font-black uppercase tracking-widest text-foreground">Priority Actions</h3>
            </div>
            <div className="space-y-4 flex-1">
                {auditResults.priorityActions.map((action, i) => (
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                        key={i} 
                        onClick={() => handleActionClick(i)}
                        className="group p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all cursor-pointer relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Focus className="w-3 h-3 text-blue-400" />
                        </div>
                        <p className="text-[10px] font-black text-white leading-relaxed uppercase pr-4">
                            {action}
                        </p>
                    </motion.div>
                ))}
            </div>
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-500/10 border border-blue-500/20 rounded-xl">
              <Activity className="w-3 h-3 text-blue-400 animate-pulse" />
              <span className="text-[9px] font-black text-blue-400 uppercase">AI-Powered Optimization Active</span>
            </div>
        </div>
      </div>

      {/* 📊 MIDDLE ROW: CORE METRIC CARDS */}
      <div className="grid gap-6 md:grid-cols-4">
        <MetricCard 
          title="EV Fleet Transition" 
          icon={<Car />} 
          data={auditResults.evTransition} 
          color="cyan-400" 
          isExpanded={expandedCard === "ev"}
          onToggle={() => setExpandedCard(expandedCard === "ev" ? null : "ev")}
        />
        <MetricCard 
          title="Urban Reforestation" 
          icon={<Leaf />} 
          data={auditResults.urbanReforestation} 
          color="healthy" 
          isExpanded={expandedCard === "trees"}
          onToggle={() => setExpandedCard(expandedCard === "trees" ? null : "trees")}
        />
        <MetricCard 
          title="Transit Intelligence" 
          icon={<Route />} 
          data={auditResults.transitIntelligence} 
          color="orange-400" 
          isExpanded={expandedCard === "transit"}
          onToggle={() => setExpandedCard(expandedCard === "transit" ? null : "transit")}
        />
        <MetricCard 
          title="Point Source Capture" 
          icon={<Factory />} 
          data={auditResults.pointSourceCapture} 
          color="purple-500" 
          isExpanded={expandedCard === "dac"}
          onToggle={() => setExpandedCard(expandedCard === "dac" ? null : "dac")}
        />
      </div>

      {/* 📈 BOTTOM ROW: BREAKDOWN & PREDICTION */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel p-10 rounded-[2.5rem] border border-white/10">
            <h3 className="text-scientific text-[11px] font-black uppercase tracking-[0.3em] mb-8">Data-Driven Efficacy Matrix</h3>
            <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={impactData}>
                        <PolarGrid stroke="#ffffff10" />
                        <PolarAngleAxis dataKey="name" tick={{ fill: '#ffffff60', fontSize: 10, fontWeight: 800 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                        <Radar
                            name="Sector Efficacy"
                            dataKey="value"
                            stroke="#22c55e"
                            fill="#22c55e"
                            fillOpacity={0.3}
                        />
                        <RechartsTooltip 
                            contentStyle={{ backgroundColor: "#0a0a0a", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px" }}
                        />
                    </RadarChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full">
                    <Zap className="w-3 h-3 text-cyan-400" />
                    <span className="text-[9px] font-black uppercase text-white/40">Grid: {urbanData.gridCarbonIntensity}g/kWh</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full">
                    <Activity className="w-3 h-3 text-orange-400" />
                    <span className="text-[9px] font-black uppercase text-white/40">Congestion: {urbanData.trafficCongestionIndex}%</span>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full">
                    <Leaf className="w-3 h-3 text-healthy" />
                    <span className="text-[9px] font-black uppercase text-white/40">Green Cover: {urbanData.greenCoverPercentage}%</span>
                </div>
            </div>
        </div>

        <div className="glass-panel p-10 rounded-[2.5rem] border border-white/10 relative overflow-hidden flex flex-col">
            <div className="absolute top-0 right-0 p-6">
                <TrendingDown className="w-10 h-10 text-white/5" />
            </div>
            <h3 className="text-scientific text-[11px] font-black uppercase tracking-[0.3em] mb-8">Urban Impact Simulation</h3>
            
            <div className="flex-1 flex flex-col justify-center">
                <div className="space-y-8">
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="text-[10px] font-black text-white/30 uppercase tracking-widest block mb-2">Base Emissions</span>
                            <span className="text-5xl font-black text-white">{(urbanData.industrialEmissionLevel / 100).toFixed(1)} <span className="text-xl text-white/40">Mt</span></span>
                        </div>
                        <div className="text-right">
                            <span className="text-[10px] font-black text-white/30 uppercase tracking-widest block mb-2">Audit Accuracy</span>
                            <div className="flex items-center gap-2 text-healthy justify-end">
                                <ShieldCheck className="w-5 h-5" />
                                <span className="text-3xl font-black">98.4%</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${auditResults.systemEfficiency}%` }}
                            className="h-full bg-gradient-to-r from-blue-500 to-healthy shadow-[0_0_20px_rgba(34,197,94,0.4)]"
                        />
                    </div>

                    <div className="p-6 bg-blue-500/5 border border-blue-500/10 rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-500/20 rounded-xl">
                                <BrainCircuit className="w-5 h-5 text-blue-400" />
                            </div>
                            <div>
                                <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Digital Twin Projection</span>
                                <p className="text-xs font-bold text-white/70 uppercase">Data-driven mitigation paths synchronized</p>
                            </div>
                        </div>
                        <ArrowUpRight className="w-6 h-6 text-white/20" />
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
