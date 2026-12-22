import { loadSpeedGraderData } from "@/server/ennis";
import SpeedGraderClient from "./speed-grader-client";

export const instant = false;

export default async function TesEnnisPage({
  searchParams,
}: {
  searchParams: Promise<{ moduleId?: string }>;
}) {
  const sp = await searchParams;
  let data;
  let error: string | null = null;
  try {
    data = await loadSpeedGraderData(sp.moduleId);
  } catch {
    error = "Gagal memuat data SpeedGrader. Pastikan database terhubung dan tabel assessment tersedia.";
    data = {
      indicators: [],
      students: [],
      pretestAssessmentId: null,
      posttestAssessmentId: null,
      moduleTitle: null,
      scores: {},
      answers: {},
    };
  }

  return <SpeedGraderClient initialData={data} loadError={error} />;
}
