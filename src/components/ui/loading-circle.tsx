import { cn } from "@/lib/utils";

type LoadingCircleProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
  trackClassName?: string;
  label?: string;
};

export function LoadingCircle({
  size = 28,
  strokeWidth = 3,
  className,
  trackClassName,
  label,
}: LoadingCircleProps) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;

  return (
    <span className={cn("inline-flex items-center gap-2", className)} role="status" aria-live="polite">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="animate-spin"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={cn("opacity-20", trackClassName)}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * 0.72}
        />
      </svg>
      {label ? <span className="text-sm text-[#6B7280]">{label}</span> : null}
      <span className="sr-only">{label ?? "Memuat..."}</span>
    </span>
  );
}
