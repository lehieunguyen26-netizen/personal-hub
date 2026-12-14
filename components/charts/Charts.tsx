'use client';

import React from 'react';

export const CHART_COLORS = ['#829A91', '#C6A66B', '#78634B', '#B5523B', '#5F7A70', '#A98C52', '#B8CCC2', '#8C7B64'];

function niceMax(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

interface BarProps {
  labels: string[];
  series: { name: string; color: string; values: number[] }[];
  height?: number;
  format?: (n: number) => string;
  goal?: number;
  /** hiển thị nhãn trục X thưa hơn khi có nhiều cột */
  labelEvery?: number;
}

export function BarChart({ labels, series, height = 200, format = (n) => String(n), goal, labelEvery = 1 }: BarProps) {
  const W = 640, H = height, padL = 44, padR = 8, padT = 12, padB = 24;
  const max = niceMax(Math.max(1, goal || 0, ...series.flatMap((s) => s.values)));
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const groupW = innerW / Math.max(1, labels.length);
  const barW = Math.max(2, Math.min(26, (groupW * 0.72) / series.length));
  const y = (v: number) => padT + innerH - (v / max) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ cột">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={padL} x2={W - padR} y1={y(max * t)} y2={y(max * t)} stroke="#C6A66B" strokeOpacity={0.3} strokeDasharray={t === 0 ? undefined : '3 4'} />
          <text x={padL - 6} y={y(max * t) + 3} textAnchor="end" fontSize="10" fill="#78634B" fillOpacity={0.7}>{format(max * t)}</text>
        </g>
      ))}
      {goal ? (
        <g>
          <line x1={padL} x2={W - padR} y1={y(goal)} y2={y(goal)} stroke="#B5523B" strokeOpacity={0.7} strokeDasharray="6 4" />
          <text x={W - padR} y={y(goal) - 3} textAnchor="end" fontSize="10" fill="#B5523B">Mục tiêu {format(goal)}</text>
        </g>
      ) : null}
      {labels.map((lb, i) => {
        const gx = padL + i * groupW + (groupW - barW * series.length) / 2;
        return (
          <g key={i}>
            {series.map((s, j) => {
              const v = s.values[i] || 0;
              const h = Math.max(0, innerH - (y(v) - padT));
              return (
                <rect key={s.name} x={gx + j * barW} y={y(v)} width={barW - 1} height={h} rx={2} fill={s.color} fillOpacity={0.9}>
                  <title>{`${lb} · ${s.name}: ${format(v)}`}</title>
                </rect>
              );
            })}
            {i % labelEvery === 0 && (
              <text x={padL + i * groupW + groupW / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#78634B" fillOpacity={0.75}>{lb}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

interface LineProps {
  labels: string[];
  values: (number | null)[];
  color?: string;
  height?: number;
  format?: (n: number) => string;
  labelEvery?: number;
  goal?: number;
}

export function LineChart({ labels, values, color = '#829A91', height = 180, format = (n) => String(n), labelEvery = 1, goal }: LineProps) {
  const W = 640, H = height, padL = 44, padR = 12, padT = 12, padB = 24;
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length === 0) return <p className="py-8 text-center text-sm text-wood/55">Chưa có dữ liệu để vẽ biểu đồ.</p>;
  let lo = Math.min(...nums, goal ?? Infinity), hi = Math.max(...nums, goal ?? -Infinity);
  if (lo === hi) { lo -= 1; hi += 1; }
  const pad = (hi - lo) * 0.15;
  lo -= pad; hi += pad;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const x = (i: number) => padL + (labels.length <= 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
  const y = (v: number) => padT + innerH - ((v - lo) / (hi - lo)) * innerH;

  let d = '';
  let pen = false;
  values.forEach((v, i) => {
    if (v === null) { pen = false; return; }
    d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
    pen = true;
  });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ đường">
      {[0, 0.5, 1].map((t) => {
        const v = lo + (hi - lo) * t;
        return (
          <g key={t}>
            <line x1={padL} x2={W - padR} y1={y(v)} y2={y(v)} stroke="#C6A66B" strokeOpacity={0.3} strokeDasharray="3 4" />
            <text x={padL - 6} y={y(v) + 3} textAnchor="end" fontSize="10" fill="#78634B" fillOpacity={0.7}>{format(Math.round(v * 10) / 10)}</text>
          </g>
        );
      })}
      {goal ? <line x1={padL} x2={W - padR} y1={y(goal)} y2={y(goal)} stroke="#B5523B" strokeOpacity={0.7} strokeDasharray="6 4" /> : null}
      <path d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) =>
        v === null ? null : (
          <circle key={i} cx={x(i)} cy={y(v)} r={3.2} fill="#F5F0E6" stroke={color} strokeWidth={2}>
            <title>{`${labels[i]}: ${format(v)}`}</title>
          </circle>
        )
      )}
      {labels.map((lb, i) =>
        i % labelEvery === 0 ? (
          <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#78634B" fillOpacity={0.75}>{lb}</text>
        ) : null
      )}
    </svg>
  );
}

export function Donut({ segments, size = 160, centerLabel, centerValue }: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 54, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg viewBox="0 0 140 140" width={size} height={size} role="img" aria-label="Biểu đồ tròn cơ cấu">
      <circle cx="70" cy="70" r={r} fill="none" stroke="#E8D9B8" strokeWidth="18" />
      {total > 0 &&
        segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={i}
              cx="70" cy="70" r={r} fill="none" stroke={s.color} strokeWidth="18"
              strokeDasharray={`${Math.max(0, len - 1.5)} ${c - Math.max(0, len - 1.5)}`}
              strokeDashoffset={-acc}
              transform="rotate(-90 70 70)"
            >
              <title>{`${s.label}: ${Math.round((s.value / total) * 100)}%`}</title>
            </circle>
          );
          acc += len;
          return el;
        })}
      {centerValue && (
        <text x="70" y="68" textAnchor="middle" fontSize="13" fontWeight="700" fill="#78634B">{centerValue}</text>
      )}
      {centerLabel && (
        <text x="70" y="83" textAnchor="middle" fontSize="8.5" fill="#78634B" fillOpacity={0.7}>{centerLabel}</text>
      )}
    </svg>
  );
}
