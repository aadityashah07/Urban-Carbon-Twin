import { LatLng } from "./environmentalLogic";
import { chennaiZones } from "../data/chennaiZones";

// Chennai Land Bounds
export const CHENNAI_BOUNDS = {
  minLat: 12.8,
  maxLat: 13.3,
  minLng: 80.1,
  maxLng: 80.4 // Widened to support Ennore/Industrial coast
};

/**
 * Returns true if the coordinate is within the broader land bounds of Chennai.
 */
export function isValidLandPoint(lat: number, lng: number): boolean {
  return (
    lat >= CHENNAI_BOUNDS.minLat &&
    lat <= CHENNAI_BOUNDS.maxLat &&
    lng >= CHENNAI_BOUNDS.minLng &&
    lng <= CHENNAI_BOUNDS.maxLng
  );
}

/**
 * Finds the nearest known land-based zone from our dataset.
 */
export function getNearestLandPoint(lat: number, lng: number): LatLng {
  let nearestZone = chennaiZones[0];
  let minDistance = Infinity;

  for (const zone of chennaiZones) {
    const dist = Math.sqrt(Math.pow(lat - zone.lat, 2) + Math.pow(lng - zone.lng, 2));
    if (dist < minDistance) {
      minDistance = dist;
      nearestZone = zone;
    }
  }

  return { lat: nearestZone.lat, lng: nearestZone.lng };
}

/**
 * Snaps a coordinate back to land if it's invalid.
 */
export function snapToLand(lat: number, lng: number): LatLng {
  if (isValidLandPoint(lat, lng)) {
    return { lat, lng };
  }
  return getNearestLandPoint(lat, lng);
}

/**
 * Validates if a point is within a safe urban region of an inland or coastal city.
 * Refined to support Industrial Coastal longitudes.
 */
export function isPointInUrbanRegion(lat: number, lng: number, centerLat: number, centerLng: number): boolean {
  const isChennai = Math.abs(centerLat - 13.08) < 0.25;
  
  if (isChennai) {
    // Increased Max Longitude to 80.38 to support Ennore/Industrial coast
    const coastalMaxLng = 80.38; 
    return lat >= 12.8 && lat <= 13.35 && lng >= 80.05 && lng <= coastalMaxLng;
  }
  
  // For other cities, use a wider 0.2-degree radius (approx 20km)
  const latDiff = Math.abs(lat - centerLat);
  const lngDiff = Math.abs(lng - centerLng);
  return latDiff < 0.2 && lngDiff < 0.2;
}
