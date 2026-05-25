// Simple in-memory sensor data store
// In a production environment, this would be replaced with Redis or a database.

export interface SensorData {
  co2: number;
  aqi: number;
  location: string;
  timestamp: number;
}

let latestData: SensorData = {
  co2: 412.5,
  aqi: 72,
  location: "ESP32_STATION_01",
  timestamp: Date.now()
};

export const updateSensorData = (data: Partial<SensorData>) => {
  latestData = {
    ...latestData,
    ...data,
    timestamp: Date.now()
  };
};

export const getLatestSensorData = (): SensorData => {
  return latestData;
};
