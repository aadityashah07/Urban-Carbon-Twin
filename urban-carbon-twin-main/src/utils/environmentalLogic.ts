import { snapToLand } from "./mapUtils";

export type LatLng = { lat: number; lng: number };

// Helper to convert degrees to radians
const toRad = (value: number) => (value * Math.PI) / 180;
// Helper to convert radians to degrees
const toDeg = (value: number) => (value * 180) / Math.PI;

/**
 * Given a starting coordinate, a bearing (in degrees), and distance (in km),
 * calculate the destination coordinate.
 */
export function calculateDestinationPoint(
  start: LatLng,
  distanceKm: number,
  bearingDeg: number
): LatLng {
  const R = 6371; // Earth radius in km
  const lat1 = toRad(start.lat);
  const lon1 = toRad(start.lng);
  const brng = toRad(bearingDeg);

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(distanceKm / R) +
      Math.cos(lat1) * Math.sin(distanceKm / R) * Math.cos(brng)
  );

  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(brng) * Math.sin(distanceKm / R) * Math.cos(lat1),
      Math.cos(distanceKm / R) - Math.sin(lat1) * Math.sin(lat2)
    );

  return { lat: toDeg(lat2), lng: toDeg(lon2) };
}

/**
 * Predicts a "plume path" for pollution carried by the wind.
 * The path is a series of LatLng coordinates.
 * We add a slight curve effect for visual appeal or simulated Coriolis/terrain effects.
 */
export function predictPollutionPath(
  source: LatLng,
  windSpeedMs: number, // m/s
  windDirectionDeg: number, // Meteorological wind direction (where wind blows FROM)
  timeHours: number = 2 // How far ahead to predict
): LatLng[] {
  const path: LatLng[] = [source];
  
  // Wind direction is where it blows FROM. So we want to travel TOWARD (direction + 180) % 360
  const travelBearing = (windDirectionDeg + 180) % 360;
  
  // Convert m/s to km/h to see how far pollution travels in 1 hour
  const speedKmh = windSpeedMs * 3.6; 
  const totalDistance = speedKmh * timeHours;

  const pointsCount = 10;
  const stepDistance = totalDistance / pointsCount;

  let currentPos = source;
  let currentBearing = travelBearing;

  for (let i = 1; i <= pointsCount; i++) {
    // Add slight random drift/curve to the bearing to make it look like a natural plume
    currentBearing += (Math.random() - 0.5) * 5; 
    
    let nextPos = calculateDestinationPoint(currentPos, stepDistance, currentBearing);
    
    // 🔥 LAND GUARD: Ensure plume path doesn't drift into the sea
    const snapped = snapToLand(nextPos.lat, nextPos.lng);
    currentPos = snapped;
    path.push(currentPos);
  }

  return path;
}

/**
 * Recommends optimal sensor placements based on pollution paths.
 * Suggests points at various distances along the downwind path.
 */
export function recommendSensorPlacements(pollutionPath: LatLng[]): LatLng[] {
  if (pollutionPath.length < 5) return [];

  // Suggest placing a sensor near the source (e.g. index 2), 
  // mid-distance (e.g. index 5), and far warning zone (e.g. index 8)
  const sensors = [
    pollutionPath[Math.floor(pollutionPath.length * 0.2)],
    pollutionPath[Math.floor(pollutionPath.length * 0.5)],
    pollutionPath[Math.floor(pollutionPath.length * 0.8)]
  ];

  // Force land-bound validation on recommendations
  return sensors.map(s => snapToLand(s.lat, s.lng));
}

/**
 * Recommends a tree planting zone along the pollution path.
 * We offset it slightly from the path center-line to act as a buffer.
 */
export function recommendAfforestationZone(pollutionPath: LatLng[]): { center: LatLng, radiusKm: number } {
  // Recommend planting mid-way down the pollution path
  const midPoint = pollutionPath[Math.floor(pollutionPath.length * 0.4)];
  return {
    center: snapToLand(midPoint.lat, midPoint.lng),
    radiusKm: 2.5 // 2.5km planting radius buffer
  };
}
