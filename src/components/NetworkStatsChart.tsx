import React from "react";

interface HistoryItem {
  time: string;
  value: number;
}

interface ChartProps {
  history: HistoryItem[];
}

export default function NetworkStatsChart({ history }: ChartProps) {
  if (!history || history.length === 0) {
    return (
      <div className="h-44 flex items-center justify-center bg-zinc-900 border border-zinc-800 rounded-lg">
        <span className="text-sm text-zinc-500 font-mono">Telemetry stream initialization...</span>
      </div>
    );
  }

  const values = history.map((h) => h.value);
  const maxVal = Math.max(...values, 2000); // minimum scale peak represents 2 KH/s
  const minVal = Math.min(...values, 0);
  const valRange = maxVal - minVal || 1;

  const width = 500;
  const height = 180;
  const padding = { top: 20, right: 15, bottom: 25, left: 45 };

  // Generate coordinate points
  const points = history.map((item, index) => {
    const x = padding.left + (index / (history.length - 1)) * (width - padding.left - padding.right);
    const y = height - padding.bottom - ((item.value - minVal) / valRange) * (height - padding.top - padding.bottom);
    return { x, y, ...item };
  });

  const pathD = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  // Closed path for the ambient bottom gradient area fill
  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${height - padding.bottom} L ${points[0].x} ${height - padding.bottom} Z`
    : "";

  return (
    <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-4 shadow-inner relative overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-zinc-400 font-medium tracking-wider uppercase font-sans">Remote Node Telemetry Stream</span>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-[10px] text-emerald-400 font-mono tracking-widest">REALTIME FEED</span>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[320px]">
          <defs>
            <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e11d48" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#e11d48" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines (horizontal) */}
          {[0, 0.25, 0.5, 0.75, 1].map((p, i) => {
            const hLineY = padding.top + p * (height - padding.top - padding.bottom);
            const valLabel = Math.round(maxVal - p * valRange);
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  y1={hLineY}
                  x2={width - padding.right}
                  y2={hLineY}
                  stroke="#27272a"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />
                <text
                  x={padding.left - 8}
                  y={hLineY + 4}
                  fill="#71717a"
                  fontSize="9"
                  fontFamily="monospace"
                  textAnchor="end"
                >
                  {valLabel} H/s
                </text>
              </g>
            );
          })}

          {/* Grid lines (vertical) */}
          {points.map((p, i) => (
            <line
              key={i}
              x1={p.x}
              y1={padding.top}
              x2={p.x}
              y2={height - padding.bottom}
              stroke="#27272a"
              strokeWidth="0.5"
            />
          ))}

          {/* Fill Area Gradient */}
          {areaD && <path d={areaD} fill="url(#chartGrad)" />}

          {/* Vector Line Path */}
          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-dash"
            />
          )}

          {/* Plot Data points */}
          {points.map((p, index) => (
            <g key={index} className="group cursor-pointer">
              <circle
                cx={p.x}
                cy={p.y}
                r="3.5"
                fill="#f43f5e"
                stroke="#18181b"
                strokeWidth="1.5"
              />
              <circle
                cx={p.x}
                cy={p.y}
                r="8"
                fill="#f43f5e"
                fillOpacity="0.1"
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              />
            </g>
          ))}

          {/* Time axis labels */}
          {points.map((p, i) => {
            // Label every second or third point to prevent text crowding
            const shouldShowLabel = points.length < 6 || i % 2 === 0 || i === points.length - 1;
            if (!shouldShowLabel) return null;
            return (
              <text
                key={i}
                x={p.x}
                y={height - 8}
                fill="#71717a"
                fontSize="8"
                fontFamily="monospace"
                textAnchor="middle"
              >
                {p.time}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
