"use client"

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

const data = [
  { name: "Minggu 1", biologi: 74, fisika: 68, kimia: 71 },
  { name: "Minggu 2", biologi: 77, fisika: 72, kimia: 73 },
  { name: "Minggu 3", biologi: 79, fisika: 70, kimia: 76 },
  { name: "Minggu 4", biologi: 82, fisika: 75, kimia: 78 },
  { name: "Minggu 5", biologi: 84, fisika: 78, kimia: 80 },
  { name: "Minggu 6", biologi: 86, fisika: 81, kimia: 83 },
]

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 shadow-sm">
      <p className="mb-1.5 text-xs font-medium text-[#202938]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center gap-2 text-xs">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-[#737A80] capitalize">{entry.name}</span>
            <span className="ml-auto font-medium text-[#202938]">{entry.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function PerformanceChart() {
  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#202938]">
            Tren Nilai IPA Kelas
          </h2>
          <p className="mt-1 text-sm text-[#737A80]">
            Rata-rata nilai per mata pelajaran (6 minggu terakhir)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#737A80]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#1F994D]" />
            Biologi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#D4820C]" />
            Fisika
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#316DE1]" />
            Kimia
          </span>
        </div>
      </div>

      <div className="mt-6 h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid stroke="#EFE8DD" strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="name"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#737A80", fontSize: 12 }}
              dy={8}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#737A80", fontSize: 12 }}
              domain={[60, 100]}
              width={36}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#E5DCD3" }} />
            <Line
              type="monotone"
              dataKey="biologi"
              name="Biologi"
              stroke="#1F994D"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#1F994D", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="fisika"
              name="Fisika"
              stroke="#D4820C"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#D4820C", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="kimia"
              name="Kimia"
              stroke="#316DE1"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "#316DE1", strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
