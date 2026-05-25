export type Zone = {
  name: string;
  lat: number;
  lng: number;
  level: "high" | "medium" | "low";
  baseEmission: number;
  type: "industrial" | "commercial" | "residential" | "mixed";
  description?: string;
};

export const chennaiZones: Zone[] = [
  // 🔴 HIGH (Industrial + Heavy Traffic)
  { name: "Ennore Industrial Hub", lat: 13.2143, lng: 80.3203, level: "high", baseEmission: 160, type: "industrial", description: "Primary industrial emission cluster with heavy thermal load." },
  { name: "Manali Petro-Complex", lat: 13.1655, lng: 80.2580, level: "high", baseEmission: 155, type: "industrial", description: "Petrochemical refining and storage hotspot." },
  { name: "Ambattur Industrial Estate", lat: 13.1143, lng: 80.1548, level: "high", baseEmission: 150, type: "industrial", description: "Manufacturing and light industrial deployment zone." },
  { name: "Guindy Macro-Cluster", lat: 13.0067, lng: 80.2206, level: "high", baseEmission: 145, type: "mixed", description: "Mixed industrial-commercial transit bottleneck." },
  { name: "Koyambedu Logistics Terminal", lat: 13.0732, lng: 80.1943, level: "high", baseEmission: 140, type: "commercial", description: "Critical freight and public transport interchange." },
  { name: "T. Nagar Smart Commerce", lat: 13.0418, lng: 80.2341, level: "high", baseEmission: 138, type: "commercial", description: "High-density retail and vehicle emission zone." },
  { name: "Central Railway Corridor", lat: 13.0827, lng: 80.2757, level: "high", baseEmission: 130, type: "mixed", description: "Intermodal transit node with high particulate concentration." },
  
  // 🟠 MEDIUM (Urban + Traffic)
  { name: "Anna Nagar Urban Core", lat: 13.0850, lng: 80.2101, level: "medium", baseEmission: 105, type: "residential", description: "Planned residential zone with moderate traffic flow." },
  { name: "Velachery Junction", lat: 12.9750, lng: 80.2209, level: "medium", baseEmission: 115, type: "mixed", description: "Rapidly growing urban node with expanding EV requirements." },
  { name: "Sholinganallur Tech Corridor", lat: 12.9010, lng: 80.2279, level: "medium", baseEmission: 118, type: "commercial", description: "IT corridor with peak-hour congestion peaks." },
  { name: "Saidapet Transit Node", lat: 13.0237, lng: 80.2281, level: "medium", baseEmission: 104, type: "residential", description: "Densely populated residential-commercial hybrid." },
  { name: "Nungambakkam Business District", lat: 13.0604, lng: 80.2496, level: "medium", baseEmission: 110, type: "commercial", description: "Central business district with stable emission profiles." },

  // 🟢 LOW (Green + Coastal + Eco Zones)
  { name: "Adyar Ecological Park", lat: 13.0067, lng: 80.2575, level: "low", baseEmission: 75, type: "residential", description: "Sensitive eco-zone with high afforestation potential." },
  { name: "Besant Nagar Coastline", lat: 13.0003, lng: 80.2667, level: "low", baseEmission: 65, type: "residential", description: "Coastal region with high wind dispersion efficacy." },
  { name: "IIT Madras Green Belt", lat: 12.9916, lng: 80.2337, level: "low", baseEmission: 40, type: "residential", description: "Dense urban forest area with low carbon footprint." },
  { name: "Guindy National Reserve", lat: 13.0022, lng: 80.2290, level: "low", baseEmission: 30, type: "residential", description: "Protected ecological zone serving as a city lung." }
];