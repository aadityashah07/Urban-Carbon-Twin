export interface UrbanDataset {
  regionId: string;
  vehicleDensity: number; // Vehicles per sq km
  evAdoptionRate: number; // %
  trafficCongestionIndex: number; // 0-100
  industrialEmissionLevel: number; // Metric Tons CO2/month
  gridCarbonIntensity: number; // gCO2/kWh
  greenCoverPercentage: number; // %
  publicTransportRatio: number; // % of commuters using public transit
  populationDensity: number; // People per sq km
  urbanHeatIslandIndex: number; // Temperature delta in Celsius
}

export const urbanCarbonDatasets: Record<string, UrbanDataset> = {
  chennai_coastal: {
    regionId: "chennai_coastal",
    vehicleDensity: 1200,
    evAdoptionRate: 4.2,
    trafficCongestionIndex: 82,
    industrialEmissionLevel: 4500,
    gridCarbonIntensity: 720, // Coal heavy
    greenCoverPercentage: 12,
    publicTransportRatio: 35,
    populationDensity: 26000,
    urbanHeatIslandIndex: 4.5
  },
  chennai_central: {
    regionId: "chennai_central",
    vehicleDensity: 1800,
    evAdoptionRate: 8.5,
    trafficCongestionIndex: 88,
    industrialEmissionLevel: 800,
    gridCarbonIntensity: 650,
    greenCoverPercentage: 18,
    publicTransportRatio: 55,
    populationDensity: 32000,
    urbanHeatIslandIndex: 5.2
  },
  coimbatore: {
    regionId: "coimbatore",
    vehicleDensity: 950,
    evAdoptionRate: 5.8,
    trafficCongestionIndex: 65,
    industrialEmissionLevel: 2200,
    gridCarbonIntensity: 580,
    greenCoverPercentage: 22,
    publicTransportRatio: 40,
    populationDensity: 10500,
    urbanHeatIslandIndex: 3.1
  },
  tiruppur: {
    regionId: "tiruppur",
    vehicleDensity: 700,
    evAdoptionRate: 2.1,
    trafficCongestionIndex: 72,
    industrialEmissionLevel: 3100,
    gridCarbonIntensity: 680,
    greenCoverPercentage: 9,
    publicTransportRatio: 25,
    populationDensity: 8200,
    urbanHeatIslandIndex: 3.8
  },
  madurai: {
    regionId: "madurai",
    vehicleDensity: 850,
    evAdoptionRate: 3.5,
    trafficCongestionIndex: 78,
    industrialEmissionLevel: 600,
    gridCarbonIntensity: 420, // More solar integration
    greenCoverPercentage: 15,
    publicTransportRatio: 30,
    populationDensity: 14000,
    urbanHeatIslandIndex: 4.2
  }
};
