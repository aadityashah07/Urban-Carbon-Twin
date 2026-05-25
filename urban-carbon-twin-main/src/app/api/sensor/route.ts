import { NextResponse } from "next/server";
import { updateSensorData, getLatestSensorData } from "@/utils/sensorStore";

// CORS headers — needed so ESP32 HTTP client can reach the API
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// Preflight handler for CORS
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET() {
  const data = getLatestSensorData();
  return NextResponse.json(data, { headers: corsHeaders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate fields
    const co2 = Number(body.co2);
    const aqi = Number(body.aqi);

    if (isNaN(co2) || isNaN(aqi)) {
      return NextResponse.json(
        { success: false, message: "Invalid values: co2 and aqi must be numbers" },
        { status: 400, headers: corsHeaders }
      );
    }

    updateSensorData({
      co2,
      aqi,
      location: typeof body.location === "string" ? body.location : "ESP32_STATION_01",
      timestamp: Date.now(),
    });

    return NextResponse.json(
      { success: true, timestamp: Date.now() },
      { headers: corsHeaders }
    );
  } catch {
    return NextResponse.json(
      { success: false, message: "Server error parsing JSON body" },
      { status: 500, headers: corsHeaders }
    );
  }
}
