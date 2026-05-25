"use client";

import { motion } from "framer-motion";
import { Car, Navigation, Factory, AlertTriangle, Sparkles, TrendingUp, MapPin, MousePointer2 } from "lucide-react";

interface MitigationGuideProps {
  moduleType: "ev" | "transit" | "capture";
  value: number;
}

export function MitigationGuide({ moduleType, value }: MitigationGuideProps) {
  const getContent = () => {
    switch (moduleType) {
      case "ev":
        return {
          icon: Car,
          title: "Fleet EV Guide",
          color: value > 70 ? "text-healthy" : value > 30 ? "text-blue-400" : "text-amber-500",
          what: "Reduces emissions by replacing fuel vehicles with electric vehicles.",
          where: ["Urban cities (Chennai, Coimbatore)", "High traffic zones", "Public transport systems"],
          how: ["Increase EV % when traffic pollution is high", "Ensure charging infrastructure is available", "Combine with Transit AI for better results"],
          visual: {
            low: "Low traffic → Low impact ⚠️",
            high: "High traffic → High impact ✅"
          },
          insight: value > 70 
            ? "Strong emission reduction achieved through high EV adoption." 
            : "Increase EV adoption in dense urban areas to reduce transport emissions effectively."
        };
      case "transit":
        return {
          icon: Navigation,
          title: "Transit AI Guide",
          color: value > 60 ? "text-healthy" : value > 30 ? "text-purple-400" : "text-amber-500",
          what: "Optimizes traffic flow using AI to reduce congestion and fuel usage.",
          where: ["Congested roads", "Commercial zones", "Signal-heavy intersections"],
          how: ["Increase when traffic congestion is high", "Works best in urban areas", "Improves efficiency of existing transport"],
          visual: {
            low: "Smooth traffic → Low need ⚠️",
            high: "Heavy congestion → High impact ✅"
          },
          insight: value > 60 
            ? "Traffic flow optimized significantly via AI orchestration." 
            : "Apply Transit AI in congestion zones to reduce idle emissions and improve flow."
        };
      case "capture":
        return {
          icon: Factory,
          title: "Capture Guide",
          color: value > 50 ? "text-healthy" : value > 20 ? "text-cyan-400" : "text-damage",
          what: "Removes CO₂ directly from the atmosphere using air capture technology.",
          where: ["Industrial zones", "High CO₂ areas", "Locations where other methods are ineffective"],
          how: ["Use only when CO₂ is CRITICAL", "Use as a last-resort solution", "Ensure renewable energy is used"],
          visual: {
            low: "Low CO₂ → Not needed ⚠️",
            high: "Critical CO₂ → Essential ✅"
          },
          insight: value > 50 
            ? "Immediate large-scale CO₂ removal in progress." 
            : "Deploy air capture only in extreme pollution zones for immediate CO₂ reduction."
        };
    }
  };

  const content = getContent();
  const Icon = content.icon;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-6 border border-white/10 rounded-2xl overflow-hidden bg-black/40 backdrop-blur-md"
    >
      <div className="p-4 border-b border-white/5 bg-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${content.color}`} />
          <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80">{content.title}</h3>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
          <Sparkles className="w-3 h-3 text-healthy" />
          <span className="text-[8px] font-black uppercase text-healthy">Smart Intel</span>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Section: What & Where */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
               <MousePointer2 className="w-3 h-3 text-white/40" />
               <span className="text-[8px] font-black uppercase text-white/40 tracking-widest">What it does</span>
            </div>
            <p className="text-[10px] font-bold text-white/70 leading-relaxed uppercase">{content.what}</p>
          </div>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
               <MapPin className="w-3 h-3 text-white/40" />
               <span className="text-[8px] font-black uppercase text-white/40 tracking-widest">Where to use</span>
            </div>
            <ul className="space-y-1">
              {content.where.map((item, i) => (
                <li key={i} className="text-[9px] font-bold text-white/50 uppercase">• {item}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Section: How to use */}
        <div className="space-y-2 pt-4 border-t border-white/5">
          <div className="flex items-center gap-2">
             <TrendingUp className="w-3 h-3 text-white/40" />
             <span className="text-[8px] font-black uppercase text-white/40 tracking-widest">How to use</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {content.how.map((item, i) => (
               <div key={i} className="flex items-center gap-3 bg-white/5 p-2 rounded-lg border border-white/5">
                 <div className="w-1 h-1 rounded-full bg-healthy shrink-0" />
                 <p className="text-[9px] font-bold text-white/60 uppercase">{item}</p>
               </div>
            ))}
          </div>
        </div>

        {/* Section: Visual Guide & Impact */}
        <div className="space-y-3 pt-4 border-t border-white/5">
          <div className="flex justify-between items-center mb-1">
             <span className="text-[8px] font-black uppercase text-white/40 tracking-widest">Visual Guide & Impact</span>
             <span className="text-[9px] font-black text-white/80">{value}%</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex-1 space-y-1">
              <div className="flex justify-between text-[8px] font-black uppercase mb-1">
                <span className="text-amber-500">Low</span>
                <span className="text-healthy">High</span>
              </div>
              <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-white/5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div 
                    key={i} 
                    className={`h-full flex-1 rounded-sm transition-all duration-500 ${
                      i < value / 10 
                        ? i < 3 ? 'bg-amber-500' : i < 7 ? 'bg-blue-400' : 'bg-healthy'
                        : 'bg-white/5'
                    }`} 
                  />
                ))}
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="bg-white/5 p-2 rounded-lg border border-white/5 text-center">
               <p className="text-[8px] font-black text-white/40 uppercase mb-1">Low Intensity</p>
               <p className="text-[9px] font-black text-white/60">{content.visual.low}</p>
            </div>
            <div className="bg-white/5 p-2 rounded-lg border border-white/5 text-center">
               <p className="text-[8px] font-black text-white/40 uppercase mb-1">High Intensity</p>
               <p className="text-[9px] font-black text-white/60">{content.visual.high}</p>
            </div>
          </div>
        </div>

        {/* Section: AI Insight */}
        <div className="bg-healthy/10 border border-healthy/20 p-4 rounded-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
            <Sparkles className="w-8 h-8 text-healthy" />
          </div>
          <div className="flex items-start gap-3 relative z-10">
            <div className="mt-1">
              <div className="w-6 h-6 rounded-lg bg-healthy/20 flex items-center justify-center border border-healthy/30 shadow-[0_0_10px_rgba(34,197,94,0.2)]">
                <Icon className={`w-3.5 h-3.5 ${content.color}`} />
              </div>
            </div>
            <div>
               <p className="text-[8px] font-black text-healthy uppercase tracking-[0.2em] mb-1">Dynamic AI Insight</p>
               <p className="text-[10px] font-black text-white leading-relaxed uppercase italic">
                 "{content.insight}"
               </p>
            </div>
          </div>
          
          {moduleType === "capture" && (
            <div className="mt-3 flex items-center gap-2 bg-damage/10 border border-damage/20 px-3 py-1.5 rounded-lg">
              <AlertTriangle className="w-3 h-3 text-damage" />
              <span className="text-[8px] font-black uppercase text-damage tracking-widest leading-none">Warning: Avoid Fossil Energy Source</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
