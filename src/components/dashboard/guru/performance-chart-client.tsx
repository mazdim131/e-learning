"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type PerformancePoint = {
  name: string;
  fullName: string;
  nilai: number;
  submit: number;
};

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; payload?: PerformancePoint }>;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload;
  return (
    <div className="rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 shadow-sm">
      <p className="mb-1.5 text-xs font-medium text-[#202938]">{p?.fullName ?? "-"}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center gap-2 text-xs">
            <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span className="text-[#737A80]">{entry.name === "nilai" ? "Rata-rata nilai" : "Jumlah submit"}</span>
            <span className="ml-auto font-medium text-[#202938]">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PerformanceChartClient({ data }: { data: PerformancePoint[] }) {
  return (
    <div className="mt-6 h-[240px] w-full sm:h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#EFE8DD" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "#737A80", fontSize: 12 }} dy={8} interval={0} />
          <YAxis tickLine={false} axisLine={false} tick={{ fill: "#737A80", fontSize: 12 }} width={32} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#E5DCD3" }} />
          <Line type="monotone" dataKey="nilai" name="nilai" stroke="#1F994D" strokeWidth={2.5} dot={{ r: 3, fill: "#1F994D", strokeWidth: 0 }} activeDot={{ r: 5 }} />
          <Line type="monotone" dataKey="submit" name="submit" stroke="#316DE1" strokeWidth={2.5} dot={{ r: 3, fill: "#316DE1", strokeWidth: 0 }} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
