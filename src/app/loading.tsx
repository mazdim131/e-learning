import { LoadingSpinner } from "@/components/ui/loading-spinner";

export default function Loading() {
  return (
    <div className="min-h-dvh bg-[#F7F2E9] flex items-center justify-center">
      <LoadingSpinner label="Memuat halaman..." />
    </div>
  );
}
