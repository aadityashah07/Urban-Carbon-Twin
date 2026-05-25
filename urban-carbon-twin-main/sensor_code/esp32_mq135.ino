/*
  ============================================================
  Urban Carbon Twin — ESP32 + MQ135 Sensor Node
  ============================================================

  SETUP INSTRUCTIONS:
  1. Install the required libraries in Arduino IDE:
     - "WiFi" (built-in for ESP32)
     - "HTTPClient" (built-in for ESP32)
     - "ArduinoJson" by Benoit Blanchon (install via Library Manager)

  2. Find your PC's local IP address:
     - Windows: open CMD → type "ipconfig" → look for IPv4 Address (e.g.,
  192.168.1.15)
     - macOS/Linux: type "ifconfig" → look for inet address

  3. Replace the placeholders below:
     - YOUR_WIFI_SSID     → your WiFi network name
     - YOUR_WIFI_PASSWORD → your WiFi password
     - YOUR_PC_LOCAL_IP  → your PC's local IP (NOT "localhost")

  4. Make sure your PC's firewall allows port 3000.
     Windows: Settings → Windows Defender Firewall → Advanced Settings
              → Inbound Rules → New Rule → Port 3000 → Allow

  5. Upload to ESP32 and open Serial Monitor at 115200 baud.
  ============================================================
*/

#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <math.h>

// ─── WiFi Configuration ────────────────────────────────────────
const char *WIFI_SSID = "Hackathon";
const char *WIFI_PASSWORD = "Hack@2025";

// ─── API Configuration ─────────────────────────────────────────
// ⚠️ IMPORTANT: Use your PC's LOCAL IP, NOT "localhost"
// Find it with: ipconfig (Windows) or ifconfig (Mac/Linux)
const char *SERVER_IP = "192.168.20.152"; // <-- Replace with your PC's IP
const int SERVER_PORT = 3000;
const char *ENDPOINT = "/api/sensor";

// ─── Sensor Configuration ──────────────────────────────────────
const int MQ135_PIN = 34;          // Analog pin connected to MQ135 AOUT
const int SEND_INTERVAL_MS = 5000; // Send data every 5 seconds

// ─── MQ135 Calibration ─────────────────────────────────────────
// These values depend on your specific MQ135 module.
// You can calibrate in clean air first (should read ~400 PPM CO2).
const float RL_VALUE = 10.0; // Load resistance on board (kΩ)
const float RO_CLEAN =
    76.63; // Sensor resistance in clean air (calibrate this!)
const float PARA_CO2 = 116.60; // CO2 curve parameter A
const float PARB_CO2 = -2.769; // CO2 curve parameter B

// ─── Helper: Convert raw ADC → resistance ratio → CO₂ PPM ─────
float getRatio(int rawADC) {
  float sensorVoltage = (rawADC / 4095.0) * 3.3;
  float rs = ((3.3 - sensorVoltage) / sensorVoltage) * RL_VALUE;
  return rs / RO_CLEAN;
}

float getCO2PPM(float ratio) { return PARA_CO2 * pow(ratio, PARB_CO2); }

// ─── Helper: Derive simplified AQI from CO₂ PPM ────────────────
int getAQI(float co2ppm) {
  if (co2ppm <= 400)
    return 10;
  if (co2ppm <= 600)
    return (int)((co2ppm - 400) * 0.25 + 10); // 10–60
  if (co2ppm <= 1000)
    return (int)((co2ppm - 600) * 0.10 + 60); // 60–100
  if (co2ppm <= 2000)
    return (int)((co2ppm - 1000) * 0.10 + 100); // 100–200
  return 300;
}

// ─── Helper: Connect to WiFi ────────────────────────────────────
void connectWiFi() {
  Serial.print("Connecting to WiFi: ");
  Serial.println(WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println();
  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("✅ WiFi Connected! IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("❌ WiFi FAILED. Check SSID/password. Restarting...");
    delay(3000);
    ESP.restart();
  }
}

// ─── Helper: POST data to Next.js API ──────────────────────────
bool postSensorData(float co2, int aqi) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️  WiFi disconnected. Reconnecting...");
    connectWiFi();
  }

  HTTPClient http;
  char url[100];
  snprintf(url, sizeof(url), "http://%s:%d%s", SERVER_IP, SERVER_PORT,
           ENDPOINT);

  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(5000); // 5 second timeout

  // Build JSON body
  StaticJsonDocument<128> doc;
  doc["co2"] = round(co2 * 10) / 10.0; // 1 decimal place
  doc["aqi"] = aqi;
  doc["location"] = "ESP32_STATION_01";

  String requestBody;
  serializeJson(doc, requestBody);

  Serial.println("📡 Sending: " + requestBody);

  int httpCode = http.POST(requestBody);
  bool success = false;

  if (httpCode == 200) {
    String response = http.getString();
    Serial.println("✅ API responded: " + response);
    success = true;
  } else {
    Serial.printf("❌ HTTP Error: %d\n", httpCode);
    Serial.println("   → Check SERVER_IP, firewall on port 3000, and WiFi.");
  }

  http.end();
  return success;
}

// ─── Setup ─────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== Urban Carbon Twin — ESP32 Sensor Node ===");

  // MQ135 warmup (recommended: 20–60 seconds for accurate readings)
  Serial.println("⏳ Waiting for MQ135 warmup (10s)...");
  for (int i = 10; i > 0; i--) {
    Serial.printf("   %d seconds...\n", i);
    delay(1000);
  }

  connectWiFi();
}

// ─── Main Loop ─────────────────────────────────────────────────
void loop() {
  // Read sensor
  int rawADC = analogRead(MQ135_PIN);
  float ratio = getRatio(rawADC);
  float co2ppm = getCO2PPM(ratio);
  int aqi = getAQI(co2ppm);

  // Clamp to sensible range
  co2ppm = constrain(co2ppm, 300.0, 5000.0);
  aqi = constrain(aqi, 0, 500);

  Serial.printf("\n📊 Raw ADC: %d | CO₂: %.1f PPM | AQI: %d\n", rawADC, co2ppm,
                aqi);

  // Send to API
  postSensorData(co2ppm, aqi);

  delay(SEND_INTERVAL_MS);
}
