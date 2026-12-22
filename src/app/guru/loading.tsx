import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function Loading() {
  return (
    <div className="min-h-dvh bg-[#FAF8F4] flex items-center justify-center">
      <LoadingSpinner label="Memuat..." />
    </div>
  );
}
