import { NextResponse } from "next/server";
import { getMonitoringData } from "@/app/guru/dashboard/monitoring-data";

export async function GET() {
  try {
    const data = await getMonitoringData();
    return NextResponse.json({ ok: true, data });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "Gagal memuat monitoring" }, { status: 500 });
  }
}
