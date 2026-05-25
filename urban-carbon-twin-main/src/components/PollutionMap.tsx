"use client";

import { useMemo, useState, useEffect } from "react";
import { MapContainer, TileLayer, CircleMarker, Tooltip, Marker, Polyline, Circle, Rectangle, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { tamilNaduGrid } from "@/data/tamilNaduGrid";
import { Wind, Activity, MapPin, AlertCircle, ShieldCheck, Radio, BatteryCharging } from "lucide-react";
import { WindFlowLayer } from "./WindFlowLayer";
import { HighDensityWindLayer } from "./HighDensityWindLayer";
import { LiveSensorFeed } from "./LiveSensorFeed";
import { motion, AnimatePresence } from "framer-motion";
import { calculateCompliance, getStatusColor } from "@/utils/complianceLogic";
import { useSimulation } from "@/context/SimulationContext";
import { useSensor } from "@/context/SensorContext";
import { CHENNAI_BOUNDS, isValidLandPoint, snapToLand } from "@/utils/mapUtils";
import { Hotspot } from "@/utils/hotspotEngine";

type WindPoint = {
  name: string;
  lat: number;
  lng: number;
  speed: number;
  direction: number;
};

type UserEnv = {
  aqi: number;
  co2Level: number;
  zone: "Low" | "Medium" | "High";
  windSpeed: number;
  windDirection: number;
  locationName: string;
};

const getIntensityColor = (intensity: number | string) => {
  const num = typeof intensity === "string" ? parseFloat(intensity) : intensity;
  if (num < 60) return "#22c55e"; // Green
  if (num < 100) return "#eab308"; // Yellow
  if (num < 150) return "#ef4444"; // Red
  return "#a855f7"; // Purple
};

const getZoneColor = (zone: string) => {
  if (zone === "Low") return "#22c55e";
  if (zone === "Medium") return "#eab308";
  return "#ef4444";
};

export type LatLng = { lat: number; lng: number };

export type TreeZone = {
  center: LatLng;
  radiusKm: number;
  area: string;
  soil: string;
  treeSpecies: string;
  isAgentTriggered?: boolean;
};

const getHotspotColor = (severity: "low" | "moderate" | "high" | "critical") => {
  switch (severity) {
    case "critical": return "#ff3b3b"; // Red
    case "high": return "#ff8c00"; // Orange
    case "moderate": return "#ffd700"; // Yellow
    case "low": return "#00c853"; // Green
    default: return "#ffffff";
  }
};

export type PollutionMapProps = {
  isEcosystemView?: boolean;
  showWind?: boolean;
  showPollutionPaths?: boolean;
  showSensorMarkers?: boolean;
  showTreeZones?: boolean;
  pollutionPaths?: LatLng[][];
  sensorPlacements?: (LatLng & { isAgentTriggered?: boolean })[];
  treeZones?: TreeZone[];
  showCaptureUnits?: boolean;
  activeZoneCenter?: LatLng | null;
  onZoneSelect?: (zone: any) => void;
  congestionHotspots?: any[];
  showCongestion?: boolean;
  activeTab?: string;
  captureZones?: any[];
  evNodes?: any[];
  intelligenceZones?: any[];
  activeRegionBounds?: { north: number; south: number; east: number; west: number };
  activeRegionZoom?: number; 
  hotspots?: Hotspot[];
};

function MapFlyTo({ center, zoom }: { center: LatLng | null, zoom: number }) {
  const map = useMap();
  
  useEffect(() => {
    if (center && map) {
      map.flyTo([center.lat, center.lng], zoom, { duration: 1.5 });
    }
  }, [center, zoom, map]);
  
  return null;
}

export function PollutionMap({
  isEcosystemView = false,
  showWind = true,
  showPollutionPaths = true,
  showSensorMarkers = true,
  showTreeZones = true,
  showCaptureUnits = false,
  pollutionPaths = [],
  sensorPlacements = [],
  treeZones = [],
  activeZoneCenter = null,
  onZoneSelect = undefined,
  congestionHotspots = [],
  showCongestion = false,
  activeTab = "",
  captureZones = [],
  evNodes = [],
  intelligenceZones = [],
  activeRegionBounds = undefined,
  activeRegionZoom = 11,
  hotspots = [],
}: PollutionMapProps = {}) {
  const tnCenter: [number, number] = [13.0827, 80.2707]; // Chennai Center
  const tnZoom = 11; // Chennai Zoom

  const [windData, setWindData] = useState<WindPoint[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [userEnv, setUserEnv] = useState<UserEnv | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const fetchWindData = async () => {
    try {
      const res = await fetch("/api/wind");
      if (res.ok) {
        const data = await res.json();
        setWindData(data);
        setLastUpdate(new Date());
      }
    } catch (err) {
      console.error("Failed to fetch wind data", err);
    }
  };

  const fetchUserEnv = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`/api/user-environment?lat=${lat}&lon=${lng}`);
      if (res.ok) {
        const data = await res.json();
        setUserEnv(data);
      }
    } catch (err) {
      console.error("Failed to fetch user environment", err);
    }
  };

  useEffect(() => {
    fetchWindData();
    const interval = setInterval(fetchWindData, 60000);

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(loc);
        fetchUserEnv(loc.lat, loc.lng);
      });
    }

    return () => clearInterval(interval);
  }, []);

  const { reductionPercentage } = useSimulation();

  const memoizedGrid = useMemo(() => tamilNaduGrid.map(p => {
    const currentPollution = p.co2 * (1 - reductionPercentage / 100);
    const compliance = calculateCompliance(p.name, currentPollution, p.regulatoryLimit);
    return {
      ...p,
      currentCo2: currentPollution,
      intensity: (currentPollution * 0.6) + (p.aqi * 0.4),
      compliance
    };
  }), [reductionPercentage]);

  // 🔥 LAND GUARD: Filter/Snap all incoming coordinates
  const validPollutionPaths = useMemo(() => 
    pollutionPaths.map(path => path.map(p => snapToLand(p.lat, p.lng))),
  [pollutionPaths]);

  const validSensorPlacements = useMemo(() => 
    sensorPlacements.map(s => ({ ...s, ...snapToLand(s.lat, s.lng) })),
  [sensorPlacements]);

  const validTreeZones = useMemo(() => 
    treeZones.map(z => ({ ...z, center: snapToLand(z.center.lat, z.center.lng) })),
  [treeZones]);

  const validIntelligenceZones = useMemo(() => 
    intelligenceZones.map(z => ({ ...z, ...snapToLand(z.lat, z.lng) })),
  [intelligenceZones]);

  // Validated Universal Hotspots
  const validHotspots = useMemo(() => 
    hotspots.map(h => ({ ...h, ...snapToLand(h.lat, h.lng) })),
  [hotspots]);

  const getPriorityColor = (level: string) => {
    switch (level) {
      case "CRITICAL":
      case "HIGH": return "#ef4444"; // Red for High/Critical
      case "MEDIUM": return "#eab308"; // Yellow for Medium
      case "LOW": return "#22c55e"; // Green for Low
      default: return "#3b82f6";
    }
  };

  const UserMarker = ({ pos, env }: { pos: { lat: number; lng: number }, env: UserEnv | null }) => {
    const color = env ? getZoneColor(env.zone) : "#3b82f6";
    
    const icon = L.divIcon({
      className: "custom-user-icon",
      html: `<div class="relative flex items-center justify-center">
               <div class="absolute w-8 h-8 rounded-full animate-ping opacity-20" style="background-color: ${color}"></div>
               <div class="absolute w-4 h-4 rounded-full border-2 border-white shadow-lg" style="background-color: ${color}"></div>
             </div>`,
      iconSize: [20, 20],
    });

    return (
      <Marker position={[pos.lat, pos.lng]} icon={icon}>
        <Tooltip direction="top" offset={[0, -10]} opacity={1}>
          <div className="bg-neutral-900 text-white p-3 rounded-xl border border-white/10 shadow-2xl min-w-[180px]">
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-3 h-3 text-blue-400" />
              <span className="text-[10px] font-black uppercase tracking-widest">You are here</span>
            </div>
            <p className="text-xs font-black uppercase mb-2 text-white/90">{env?.locationName || "Detecting..."}</p>
            {env && (
              <div className="space-y-1.5 pt-1 border-t border-white/5">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-white/40 uppercase">Zone:</span>
                  <span style={{ color: getZoneColor(env.zone) }} className="font-black uppercase tracking-tighter">{env.zone} Risk</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-white/40 uppercase">AQI:</span>
                  <span>{env.aqi}</span>
                </div>
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-white/40 uppercase">Estimated CO₂:</span>
                  <span>{env.co2Level} Mt</span>
                </div>
              </div>
            )}
            <div className="mt-2 text-[8px] font-medium text-white/30 text-center italic leading-tight">
               {env?.zone === "High" ? "⚠️ Immediate mitigation recommended for this sector." : "✅ Normal environmental variance detected."}
            </div>
          </div>
        </Tooltip>
      </Marker>
    );
  };

  const { liveData: liveSensorData } = useSensor();

  return (
    <div className="flex flex-col gap-12 w-full h-full">
      {/* 🔴 TOP SECTION: POLLUTION HEATMAP */}
      {!isEcosystemView && (
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-healthy/10 rounded-lg border border-healthy/20">
              <Activity className="w-5 h-5 text-healthy" />
            </div>
            <div>
              <h3 className="text-scientific text-sm font-black text-foreground tracking-[0.15em] uppercase">CO₂ + AQI Heatmap (Tamil Nadu)</h3>
              <p className="text-[9px] text-foreground/40 font-black uppercase tracking-tight">Combined carbon intensity & air quality index metrics.</p>
            </div>
          </div>
          <div className="text-[9px] font-black text-white/40 uppercase tracking-widest flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-healthy animate-pulse" />
            Live Sync: {lastUpdate.toLocaleTimeString()}
          </div>
        </div>
        
        <div className="relative h-[500px] w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl group/map">
          <MapContainer center={tnCenter} zoom={7} scrollWheelZoom={false} className="h-full w-full" style={{ backgroundColor: "#0a0a0a" }}>
            <TileLayer attribution='&copy; CARTO' url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            
            {memoizedGrid.map((point, i) => (
              <CircleMarker
                key={i}
                center={[point.lat, point.lng]}
                radius={20}
                pathOptions={{ 
                  fillColor: getIntensityColor(point.intensity), 
                  fillOpacity: point.compliance.violation ? 0.7 : 0.5, 
                  color: point.compliance.violation ? "#ef4444" : "transparent", 
                  weight: point.compliance.violation ? 2 : 0,
                  dashArray: point.compliance.violation ? "5, 5" : undefined
                }}
              >
                <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                  <div className="bg-neutral-900 text-white p-3 rounded-xl border border-white/10 min-w-[200px] shadow-2xl">
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs font-black uppercase">{point.name}</p>
                      <span className="text-[8px] font-black px-1.5 py-0.5 rounded border uppercase" style={{ color: getStatusColor(point.compliance.status), borderColor: getStatusColor(point.compliance.status) }}>
                        {point.compliance.status}
                      </span>
                    </div>
                    
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-white/40 uppercase">Current CO₂:</span>
                        <span className="text-white">{point.currentCo2.toFixed(1)} Mt</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-white/40 uppercase">Reg. Limit:</span>
                        <span className="text-white/60">{point.regulatoryLimit} Mt</span>
                      </div>
                    </div>

                    {point.compliance.violation && (
                      <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-2 text-damage animate-pulse">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <p className="text-[9px] font-black uppercase">Violation: {point.compliance.excessPollution} Mt Excess</p>
                      </div>
                    )}

                    {!point.compliance.violation && (
                      <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-2 text-healthy">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <p className="text-[9px] font-black uppercase">Regulatory Compliant</p>
                      </div>
                    )}
                  </div>
                </Tooltip>
              </CircleMarker>
            ))}

            {userLocation && <UserMarker pos={userLocation} env={userEnv} />}
          </MapContainer>
          
          <div className="absolute top-4 right-4 z-[1000] bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10">
            <span className="text-[9px] font-black uppercase text-white/60 tracking-widest">Spatial Sensing Active</span>
          </div>
        </div>
      </div>
      )}

      {/* 🔵 BOTTOM SECTION: WIND FLOW MAP */}
      <div className={`space-y-4 ${isEcosystemView ? 'h-full flex flex-col' : ''}`}>
        {!isEcosystemView && (
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <Wind className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-scientific text-sm font-black text-foreground tracking-[0.15em] uppercase">Atmospheric Wind Flow (Meso-scale)</h3>
              <p className="text-[9px] text-foreground/40 font-black uppercase tracking-tight">Streamline visualization of real-time air currents.</p>
            </div>
          </div>
        </div>
        )}

        <div className={`relative w-full rounded-3xl overflow-hidden border border-white/10 shadow-2xl group/map ${isEcosystemView ? 'flex-1 min-h-[600px] h-full' : 'h-[500px]'}`}>
          <MapContainer center={activeZoneCenter ? [activeZoneCenter.lat, activeZoneCenter.lng] : tnCenter} zoom={activeRegionZoom} scrollWheelZoom={true} className="h-full w-full" style={{ backgroundColor: "#0a0a0a" }}>
            <MapFlyTo center={activeZoneCenter} zoom={activeRegionZoom} />
            <TileLayer attribution='&copy; CARTO' url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
            
            {/* 🔥 REGION BOUNDARY HIGHLIGHT */}
            {activeRegionBounds && (
              <Rectangle
                bounds={[
                  [activeRegionBounds.south, activeRegionBounds.west],
                  [activeRegionBounds.north, activeRegionBounds.east]
                ]}
                pathOptions={{
                  color: "#22c55e", // Neon Green
                  weight: 2,
                  fillColor: "#22c55e",
                  fillOpacity: 0.03,
                  dashArray: "10, 10",
                  className: "neon-border"
                }}
              >
                <Tooltip sticky direction="top" className="bg-green-500 text-white font-black uppercase text-[8px] !rounded-md">
                   Active Intelligence Sector
                </Tooltip>
              </Rectangle>
            )}
            
            
            {(activeTab === "wind" || (activeTab === "" && showWind)) && windData.length > 0 && <HighDensityWindLayer data={windData} />}
            
            {(activeTab === "wind" || (activeTab === "" && showPollutionPaths)) && validPollutionPaths.map((path, idx) => (
              <Polyline 
                key={`path-${idx}`} 
                positions={path.map(p => [p.lat, p.lng])} 
                pathOptions={{ 
                  color: "#ef4444", 
                  weight: 3, 
                  opacity: 0.6, 
                  dashArray: "10, 10" 
                }} 
              />
            ))}

            {(activeTab === "wind" || (activeTab === "" && showSensorMarkers)) && validSensorPlacements.map((pos, idx) => (
              <CircleMarker 
                key={`sensor-${idx}`}
                center={[pos.lat, pos.lng]}
                radius={8}
                pathOptions={{ 
                  fillColor: pos.isAgentTriggered ? "#ef4444" : "#a855f7", 
                  fillOpacity: 0.8, 
                  color: "#fff", 
                  weight: pos.isAgentTriggered ? 3 : 2,
                  className: pos.isAgentTriggered ? "animate-pulse" : "" 
                }}
              >
                <Tooltip direction="top" className="bg-black text-white font-black uppercase text-[10px]">
                  <div className="p-2 border border-purple-500/30 rounded-lg">
                    <p className="text-purple-400 mb-1">Recommended Sensor Site</p>
                    <p className="text-[8px] text-white/50">Strategic placement for high-fidelity plume detection.</p>
                  </div>
                </Tooltip>
              </CircleMarker>
            ))}

            {(activeTab === "afforestation" || (activeTab === "" && showTreeZones)) && validTreeZones.map((zone, idx) => (
              <Circle
                key={`tree-${idx}`}
                center={[zone.center.lat, zone.center.lng]}
                radius={zone.radiusKm * 1000} // Leaflet uses meters
                pathOptions={{ 
                  fillColor: zone.isAgentTriggered ? "#ef4444" : "#22c55e", 
                  fillOpacity: zone.isAgentTriggered ? 0.5 : 0.3, 
                  color: zone.isAgentTriggered ? "#ef4444" : "#22c55e", 
                  weight: zone.isAgentTriggered ? 3 : 2,
                  className: zone.isAgentTriggered ? "animate-pulse" : "" 
                }}
              >
                 <Tooltip direction="top" className="bg-black text-white font-black uppercase text-[10px]">
                   <div className="p-2 border border-healthy/30 rounded-lg">
                     <p className="text-healthy mb-1">Afforestation Buffer: {zone.treeSpecies}</p>
                     <p className="text-[8px] text-white/50">Optimized for {zone.area} soil geometry.</p>
                   </div>
                </Tooltip>
              </Circle>
            ))}

            {/* 🔥 UNIVERSAL HOTSPOT ENGINE LAYER */}
            {validHotspots.map((hotspot) => {
              const color = getHotspotColor(hotspot.severity);
              const isPulsing = hotspot.severity === "critical" || hotspot.severity === "high";

              // Map physical radius
              const radius = hotspot.radiusKm ? hotspot.radiusKm * 1000 : 1500 + hotspot.intensity * 2000;

              const icon = L.divIcon({
                className: "custom-hotspot-icon",
                html: `<div class="relative flex items-center justify-center">
                         ${isPulsing ? `<div class="absolute w-12 h-12 rounded-full animate-ping opacity-30" style="background-color: ${color}"></div>` : ''}
                         <div class="absolute w-6 h-6 rounded-full border-2 border-white shadow-xl flex items-center justify-center" style="background-color: ${color}">
                           <div class="w-2 h-2 rounded-full bg-white opacity-80 ${isPulsing ? 'animate-pulse' : ''}"></div>
                         </div>
                       </div>`,
                iconSize: [24, 24],
              });

              return (
                <div key={hotspot.id}>
                  {/* Heatmap-like Underlay */}
                  <Circle
                    center={[hotspot.lat, hotspot.lng]}
                    radius={radius}
                    pathOptions={{ 
                      fillColor: color, 
                      fillOpacity: hotspot.intensity * 0.4, 
                      color: isPulsing ? color : 'transparent', 
                      weight: isPulsing ? 2 : 0,
                      dashArray: isPulsing ? "6, 6" : undefined
                    }}
                  />
                  {/* Interactive Node */}
                  <Marker position={[hotspot.lat, hotspot.lng]} icon={icon}>
                     <Tooltip direction="top" className="!bg-transparent !p-0 !border-0 !shadow-none">
                       <div className="bg-neutral-900/95 backdrop-blur-xl text-white p-4 rounded-2xl border border-white/20 shadow-2xl min-w-[260px]">
                         <div className="flex justify-between items-center mb-3">
                           <div className="flex items-center gap-2">
                             <Radio className="w-3 h-3 text-white/80" />
                             <span className="text-[10px] font-black uppercase tracking-widest text-white/80">{hotspot.type} Intelligence</span>
                           </div>
                           <span className="text-[9px] font-black px-2 py-1 rounded bg-black/50 uppercase border" style={{ borderColor: color, color }}>
                             {hotspot.severity} Risk
                           </span>
                         </div>
                         
                         <p className="text-xs font-bold text-white mb-3 tracking-tight border-l-2 pl-2" style={{ borderColor: color }}>
                           {hotspot.reason}
                         </p>
                         
                         <div className="bg-black/40 border border-white/10 rounded-xl p-3">
                           <span className="text-[9px] uppercase text-white/40 font-black mb-1 block">AI Recommendation</span>
                           <p className="text-[10px] text-white/90 leading-relaxed font-bold">
                             {hotspot.recommendation}
                           </p>
                         </div>
                         
                         <div className="mt-3 flex items-center justify-between text-[9px] font-black text-white/30 uppercase tracking-widest">
                           <span>Intensity Score:</span>
                           <span style={{ color }}>{Math.round(hotspot.intensity * 100)}%</span>
                         </div>
                       </div>
                     </Tooltip>
                  </Marker>
                </div>
              );
            })}

            {/* 🔥 SPATIAL INTELLIGENCE NODES */}
            {validIntelligenceZones.map((z, idx) => {
              const color = getPriorityColor(z.priority);
              const score = (z.scores as Record<string, number>)[activeTab] || 0;
              const radius = 6 + score * 10;
              
              const icon = L.divIcon({
                className: "custom-intel-icon",
                html: `<div class="relative flex items-center justify-center">
                         ${z.priority === 'CRITICAL' ? `<div class="absolute w-12 h-12 rounded-full animate-ping opacity-20" style="background-color: ${color}"></div>` : ''}
                         <div class="absolute w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center" style="background-color: ${color}">
                           <div class="w-1.5 h-1.5 rounded-full bg-white ${z.priority === 'CRITICAL' ? 'animate-pulse' : ''}"></div>
                         </div>
                       </div>`,
                iconSize: [24, 24],
              });

              return (
                <div key={z.id}>
                  <CircleMarker
                    center={[z.lat, z.lng]}
                    radius={radius}
                    pathOptions={{ 
                      fillColor: color, 
                      fillOpacity: 0.15, 
                      color: color, 
                      weight: 1,
                      dashArray: "2, 4"
                    }}
                  >
                    <Tooltip direction="top">
                      <div className="bg-neutral-900/95 backdrop-blur-xl text-white p-4 rounded-2xl border border-white/10 shadow-2xl min-w-[220px]">
                        <div className="flex justify-between items-center mb-3">
                           <div className="flex items-center gap-1.5">
                             <Radio className="w-3 h-3 text-blue-400" />
                             <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Spatial Node</span>
                           </div>
                           <span className={`text-[8px] font-black px-2 py-0.5 rounded uppercase ${z.priority === 'CRITICAL' ? 'bg-red-500 text-white' : 'bg-white/10 text-white/60'}`}>
                             {z.priority}
                           </span>
                        </div>
                        <p className="text-xs font-black uppercase mb-2 tracking-tight">{z.name}</p>
                        <div className="space-y-2 pt-2 border-t border-white/5">
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-white/40 uppercase">Suitability Index:</span>
                            <span className="text-blue-400">{(score * 100).toFixed(0)}%</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-white/40 uppercase">CO₂ Simulation:</span>
                            <span className="text-white">{z.co2Level.toFixed(0)} MT</span>
                          </div>
                          <div className="flex justify-between text-[10px] font-bold">
                            <span className="text-white/40 uppercase">Traffic Load:</span>
                            <span className="text-white">{z.trafficDensity.toFixed(0)}%</span>
                          </div>
                        </div>
                        <div className="mt-3 pt-2 border-t border-white/5 flex items-center gap-2">
                           <ShieldCheck className="w-3.5 h-3.5 text-healthy" />
                           <p className="text-[8px] font-black uppercase text-healthy">Spatially Validated: {z.landType}</p>
                        </div>
                      </div>
                    </Tooltip>
                  </CircleMarker>
                  <Marker position={[z.lat, z.lng]} icon={icon} interactive={false} />
                </div>
              );
            })}

            {userLocation && <UserMarker pos={userLocation} env={userEnv} />}
            
            {/* Live Hardware Sensor Marker */}
            {liveSensorData && (
              <CircleMarker 
                center={[13.0827, 80.2707]} // Chennai Fixed sensor
                radius={12}
                pathOptions={{
                  fillColor: "#4ade80",
                  fillOpacity: 0.8,
                  color: "white",
                  weight: 2,
                }}
              >
                <Tooltip permanent direction="top" className="bg-black/90 border border-healthy/40 text-white rounded-xl p-2 !shadow-2xl">
                  <div className="flex items-center gap-1.5">
                    <Radio className="w-3 h-3 text-healthy animate-pulse" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-healthy">LIVE SENSOR</span>
                  </div>
                  <div className="mt-1 text-[9px] font-bold">
                    CO₂: {liveSensorData.co2.toFixed(1)} PPM
                  </div>
                </Tooltip>
              </CircleMarker>
            )}
          </MapContainer>

          <AnimatePresence>
            {userEnv && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="absolute bottom-6 right-6 z-[1000] bg-blue-500/10 backdrop-blur-xl p-4 rounded-2xl border border-blue-500/30 shadow-2xl max-w-[240px]"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Wind className="w-4 h-4 text-blue-400" />
                  <span className="text-[10px] font-black uppercase text-blue-400 tracking-widest">Local Airflow Dynamics</span>
                </div>
                <p className="text-[9px] text-white/70 leading-relaxed italic">
                  Wind at <span className="text-white font-bold">{userEnv.windSpeed.toFixed(1)} m/s</span> is currently dispersing pollution toward the <span className="text-white font-bold">{userEnv.windDirection > 180 ? 'Coastal' : 'Inland'}</span> regions.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Legend Overlay */}
      {!isEcosystemView && (
      <div className="flex justify-center flex-wrap gap-10 pb-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#22c55e]" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">Low Risk</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#eab308]" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">Moderate</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-[#ef4444]" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">High Risk</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full border-2 border-damage bg-damage/30 animate-pulse" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">Regulatory Violation</span>
        </div>
        <div className="h-4 w-px bg-white/10 mx-2" />
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 border-2 border-white animate-pulse" />
          <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">User Position</span>
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
             <svg width="18" height="12" viewBox="0 0 24 16" fill="none" className="text-blue-400">
               <path d="M0 8H20M20 8L14 2M20 8L14 14" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"/>
             </svg>
             <span className="text-[10px] font-black uppercase text-white/40 tracking-wider">Meteorological Isobar Flow</span>
          </div>
          <div className="flex items-center gap-4 pl-6">
             <div className="flex items-center gap-1.5">
               <div className="w-2 h-2 rounded-full bg-[#22d3ee]" />
               <span className="text-[8px] font-black text-white/30 uppercase">Light</span>
             </div>
             <div className="flex items-center gap-1.5">
               <div className="w-2 h-2 rounded-full bg-[#3b82f6]" />
               <span className="text-[8px] font-black text-white/30 uppercase">Moderate</span>
             </div>
             <div className="flex items-center gap-1.5">
               <div className="w-2 h-2 rounded-full bg-[#a855f7]" />
               <span className="text-[8px] font-black text-white/30 uppercase">Extreme</span>
             </div>
          </div>
        </div>
      </div>
      )}

      {/* Ecosystem Map Legend */}
      {isEcosystemView && (
      <div className="absolute bottom-4 left-4 z-[1000] bg-black/60 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/10 flex flex-col gap-3">
        <span className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-1 border-b border-white/5 pb-2">Hotspot Severity</span>
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full border border-[#ff3b3b]/50 bg-[#ff3b3b] shadow-[0_0_10px_rgba(255,59,59,0.5)] animate-pulse" />
            <span className="text-[10px] font-black uppercase text-white/80 tracking-wider">Critical</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ff8c00]" />
            <span className="text-[10px] font-black uppercase text-white/70 tracking-wider">High</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#ffd700]" />
            <span className="text-[10px] font-black uppercase text-white/60 tracking-wider">Moderate</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-[#00c853]" />
            <span className="text-[10px] font-black uppercase text-white/50 tracking-wider">Low</span>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}