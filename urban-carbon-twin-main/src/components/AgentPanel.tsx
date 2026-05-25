"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, Activity, AlertTriangle, ShieldCheck, Power, TerminalSquare } from "lucide-react";
import { evaluatePolicy, AgentOutput } from "@/agents/policyAgent";
import { useSensor } from "@/context/SensorContext";

interface AgentLog {
  timestamp: string;
  condition: string;
  actions: string[];
}

interface AgentPanelProps {
  windDirection?: number;
  locationName?: string;
  activeTab?: string;
  onAgentAction?: (output: AgentOutput) => void;
}

export function AgentPanel({ windDirection = 90, locationName = "Chennai Station", activeTab, onAgentAction }: AgentPanelProps) {
  const { liveData } = useSensor();
  const [autoMode, setAutoMode] = useState(false);
  const [agentOutput, setAgentOutput] = useState<AgentOutput | null>(null);
  const [logs, setLogs] = useState<AgentLog[]>([]);

  useEffect(() => {
    if (!autoMode) return;

    const interval = setInterval(() => {
      // Evaluate policy based on liveData
      const currentCo2 = liveData?.co2 ?? 0;
      const currentAqi = liveData?.aqi ?? 0;

      // Ensure we don't evaluate without actual data or NaN
      if (isNaN(currentCo2) || isNaN(currentAqi) || currentCo2 === 0) {
        return;
      }

      const result = evaluatePolicy({
        co2: currentCo2,
        aqi: currentAqi,
        windDirection,
        location: liveData?.location ?? locationName,
        activeTab
      });

      setAgentOutput(result);

      if (onAgentAction) {
        onAgentAction(result);
      }

      // Add to logs (keep last 5)
      const nowStr = new Date().toLocaleTimeString("en-IN", { hour12: false });
      setLogs((prev) => {
        const newLog = { timestamp: nowStr, condition: result.status, actions: result.actions };
        // avoid duplicate frequent logs if status is same? Let's just append
        const updated = [newLog, ...prev].slice(0, 5);
        return updated;
      });

    }, 5000);

    return () => clearInterval(interval);
  }, [autoMode, liveData, windDirection, locationName, onAgentAction]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CRITICAL": return "text-red-500 bg-red-500/10 border-red-500/30";
      case "WARNING": return "text-yellow-500 bg-yellow-500/10 border-yellow-500/30";
      case "NORMAL": return "text-green-500 bg-green-500/10 border-green-500/30";
      default: return "text-gray-500 bg-gray-500/10 border-gray-500/30";
    }
  };

  const statusObj = agentOutput?.status ? getStatusColor(agentOutput.status) : "text-gray-400 bg-gray-500/5 border-gray-500/10";

  return (
    <div className="glass-panel rounded-3xl p-5 border border-white/10 shadow-2xl space-y-5 flex flex-col h-full bg-[#0d0d0d]">
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl relative scale-110">
            {autoMode && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
            )}
            <BrainCircuit className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-scientific text-sm font-black uppercase tracking-widest text-[#e0e0e0]">Policy AI Core</h2>
            <p className="text-[9px] text-white/40 uppercase tracking-widest font-black">Autonomous Decision Engine</p>
          </div>
        </div>

        <button
          onClick={() => setAutoMode(!autoMode)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wide transition-all ${
            autoMode 
              ? "bg-[#22c55e]/10 border-[#22c55e]/30 text-[#22c55e] shadow-[0_0_15px_rgba(34,197,94,0.2)]" 
              : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          {autoMode ? "Auto: ON" : "Auto: OFF"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-black/40 border border-white/5 rounded-2xl p-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-widest flex items-center gap-1.5 mb-2">
            <Activity className="w-3.5 h-3.5 text-white/40" /> CO₂ Level
          </span>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={liveData?.co2 ?? "none"}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-2xl font-black text-white flex items-baseline gap-1"
            >
              {liveData?.co2 ? liveData.co2.toFixed(1) : "---"}
              <span className="text-[10px] text-white/30">PPM</span>
            </motion.div>
          </AnimatePresence>
        </div>
        
        <div className="bg-black/40 border border-white/5 rounded-2xl p-4 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-widest mb-2 block">AQI Level</span>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={liveData?.aqi ?? "none"}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-2xl font-black text-white flex items-baseline gap-1"
            >
              {liveData?.aqi ? liveData.aqi.toFixed(0) : "---"}
              <span className="text-[10px] text-white/30">IDX</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {!liveData && (
        <div className="text-center py-2 border border-dashed border-white/10 rounded-xl bg-white/5">
          <p className="text-[10px] font-bold text-white/40 uppercase animate-pulse tracking-widest">No live data</p>
        </div>
      )}

      {agentOutput && (
        <AnimatePresence mode="wait">
          <motion.div
            key={agentOutput.status}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={`p-4 rounded-2xl border ${statusObj} shadow-lg`}
          >
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-2">
                {agentOutput.status === "CRITICAL" ? (
                  <AlertTriangle className="w-4 h-4 animate-pulse" />
                ) : agentOutput.status === "WARNING" ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <h3 className="text-xs font-black uppercase tracking-widest">{agentOutput.status}</h3>
              </div>
              {agentOutput.status === "CRITICAL" && (
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                </span>
              )}
            </div>
            
            <p className="text-[10px] font-bold leading-relaxed opacity-90 mb-4">{agentOutput.message}</p>
            
            <div className="space-y-2">
              <span className="text-[8px] font-black uppercase opacity-50 tracking-widest block mb-1">Triggered Actions</span>
              {agentOutput.actions.map((act, i) => (
                <div key={i} className="bg-black/20 px-3 py-2 rounded-xl text-[9px] font-black uppercase leading-tight relative overflow-hidden group">
                  <div className="absolute inset-0 bg-white/5 w-0 group-hover:w-full transition-all duration-500 ease-out" />
                  <span className="relative">{act}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      )}

      <div className="flex-1 mt-2 min-h-[120px] max-h-[220px] overflow-hidden flex flex-col pt-4 border-t border-white/5">
        <div className="flex items-center gap-2 mb-3 px-1 text-white/40">
          <TerminalSquare className="w-4 h-4" />
          <span className="text-[9px] font-black uppercase tracking-widest">Agent Log</span>
        </div>
        
        <div className="flex-1 overflow-y-auto pr-1 space-y-2">
          {logs.length === 0 && (
            <p className="text-[9px] text-white/30 italic text-center py-4 font-bold">Awaiting auto execution...</p>
          )}
          {logs.map((log, idx) => (
            <motion.div 
              key={idx + log.timestamp} 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-black/30 border border-white/5 p-3 rounded-xl"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-[8px] font-mono text-white/40">{log.timestamp}</span>
                <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border uppercase ${
                  log.condition === "CRITICAL" ? "text-red-400 border-red-400/30 bg-red-400/10" :
                  log.condition === "WARNING" ? "text-yellow-400 border-yellow-400/30 bg-yellow-400/10" :
                  "text-green-400 border-green-400/30 bg-green-400/10"
                }`}>
                  {log.condition}
                </span>
              </div>
              <p className="text-[9px] font-bold text-white/60 truncate" title={log.actions.join(', ')}>
                {log.actions.length} action(s) triggered
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
