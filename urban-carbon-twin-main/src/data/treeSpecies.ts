export type AreaType = "coastal" | "urban" | "industrial" | "rural" | "dry" | "wetland";
export type SoilType = "sandy" | "loamy" | "clay" | "mixed";

export type TreeSpecies = {
  name: string;
  suitableFor: AreaType[];
  soilCompatibility: SoilType[];
  co2Absorption: number; // kg per year
  waterNeed: "low" | "medium" | "high";
  suitabilityScore: number; // base multiplier
  description: string;
};

export const treeSpecies: TreeSpecies[] = [
  {
    name: "Mangrove (Avicennia)",
    suitableFor: ["coastal", "wetland"],
    soilCompatibility: ["sandy", "clay"],
    co2Absorption: 25,
    waterNeed: "high",
    suitabilityScore: 1.2,
    description: "Exceptional carbon sink, thrives in saline coastal areas."
  },
  {
    name: "Neem (Azadirachta indica)",
    suitableFor: ["urban", "rural", "dry"],
    soilCompatibility: ["loamy", "mixed", "sandy"],
    co2Absorption: 20,
    waterNeed: "low",
    suitabilityScore: 1.1,
    description: "Highly resilient to drought, excellent for urban particulate capture."
  },
  {
    name: "Banyan (Ficus benghalensis)",
    suitableFor: ["rural", "urban"],
    soilCompatibility: ["loamy", "clay", "mixed"],
    co2Absorption: 30,
    waterNeed: "medium",
    suitabilityScore: 1.0,
    description: "Massive canopy area provides outsized cumulative CO₂ absorption."
  },
  {
    name: "Tamarind",
    suitableFor: ["rural", "dry"],
    soilCompatibility: ["sandy", "loamy", "mixed"],
    co2Absorption: 15,
    waterNeed: "low",
    suitabilityScore: 0.9,
    description: "Deep roots, highly effective in arid terrain and dry soils."
  },
  {
    name: "Pongamia Pinnata",
    suitableFor: ["industrial", "urban"],
    soilCompatibility: ["mixed", "clay", "loamy"],
    co2Absorption: 18,
    waterNeed: "medium",
    suitabilityScore: 1.15,
    description: "Nitrogen-fixing capabilities, ideal for remediating industrial soils."
  },
  {
    name: "Cassia Fistula",
    suitableFor: ["urban", "coastal"],
    soilCompatibility: ["sandy", "mixed", "loamy"],
    co2Absorption: 12,
    waterNeed: "medium",
    suitabilityScore: 0.8,
    description: "Aesthetically pleasing urban street tree with moderate mitigation capacity."
  },
  {
    name: "Bamboo (Dendrocalamus)",
    suitableFor: ["industrial", "rural", "wetland"],
    soilCompatibility: ["clay", "loamy", "mixed"],
    co2Absorption: 27,
    waterNeed: "high",
    suitabilityScore: 1.25,
    description: "Hyper-fast growth equates to rapid carbon sequestration in buffer zones."
  },
  {
    name: "Peepal (Ficus religiosa)",
    suitableFor: ["urban", "rural"],
    soilCompatibility: ["mixed", "loamy", "clay"],
    co2Absorption: 28,
    waterNeed: "medium",
    suitabilityScore: 1.1,
    description: "Releases oxygen even at night, premier choice for dense urban plots."
  }
];

export function getHeuristicSoilType(area: AreaType): SoilType {
  switch (area) {
    case "coastal":
      return "sandy";
    case "wetland":
      return "clay";
    case "urban":
    case "industrial":
      return "mixed";
    case "rural":
    case "dry":
      return "loamy";
    default:
      return "mixed";
  }
}
