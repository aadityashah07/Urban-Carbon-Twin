import { UrbanDataset } from "@/data/urbanCarbonDatasets";

export interface SectorScore {
  score: number; // 0-100
  label: "A" | "B" | "C" | "D";
  insight: string;
  riskDetected: string | null;
}

export interface AuditResults {
  evTransition: SectorScore;
  urbanReforestation: SectorScore;
  transitIntelligence: SectorScore;
  pointSourceCapture: SectorScore;
  systemEfficiency: number;
  co2OffsetEfficacy: number;
  riskProfile: "LOW" | "MEDIUM" | "HIGH";
  priorityActions: string[];
}

function calculateScoreLabel(score: number): "A" | "B" | "C" | "D" {
  if (score >= 80) return "A";
  if (score >= 60) return "B";
  if (score >= 40) return "C";
  return "D";
}

export function runSustainabilityAudit(data: UrbanDataset): AuditResults {
  // 1. EV Fleet Transition %
  // Higher density + high congestion + LOW adoption = LOW SCORE (High need for transition)
  const evScore = Math.min(100, Math.max(0, 
    (data.evAdoptionRate * 5) + (100 - (data.vehicleDensity / 20)) - (data.trafficCongestionIndex / 2)
  ));
  
  const evInsight = data.evAdoptionRate < 5 
    ? "Infrastructure bottlenecks are limiting EV adoption." 
    : "Progressive EV adoption in progress, but grid stability remains a concern.";
  
  const evRisk = data.gridCarbonIntensity > 600 
    ? "High grid carbon intensity negates EV benefits." 
    : data.vehicleDensity > 1500 ? "Charging demand may exceed local grid capacity." : null;

  // 2. Urban Reforestation %
  // Low green cover + high heat island = LOW SCORE
  const forestScore = Math.min(100, Math.max(0,
    (data.greenCoverPercentage * 3) + (100 - (data.urbanHeatIslandIndex * 15))
  ));

  const forestInsight = data.greenCoverPercentage < 15 
    ? "Low green cover exacerbating urban heat island effects." 
    : "Existing green cover is stable but requires strategic expansion.";
  
  const forestRisk = data.urbanHeatIslandIndex > 4 
    ? "Critical heat island hotspots detected in industrial corridors." 
    : null;

  // 3. Transit Intelligence %
  // High congestion + low public transport = LOW SCORE
  const transitScore = Math.min(100, Math.max(0,
    (data.publicTransportRatio * 1.5) + (100 - (data.trafficCongestionIndex))
  ));

  const transitInsight = data.trafficCongestionIndex > 80 
    ? "Transit optimization will yield faster carbon reduction than EV scaling." 
    : "Moderate congestion; focus on last-mile connectivity.";
  
  const transitRisk = data.publicTransportRatio < 30 
    ? "Poor public transport usage driving private vehicle emissions." 
    : null;

  // 4. Point Source Capture %
  // High industrial emissions = LOW SCORE (Capture need is high)
  const captureScore = Math.min(100, Math.max(0,
    100 - (data.industrialEmissionLevel / 50)
  ));

  const captureInsight = data.industrialEmissionLevel > 3000 
    ? "Industrial emissions require direct air capture intervention." 
    : "Industrial footprint is localized; targeted scrubbing recommended.";
  
  const captureRisk = data.industrialEmissionLevel > 4000 
    ? "Emission hotspots exceeding natural sequestration capacity." 
    : null;

  // Global Metrics
  const systemEfficiency = (evScore + forestScore + transitScore + captureScore) / 4;
  const co2OffsetEfficacy = (systemEfficiency / 50) * 1.5; // Multiplier

  let riskProfile: "LOW" | "MEDIUM" | "HIGH" = "LOW";
  if (systemEfficiency < 40 || (data.gridCarbonIntensity > 700 && data.publicTransportRatio < 30)) {
    riskProfile = "HIGH";
  } else if (systemEfficiency < 65) {
    riskProfile = "MEDIUM";
  }

  // Priority Actions
  const actions: { score: number; label: string }[] = [
    { score: evScore, label: "Invest in local substations before scaling EV" },
    { score: forestScore, label: "Initiate micro-foresting in high heat island zones" },
    { score: transitScore, label: "Increase bus network coverage in dense zones" },
    { score: captureScore, label: "Deploy capture units near industrial clusters" }
  ];

  const priorityActions = actions
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(a => a.label);

  return {
    evTransition: { score: evScore, label: calculateScoreLabel(evScore), insight: evInsight, riskDetected: evRisk },
    urbanReforestation: { score: forestScore, label: calculateScoreLabel(forestScore), insight: forestInsight, riskDetected: forestRisk },
    transitIntelligence: { score: transitScore, label: calculateScoreLabel(transitScore), insight: transitInsight, riskDetected: transitRisk },
    pointSourceCapture: { score: captureScore, label: calculateScoreLabel(captureScore), insight: captureInsight, riskDetected: captureRisk },
    systemEfficiency,
    co2OffsetEfficacy,
    riskProfile,
    priorityActions
  };
}
