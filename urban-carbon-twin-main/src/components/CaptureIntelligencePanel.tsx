"use client";

import { useEffect } from "react";
import { Factory, AlertTriangle, Zap, Building2, MapPin, ArrowUpRight } from "lucide-react";
import { useSimulation } from "@/context/SimulationContext";

export function CaptureLeftControl() {
  const { capturePowerMode, setCapturePowerMode, captureUnitDensity, setCaptureUnitDensity } = useSimulation();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <Factory className="w-4 h-4 text-cyan-400" />
        <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Capture Engine</h3>
      </div>
      
      <div className="space-y-4">
        <div className="bg-cyan-500/5 border border-cyan-500/10 p-4 rounded-2xl">
          <p className="text-[10px] font-black uppercase text-cyan-400 mb-2 tracking-widest">Power Configuration</p>
          <div className="flex gap-2">
            {(["GRID", "RENEWABLE", "NUCLEAR"] as const).map((source) => (
              <button 
                key={source} 
                onClick={() => setCapturePowerMode(source)}
                className={`flex-1 py-2 rounded-xl text-[9px] font-black uppercase border transition-all ${capturePowerMode === source ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.2)]' : 'bg-white/5 border-white/10 text-white/30 hover:border-white/20'}`}
              >
                {source}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-black uppercase text-foreground/40 tracking-wider">Unit Density</label>
          <div className="flex justify-between text-[11px] font-black mb-1">
            <span className="text-white/40 italic">Industrial Cluster</span>
            <span className="text-cyan-400">{Math.floor(captureUnitDensity / 5)} Units</span>
          </div>
          <input 
            type="range" 
            min="0"
            max="100"
            step="5"
            className="w-full accent-cyan-400 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer" 
            value={captureUnitDensity} 
            onChange={(e) => setCaptureUnitDensity(parseInt(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}

export function CaptureRightInsight({ selectedRegion, onCaptureUpdate }: { selectedRegion: any, onCaptureUpdate: (zones: any[]) => void }) {
  if (!selectedRegion) return null;

  const { capturePowerMode, captureUnitDensity } = useSimulation();

  const efficiency = {
    GRID: 0.4,
    RENEWABLE: 1.0,
    NUCLEAR: 0.7
  };

  const captureImpact = (captureUnitDensity * 0.15 * efficiency[capturePowerMode]).toFixed(1);

  // Real Data Logic: Identify industrial zones with high base emissions
  const captureRecommendations = (selectedRegion?.zones || []).filter((z: any) => 
    z.type === "industrial" && z.baseEmission > 120
  );
  
  const shouldRecommendCapture = captureRecommendations.length > 0;

  // Sync with parent map
  useEffect(() => {
    if (shouldRecommendCapture) {
      onCaptureUpdate(captureRecommendations.map((z: any) => ({
        lat: z.lat,
        lng: z.lng,
        intensity: z.baseEmission,
        units: captureUnitDensity,
        name: z.name
      })));
    } else {
      onCaptureUpdate([]);
    }
  }, [shouldRecommendCapture, selectedRegion, captureUnitDensity, onCaptureUpdate]);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-black uppercase tracking-widest text-foreground">Direct Air Capture Logic</h3>
        </div>

        <div className="space-y-4">
          {/* Status Metrics */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Critical Zones</span>
              <span className={`text-xs font-black ${shouldRecommendCapture ? 'text-damage' : 'text-amber-500'}`}>
                {captureRecommendations.length} MATCHED
              </span>
            </div>
            <div className="bg-black/40 border border-white/5 p-3 rounded-2xl">
              <span className="text-[8px] font-black text-white/30 uppercase block mb-1">Alternative Sync</span>
              <span className="text-xs font-black text-white/60">WEAK (38%)</span>
            </div>
          </div>

          {shouldRecommendCapture ? (
            <>
              {captureRecommendations.map((zone: any) => (
                <div key={zone.name} className="bg-cyan-500/10 border border-cyan-500/20 p-5 rounded-3xl space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30 shrink-0">
                      <Factory className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h4 className="text-[11px] font-black text-white uppercase tracking-wider mb-1">Recommendation Found</h4>
                      <p className="text-[10px] text-cyan-400 font-bold uppercase">Install DAC: {zone.name}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 pt-4 border-t border-cyan-500/10">
                     <div className="flex items-center gap-2">
                       <MapPin className="w-3 h-3 text-cyan-400" />
                       <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Base Emission: {zone.baseEmission} Mt</span>
                     </div>
                     <div className="flex items-center gap-2">
                       <Building2 className="w-3 h-3 text-cyan-400" />
                       <span className="text-[9px] font-black text-white/50 uppercase tracking-widest">Placement: High Density Industrial</span>
                     </div>
                  </div>

                  <div className="bg-white/5 rounded-2xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ArrowUpRight className="w-4 h-4 text-healthy" />
                      <span className="text-[9px] font-black text-white/70 uppercase">Est. CO₂ Removal</span>
                    </div>
                    <span className="text-sm font-black text-healthy">-{captureImpact} Mt/Yr</span>
                  </div>
                </div>
              ))}

              <div className="bg-damage/10 border border-damage/20 p-4 rounded-2xl flex gap-3">
                <AlertTriangle className="w-4 h-4 text-damage shrink-0" />
                <p className="text-[9px] font-black text-damage uppercase leading-relaxed">
                  Planetary Boundary Guard: CO₂ is CRITICAL at industrial clusters. Direct Air Capture is mandated for immediate stabilization.
                </p>
              </div>
            </>
          ) : (
            <div className="bg-white/5 border border-white/10 p-8 rounded-3xl text-center">
              <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] italic">
                Environment stable. Air Capture not required for {selectedRegion?.name}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
