import { NextRequest, NextResponse } from "next/server";
import { getAIConfig, setAIConfig } from "@/lib/ai";

export async function GET() {
  const config = getAIConfig();
  return NextResponse.json({
    ...config,
    openrouterApiKey: config.openrouterApiKey ? "••••" + config.openrouterApiKey.slice(-4) : "",
  });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  setAIConfig(body);
  return NextResponse.json({ ok: true });
}
