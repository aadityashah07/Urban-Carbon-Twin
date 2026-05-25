export type ModuleType = "wind" | "afforestation" | "ev" | "transit" | "capture";
export type SeverityLevel = "low" | "moderate" | "high" | "critical";

export interface Hotspot {
  id: string;
  lat: number;
  lng: number;
  intensity: number; // 0-1
  severity: SeverityLevel;
  reason: string;
  recommendation: string;
  type: ModuleType;
  radiusKm?: number;
}

// Predefined Region Centers
export const REGION_CENTERS: Record<string, { lat: number; lng: number }> = {
  chennai_coastal: { lat: 13.1667, lng: 80.3200 },
  chennai_central: { lat: 12.9808, lng: 80.2223 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  tiruppur: { lat: 11.1085, lng: 77.3411 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  chennai: { lat: 13.0827, lng: 80.2707 }, // Fallback center
};

// Validation heuristic to reject coordinates in the sea
export function isValidTNLandPoint(lat: number, lng: number): boolean {
  // Rough Tamil Nadu bounding box
  if (lat < 8.0 || lat > 14.0 || lng < 76.0 || lng > 81.0) return false;
  
  // Coastline heuristic for North Tamil Nadu (Chennai area)
  if (lat >= 12.0) {
    const coastLng = 80.0 + ((lat - 12.0) / (13.5 - 12.0)) * (80.38 - 80.0);
    if (lng > coastLng) return false;
  }
  
  // Coastline heuristic for South Tamil Nadu
  if (lat < 12.0 && lat > 8.0) {
    const coastLng = 77.5 + ((lat - 8.0) / (12.0 - 8.0)) * (80.0 - 77.5);
    if (lng > coastLng) return false;
  }

  return true;
}

export function generateValidPoint(bounds: { north: number; south: number; east: number; west: number } | null, centerLat: number, centerLng: number): { lat: number, lng: number } {
  let valid = false;
  let attempts = 0;
  let lat = centerLat;
  let lng = centerLng;

  while (!valid && attempts < 50) {
    if (bounds) {
      lat = bounds.south + Math.random() * (bounds.north - bounds.south);
      lng = bounds.west + Math.random() * (bounds.east - bounds.west);
    } else {
      lat = centerLat + (Math.random() - 0.5) * 0.2;
      lng = centerLng + (Math.random() - 0.5) * 0.2;
    }

    if (isValidTNLandPoint(lat, lng)) {
      valid = true;
    }
    attempts++;
  }

  return valid ? { lat, lng } : { lat: centerLat, lng: centerLng };
}

export function applyValidOffset(lat: number, lng: number, scale: number = 1): { lat: number, lng: number } {
  let valid = false;
  let attempts = 0;
  let newLat = lat;
  let newLng = lng;
  
  while (!valid && attempts < 20) {
    newLat = lat + (Math.random() - 0.5) * 0.1 * scale;
    newLng = lng + (Math.random() - 0.5) * 0.1 * scale;
    if (isValidTNLandPoint(newLat, newLng)) {
      valid = true;
    }
    attempts++;
  }
  
  return valid ? { lat: newLat, lng: newLng } : { lat, lng };
}

const getSeverity = (intensity: number): SeverityLevel => {
  if (intensity > 0.8) return "critical";
  if (intensity > 0.6) return "high";
  if (intensity > 0.4) return "moderate";
  return "low";
};

// Simulation parameters type
export interface SimulationState {
  evAdoption: number; // 0-100
  treesPlanted: number; // 0-100
  trafficReduction: number; // 0-100
  captureUnitDensity: number; // 0-100
}

export function generateHotspots(
  module: ModuleType,
  regionId: string,
  regionData: any, // TamilNaduRegion
  simState: SimulationState
): Hotspot[] {
  const center = REGION_CENTERS[regionId] || REGION_CENTERS["chennai"];
  let hotspots: Hotspot[] = [];

  // Determine base zones from regionData if available, else generate mocks around center
  const zones = regionData?.zones || Array.from({ length: 5 }).map((_, i) => {
    const pt = generateValidPoint(regionData?.bounds || null, center.lat, center.lng);
    return {
      lat: pt.lat,
      lng: pt.lng,
      name: `Sector ${i+1}`,
      baseEmission: Math.random() * 150 + 50,
      type: Math.random() > 0.5 ? "industrial" : "commercial"
    };
  });

  switch (module) {
    case "wind":
      // Downwind hotspots (simulate default Wind=East/270 for non-coastal)
      const windSpeed = 5;
      const windDir = regionId.includes("coastal") ? 90 : 270;
      const dx = Math.sin((windDir + 180) * (Math.PI / 180));
      const dy = Math.cos((windDir + 180) * (Math.PI / 180));
      
      hotspots = zones.slice(0, 5).map((z: any, i: number) => {
        const offsetDist = 0.02 * windSpeed;
        let targetLat = z.lat + dy * offsetDist;
        let targetLng = z.lng + dx * offsetDist;
        
        let attempts = 0;
        let factor = 1.0;
        // Check bounds / sea. If invalid, clamp vector smaller.
        while (!isValidTNLandPoint(targetLat, targetLng) && attempts < 10) {
           factor *= 0.6;
           targetLat = z.lat + dy * offsetDist * factor;
           targetLng = z.lng + dx * offsetDist * factor;
           attempts++;
        }
        
        if (!isValidTNLandPoint(targetLat, targetLng)) {
           targetLat = z.lat;
           targetLng = z.lng;
        }

        const intensity = Math.min(1, (z.baseEmission / 200) + 0.2); // Base
        
        return {
          id: `wind-${i}`,
          lat: targetLat,
          lng: targetLng,
          intensity,
          severity: getSeverity(intensity),
          reason: `High pollution plume originating from ${z.type || 'local'} source.`,
          recommendation: "Deploy air scrubbers downwind; alert vulnerable populations.",
          type: "wind",
          radiusKm: 2 + intensity * 3
        };
      });
      break;

    case "afforestation":
      // Trees planted reduces intensity
      const treeMitigation = simState.treesPlanted / 100;
      
      hotspots = zones.map((z: any, i: number) => {
        let intensity = Math.min(1, Math.max(0.1, (z.baseEmission / 150) - (treeMitigation * 0.6)));
        const offsetPt = applyValidOffset(z.lat, z.lng, 0.5);
        
        return {
          id: `aff-${i}`,
          lat: offsetPt.lat,
          lng: offsetPt.lng,
          intensity,
          severity: getSeverity(intensity),
          reason: `High CO2 load (${z.baseEmission.toFixed(0)} eq) + Low vegetation density.`,
          recommendation: `Plant native deep-root species to maximize sequestration in this specific soil type.`,
          type: "afforestation",
          radiusKm: 1 + intensity * 2
        };
      });
      break;

    case "ev":
      // EV adoption reduces intensity
      const evMitigation = simState.evAdoption / 100;
      
      hotspots = zones.filter((z: any) => z.type === "commercial" || z.type === "residential").slice(0, 5).map((z: any, i: number) => {
        let intensity = Math.min(1, Math.max(0.1, 0.9 - (evMitigation * 0.7)));
        if (i === 0) intensity = Math.max(0.7, intensity); // ensure at least one prominent
        
        return {
          id: `ev-${i}`,
          lat: z.lat,
          lng: z.lng,
          intensity,
          severity: getSeverity(intensity),
          reason: `High vehicular throughput, heavily fossil-reliant.`,
          recommendation: "Install Level 3 Fast Charging stations to incentivize EV transition.",
          type: "ev"
        };
      });
      break;

    case "transit":
      // Traffic reduction/optimization reduces intensity
      const transitMitigation = simState.trafficReduction / 100;
      
      hotspots = zones.filter((z: any) => z.type === "commercial" || z.type === "industrial").map((z: any, i: number) => {
        let intensity = Math.min(1, Math.max(0.1, 0.85 - (transitMitigation * 0.6)));
        
        return {
          id: `trans-${i}`,
          lat: z.lat,
          lng: z.lng,
          intensity,
          severity: getSeverity(intensity),
          reason: `Critical bottleneck causing high idle time and localized pollution.`,
          recommendation: "Implement AI smart signals and redirect heavy logistics routes.",
          type: "transit"
        };
      });
      break;

    case "capture":
      // Capture density mitigates it somewhat, but naturally high at industrial clusters
      const captureMitigation = simState.captureUnitDensity / 100;
      
      hotspots = zones.filter((z: any) => z.type === "industrial").map((z: any, i: number) => {
        let intensity = Math.min(1, Math.max(0.2, (z.baseEmission / 180) - (captureMitigation * 0.5)));
        
        return {
          id: `cap-${i}`,
          lat: z.lat,
          lng: z.lng,
          intensity,
          severity: getSeverity(intensity),
          reason: `Point-source severe industrial emissions cluster.`,
          recommendation: "Deploy Direct Air Capture (DAC) modules locally to offset output.",
          type: "capture",
          radiusKm: 3
        };
      });
      break;
  }

  // Fallback safety to guarantee at least 5 hotspots if logic drops too many
  if (hotspots.length < 5) {
    for (let i = hotspots.length; i < 6; i++) {
      const pt = generateValidPoint(regionData?.bounds || null, center.lat, center.lng);
      const randBase = Math.random();
      const severityStr = getSeverity(randBase);
      hotspots.push({
        id: `fb-${module}-${i}`,
        lat: pt.lat,
        lng: pt.lng,
        intensity: randBase,
        severity: severityStr,
        reason: `Detected secondary anomaly (${module} layer).`,
        recommendation: `Assess for targeted intervention.`,
        type: module
      });
    }
  }

  return hotspots;
}
