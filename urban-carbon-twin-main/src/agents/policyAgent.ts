export type AgentStatus = "CRITICAL" | "WARNING" | "NORMAL";

export interface AgentInput {
  co2: number;
  aqi: number;
  windDirection: number;
  location: string;
  congestionLevel?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  activeTab?: string;
}

export interface AgentOutput {
  status: AgentStatus;
  actions: string[];
  message: string;
}

const CATEGORY_MAP: Record<string, string[]> = {
  wind: ["sensor", "monitoring", "wind", "plume", "telemetry", "identify primary pollution source"],
  afforestation: ["afforestation", "tree", "plantation", "proposal", "ecological fit"],
  ev: ["EV", "subsidies", "charging"],
  transit: ["traffic", "congestion", "idling", "routing", "algorithms"],
  capture: ["capture", "DAC", "units"]
};

export function evaluatePolicy(input: AgentInput): AgentOutput {
  const { co2, aqi, windDirection, location, congestionLevel = "LOW", activeTab } = input;
  
  let status: AgentStatus = "NORMAL";
  let rawActions: string[] = [];
  let message = "";

  if (co2 > 1200 || aqi > 150 || congestionLevel === "CRITICAL") {
    status = "CRITICAL";
    rawActions = [
      `Identify primary pollution source in ${location}`,
      "Deploy air capture units",
      "Accelerate EV adoption in this sector",
      "Optimize traffic signals for reduced idling",
      "Recommend afforestation in active pollution path"
    ];
    if (windDirection !== undefined) {
      rawActions.push(`Place units in downwind zones (${windDirection}°)`);
    }
    message = `CRITICAL LEVEL at ${location}: ${co2 > 1200 ? "Severe CO₂ saturation detected. MANDATORY Air Capture triggered." : "Parameters exceed safe bounds."} Implementing autonomous mitigation stack.`;
  } else if ((co2 > 800 && co2 <= 1200) || (aqi > 50 && aqi <= 150) || congestionLevel === "HIGH" || congestionLevel === "MEDIUM") {
    status = "WARNING";
    rawActions = [
      "Initiate continuous atmospheric monitoring",
      "Draft local afforestation proposal",
      "Increase EV subsidies for local clusters",
      "Activate cloud-based traffic routing algorithms",
      "Issue advisory for voluntary traffic reduction"
    ];
    message = `WARNING at ${location}: ${congestionLevel === "HIGH" ? "Traffic volume high." : "Elevated parameters."} Preventative EV + Path monitoring recommended for stabilization.`;
  } else {
    status = "NORMAL";
    rawActions = [
      "Maintain telemetry monitoring",
      "Log baseline environmental metrics"
    ];
    message = `Environment stable at ${location}. All parameters within normal ranges. No immediate intervention required.`;
  }

  // Filter actions based on activeTab
  let filteredActions = rawActions;
  if (activeTab && CATEGORY_MAP[activeTab]) {
    const categories = CATEGORY_MAP[activeTab];
    filteredActions = rawActions.filter(action => 
      categories.some(keyword => action.toLowerCase().includes(keyword))
    );
  }

  // Default fallback if no match
  if (filteredActions.length === 0) {
    filteredActions = [status === "CRITICAL" ? "High alert issued" : "Regular monitoring active"];
  }

  return {
    status,
    actions: filteredActions,
    message
  };
}
