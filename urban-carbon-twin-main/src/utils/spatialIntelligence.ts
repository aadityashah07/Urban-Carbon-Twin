import { snapToLand, isPointInUrbanRegion } from "./mapUtils";

export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface SimulationParams {
  evIntensity: number;
  greenDensity: number;
  transitStrength: number;
  captureUnits: number;
  windFactor: number;
}

export interface IntelligenceZone {
  id: string;
  name: string;
  lat: number;
  lng: number;
  co2Level: number;
  aqi: number;
  trafficDensity: number;
  industrialIndex: number;
  landType: "urban" | "rural" | "forest" | "industrial";
  priority: PriorityLevel;
  scores: {
    ev: number;
    afforestation: number;
    transit: number;
    capture: number;
    wind: number;
  };
}

/**
 * 🛰️ ZERO-FAILURE GENERATOR: Ensures map always has zones.
 */
export function generateSpatialDataset(
  centerZone: { name: string; lat: number; lng: number; baseEmission: number; type?: string },
  bounds: { north: number; south: number; east: number; west: number }
): IntelligenceZone[] {
  const dataset: IntelligenceZone[] = [];
  const minRequiredCount = 22;
  const targetCount = 20 + Math.floor(Math.random() * 10);

  console.log(`[Spatial Engine] 🛰️ Starting zero-failure generation for ${centerZone.name}`);

  let attempts = 0;
  let relaxedMode = false;

  // We loop until we hit the target count OR hit a hard safety limit
  while (dataset.length < targetCount && attempts < 400) {
    attempts++;
    
    // RELAXED MODE: If we fail to find points after 150 attempts, broaden the search
    if (attempts > 150 && !relaxedMode) {
      console.warn(`[Spatial Engine] ⚠️ Entering Relaxed Mode for ${centerZone.name}`);
      relaxedMode = true;
    }

    const lat = Math.random() * (bounds.north - bounds.south) + bounds.south;
    const lng = Math.random() * (bounds.east - bounds.west) + bounds.west;

    // In relaxed mode, we bypass the legacy urban region check if it's too restrictive
    if (!relaxedMode && !isPointInUrbanRegion(lat, lng, centerZone.lat, centerZone.lng)) {
      continue;
    }

    const snapped = snapToLand(lat, lng);
    const varFactor = 0.7 + Math.random() * 0.7;

    const co2 = centerZone.baseEmission * varFactor;
    const traffic = (centerZone.type === "commercial" ? 70 : 30) * (0.6 + Math.random());
    const industrial = (centerZone.type === "industrial" ? 80 : 20) * (0.5 + Math.random());
    const aqi = (co2 / 1.7) + (traffic / 2.3);

    let landType: IntelligenceZone["landType"] = "urban";
    const rand = Math.random();
    if (industrial > 60) landType = "industrial";
    else if (rand > 0.8) landType = "forest";
    else if (rand > 0.6) landType = "rural";

    dataset.push({
      id: `iz-${centerZone.name.toLowerCase().replace(/\s+/g, '-')}-${dataset.length}-${attempts}`,
      name: `${centerZone.name} Sector ${dataset.length + 1}`,
      lat: snapped.lat,
      lng: snapped.lng,
      co2Level: co2,
      aqi: aqi,
      trafficDensity: traffic,
      industrialIndex: industrial,
      landType: landType,
      priority: "LOW",
      scores: { ev: 0, afforestation: 0, transit: 0, capture: 0, wind: 0 }
    });
  }

  // 🔴 FINAL SAFETY FALLBACK: If dataset is still empty, force generate around center
  if (dataset.length < minRequiredCount) {
    console.error(`[Spatial Engine] ❌ Critical Generation Failure. Forcing ${minRequiredCount} fallback nodes.`);
    for (let i = dataset.length; i < minRequiredCount; i++) {
        dataset.push({
          id: `safety-fallback-${i}`,
          name: `${centerZone.name} Safety Block ${i+1}`,
          lat: centerZone.lat + (Math.random() - 0.5) * 0.05,
          lng: centerZone.lng + (Math.random() - 0.5) * 0.05,
          co2Level: centerZone.baseEmission,
          aqi: 80,
          trafficDensity: 50,
          industrialIndex: 30,
          landType: "urban",
          priority: "MEDIUM",
          scores: { ev: 0.5, afforestation: 0.5, transit: 0.5, capture: 0.5, wind: 0.5 }
        });
    }
  }

  console.log(`[Spatial Engine] ✅ Successfully generated ${dataset.length} nodes after ${attempts} attempts.`);
  return dataset;
}

/**
 * RE-SCORING ENGINE: Recalculates based on sliders.
 */
export function getFilteredZones(
  zones: IntelligenceZone[], 
  activeTab: string, 
  params: SimulationParams
): IntelligenceZone[] {
  console.log(`[Simulation Engine] 🔄 Recalculating scores. Input zones: ${zones.length}`);

  const reScoredZones = zones.map(z => {
    const evScore = Math.min(1, (z.trafficDensity / 100) * params.evIntensity);
    const afforestationScore = Math.min(1, (z.landType !== "urban" ? 0.85 : 0.15) * params.greenDensity);
    const transitScore = Math.min(1, (z.trafficDensity / 100) * params.transitStrength);
    const captureScore = Math.min(1, (z.co2Level / 180) * params.captureUnits);
    const windEffect = Math.min(1, Math.random() * params.windFactor);

    const currentScore = 
      activeTab === "ev" ? evScore :
      activeTab === "afforestation" ? afforestationScore :
      activeTab === "transit" ? transitScore :
      activeTab === "capture" ? captureScore : windEffect;

    let priority: PriorityLevel = "LOW";
    if (currentScore > 0.85) priority = "CRITICAL";
    else if (currentScore > 0.65) priority = "HIGH";
    else if (currentScore > 0.35) priority = "MEDIUM";

    return {
      ...z,
      priority,
      scores: {
        ev: evScore,
        afforestation: afforestationScore,
        transit: transitScore,
        capture: captureScore,
        wind: windEffect
      }
    };
  });

  let filtered: IntelligenceZone[] = reScoredZones.filter(z => {
    switch (activeTab) {
        case "ev": return z.scores.ev > 0.45;
        case "afforestation": return z.scores.afforestation > 0.4;
        case "transit": return z.scores.transit > 0.55;
        case "capture": return z.scores.capture > 0.45;
        case "wind": return z.scores.wind > 0.4;
        default: return true;
    }
  });

  // 🔴 ZERO-FAILURE FALLBACK: If filtered is empty, return top 10 from master
  if (filtered.length < 5 && reScoredZones.length > 0) {
    console.warn(`[Simulation Engine] ⚠️ Filter too strict for ${activeTab}. Returning top 10 candidates.`);
    return [...reScoredZones].sort((a,b) => {
       const key = activeTab as keyof IntelligenceZone["scores"];
       return (b.scores[key] || 0) - (a.scores[key] || 0);
    }).slice(0, 10);
  }

  return filtered;
}
