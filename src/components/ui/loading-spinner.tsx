import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function LoadingSpinner({ label = "Memuat...", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-3 text-sm text-[#6B7280]", className)}>
      <LoaderCircle className="size-5 animate-spin text-[#1B6463]" />
      <span>{label}</span>
    </div>
  );
}
