export interface WindVector {
  speed: number;
  direction: number; // meteorological: 0=North, 90=East
}

export interface Coordinate {
  lat: number;
  lng: number;
}

export interface PlumePoint extends Coordinate {
  intensity: number;
  radius: number;
}

export function calculatePollutionPlume(
  source: Coordinate, 
  emissionRate: number, 
  wind: WindVector, 
  timeSteps: number = 10
): PlumePoint[] {
  const plume: PlumePoint[] = [];
  
  // Convert meteorological wind direction (where it blows FROM) to where it blows TO
  const travelDirection = (wind.direction + 180) % 360;
  const rad = travelDirection * (Math.PI / 180);
  
  // On a map, +lat is North, -lat is South, +lng is East, -lng is West.
  // travelDirection 0 (North) -> dy = 1, dx = 0 (using math angles where 0 is North)
  // Wait, standard angle: 0 North, 90 East.
  // math: sin(0)=0 (dx), cos(0)=1 (dy).
  // sin(90)=1 (dx), cos(90)=0 (dy).
  // This nicely matches lng (dx) and lat (dy).
  const dx = Math.sin(rad);
  const dy = Math.cos(rad);
  
  // Scale based on wind speed
  const stepSize = 0.002 * wind.speed; // degrees per step (~200m per step at 1m/s)
  
  let currentIntensity = emissionRate;
  
  for (let i = 0; i < timeSteps; i++) {
    // Dispersion factor
    currentIntensity = currentIntensity * 0.85; 
    const radius = 10 + (i * 5); // expands over time
    
    plume.push({
      lat: source.lat + (dy * stepSize * i),
      lng: source.lng + (dx * stepSize * i),
      intensity: currentIntensity,
      radius
    });
  }
  
  return plume;
}

export interface SensorRecommendation extends Coordinate {
  id: string;
  reason: string;
  confidence: number;
}

export function suggestSensorPlacements(
  pointsOfInterest: Coordinate[], 
  wind: WindVector
): SensorRecommendation[] {
  const recommendations: SensorRecommendation[] = [];
  
  const travelDirection = (wind.direction + 180) % 360;
  const rad = travelDirection * (Math.PI / 180);
  const dx = Math.sin(rad);
  const dy = Math.cos(rad);
  
  // Optimal placement is downwind of the source
  const placementDistanceDownwind = 0.015; 
  
  pointsOfInterest.forEach((poi, index) => {
    recommendations.push({
      id: `sensor-rec-${index + 1}`,
      lat: poi.lat + (dy * placementDistanceDownwind),
      lng: poi.lng + (dx * placementDistanceDownwind),
      reason: `Downwind alignment optimal for prevailing ${wind.direction}° wind.`,
      confidence: Math.min(60 + wind.speed * 4, 98) // Higher wind = higher confidence in downwind direction
    });
  });
  
  return recommendations;
}
