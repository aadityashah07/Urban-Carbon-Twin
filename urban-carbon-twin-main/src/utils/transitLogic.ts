export type CongestionLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface CongestionHotspot {
  id: string;
  lat: number;
  lng: number;
  level: CongestionLevel;
  type: string; // "Urban", "Commercial", "Highway"
}

export interface TransitSolution {
  title: string;
  actions: string[];
  impactTitle: string;
  impactDesc: string;
}

// Generate real-data driven hotspots from regional zones
export function detectCongestionHotspots(zones: any[], optimizationLevel: number): CongestionHotspot[] {
  const reductionFactor = optimizationLevel / 100;

  // Filter for commercial/industrial zones which are natural traffic bottlenecks
  const potentialHotspots = zones.filter(z => z.type === "commercial" || z.type === "industrial");

  return potentialHotspots.map((z, idx) => {
    // Basic severity based on zone type and base emissions
    let baseLevel: CongestionLevel = z.type === "commercial" ? "HIGH" : "MEDIUM";
    if (z.baseEmission > 130) baseLevel = "CRITICAL";

    // AI Optimization Reduction
    let resolvedLevel: CongestionLevel = baseLevel;
    if (reductionFactor > 0.3 && resolvedLevel === "CRITICAL") resolvedLevel = "HIGH";
    if (reductionFactor > 0.6 && resolvedLevel === "HIGH") resolvedLevel = "MEDIUM";
    if (reductionFactor > 0.8 && resolvedLevel === "MEDIUM") resolvedLevel = "LOW";

    return {
      id: `h-${idx}`,
      lat: z.lat,
      lng: z.lng,
      level: resolvedLevel,
      type: z.type === "commercial" ? "Commercial Hub" : "Industrial Sector"
    };
  });
}

export function generateTransitRecommendation(level: CongestionLevel, type: string): TransitSolution {
  if (level === "LOW" || level === "MEDIUM") {
    return {
      title: "Routine Traffic Monitoring",
      actions: ["Maintain signal timing", "Observe peak flow"],
      impactTitle: "Stable Flow",
      impactDesc: "Current parameters are within optimal ranges."
    };
  }

  if (type === "Urban") {
    return {
      title: "Smart Urban Transit Control",
      actions: ["Implement AI smart signals", "Optimize metro/bus routes", "Implement real-time dynamic routing"],
      impactTitle: "Reduced Idle Time",
      impactDesc: "Reduces intersection idle time by 30% and lowers transport emissions significantly."
    };
  } else if (type === "Commercial") {
    return {
      title: "Commercial Zone Flow Control",
      actions: ["Delivery traffic scheduling", "Lane optimization for heavy vehicles", "Dynamic parking pricing"],
      impactTitle: "Smoother Logistics",
      impactDesc: "Improves freight throughput reducing point-source CO2 emissions."
    };
  } else {
    return {
      title: "Corridor Redirection",
      actions: ["AI traffic redirection", "Highway signal synchronization", "Variable speed limits"],
      impactTitle: "Throughput Maximized",
      impactDesc: "Decreases gridlock probability by 70%, drastically cutting idle fuel burn."
    };
  }
}

export function calculateTransitImpact(optimizationLevel: number) {
  // Extrapolate values based on the slider (0-100)
  const idleTimeSaved = (optimizationLevel * 0.4).toFixed(1); // Mins per trip
  const CO2Reduction = (optimizationLevel * 12.5).toFixed(1); // Tons per day
  const fuelSaved = (optimizationLevel * 150).toFixed(0); // Liters per day

  return { idleTimeSaved, CO2Reduction, fuelSaved };
}
