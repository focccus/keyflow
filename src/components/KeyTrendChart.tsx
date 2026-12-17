import React, { useMemo, useState } from 'react';
import {
  buildKeyTrendSeries,
  buildSmoothSvgPath,
  formatKeyLabel,
  formatPlayingDuration,
  type KeyStats,
  type KeyTrendPoint,
} from '../engine/keyzen';

export type XAxisMode = 'totalKeys' | 'timePlaying';

interface KeyTrendChartProps {
  char: string;
  stats: KeyStats;
  targetWpm: number;
  title?: string;
  emptyMessage?: string;
  ariaLabel?: string;
  gradientSuffix?: string;
}

export const KeyTrendChart: React.FC<KeyTrendChartProps> = ({
  char,
  stats,
  targetWpm,
  title = 'Speed & Error Rate Over Time',
  emptyMessage,
  ariaLabel,
  gradientSuffix = 'key',
}) => {
  const [xAxisMode, setXAxisMode] = useState<XAxisMode>('totalKeys');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = useMemo(
    () => buildKeyTrendSeries(stats.history, 14),
    [stats.history]
  );

  const totalSamples = stats.history?.length ?? 0;
  const speedGradId = `speedAreaGrad-${gradientSuffix}`;
  const errorGradId = `errorAreaGrad-${gradientSuffix}`;

  if (points.length === 0) {
    const hasLegacyStats = stats.hits + stats.misses > 0;
    return (
      <div
        data-testid="key-trend-empty"
        className="mt-5 border-t border-white/[0.06] pt-4 text-xs text-slate-400"
      >
        {emptyMessage ??
          (hasLegacyStats
            ? `Recorded ${stats.hits + stats.misses} prior attempts for "${formatKeyLabel(
                char
              )}". New keystrokes will populate the speed and error rate timeline.`
            : `No timeline samples recorded for "${formatKeyLabel(
                char
              )}" yet. Type this key on the Trainer to track speed and error rate over time.`)}
      </div>
    );
  }

  const wpmValues = points
    .map((p) => p.wpm)
    .filter((v): v is number => v !== null && v > 0);
  const maxRawWpm = Math.max(
    60,
    targetWpm > 0 ? targetWpm + 10 : 0,
    ...wpmValues
  );
  const maxWpm = Math.ceil(maxRawWpm / 20) * 20;
  const peakWpm = wpmValues.length > 0 ? Math.max(...wpmValues) : 0;
  const totalMisses = points.reduce((s, p) => s + p.misses, 0);
  const avgErrorRate =
    totalSamples > 0 ? Math.round((totalMisses / totalSamples) * 100) : 0;

  // SVG layout bounds
  const W = 720;
  const H = 205;
  const padL = 44;
  const padR = 44;
  const padT = 16;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bottomY = padT + plotH;

  const minTotalKeys = points[0].totalKeys;
  const maxTotalKeys = points[points.length - 1].totalKeys;
  const keySpan = maxTotalKeys - minTotalKeys;

  const minPlayingMs = points[0].playingMs;
  const maxPlayingMs = points[points.length - 1].playingMs;
  const playingSpan = maxPlayingMs - minPlayingMs;
  const sub10s = maxPlayingMs < 10_000;

  const getX = (idx: number): number => {
    if (points.length === 1) return padL + plotW / 2;
    if (xAxisMode === 'timePlaying') {
      if (playingSpan > 0) {
        return padL + ((points[idx].playingMs - minPlayingMs) / playingSpan) * plotW;
      }
      return padL + (idx / (points.length - 1)) * plotW;
    }
    if (keySpan > 0) {
      return padL + ((points[idx].totalKeys - minTotalKeys) / keySpan) * plotW;
    }
    return padL + (idx / (points.length - 1)) * plotW;
  };
  const getWpmY = (wpm: number): number =>
    padT + plotH - (Math.min(maxWpm, Math.max(0, wpm)) / maxWpm) * plotH;
  const getErrY = (err: number): number =>
    padT + plotH - (Math.min(100, Math.max(0, err)) / 100) * plotH;

  const speedPoints = points
    .map((p, idx) =>
      p.wpm !== null ? { x: getX(idx), y: getWpmY(p.wpm), point: p, idx } : null
    )
    .filter(
      (x): x is { x: number; y: number; point: KeyTrendPoint; idx: number } =>
        x !== null
    );

  const errorPoints = points.map((p, idx) => ({
    x: getX(idx),
    y: getErrY(p.errorRate),
    point: p,
    idx,
  }));

  const speedPath =
    speedPoints.length > 1 ? buildSmoothSvgPath(speedPoints, padT, bottomY) : '';

  const speedAreaPath =
    speedPoints.length > 1
      ? `${speedPath} L ${speedPoints[speedPoints.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${speedPoints[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`
      : '';

  const errorLinePath =
    errorPoints.length > 1 ? buildSmoothSvgPath(errorPoints, padT, bottomY) : '';

  const errorAreaPath =
    errorPoints.length > 1
      ? `${errorLinePath} L ${errorPoints[errorPoints.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${errorPoints[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`
      : '';

  const activePoint =
    hoveredIdx !== null && points[hoveredIdx]
      ? points[hoveredIdx]
      : points[points.length - 1];

  const xTicks =
    xAxisMode === 'timePlaying'
      ? points.length === 1
        ? [{ x: getX(0), label: formatPlayingDuration(minPlayingMs, sub10s) }]
        : playingSpan > 0
        ? [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
            x: padL + frac * plotW,
            label: formatPlayingDuration(minPlayingMs + frac * playingSpan, sub10s),
          }))
        : points.map((p, idx) => ({
            x: getX(idx),
            label: formatPlayingDuration(p.playingMs, sub10s),
          }))
      : points.length === 1
      ? [{ x: getX(0), label: `${minTotalKeys}` }]
      : keySpan > 0
      ? [0, 0.25, 0.5, 0.75, 1].map((frac) => ({
          x: padL + frac * plotW,
          label: `${Math.round(minTotalKeys + frac * keySpan)}`,
        }))
      : points.map((p, idx) => ({ x: getX(idx), label: `${p.totalKeys}` }));

  return (
    <div
      data-testid="key-trend-chart"
      data-xaxis={xAxisMode}
      className="mt-5 border-t border-white/[0.06] pt-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            {title}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 font-mono-typing tabular-nums">
            {totalSamples} {totalSamples === 1 ? 'attempt' : 'attempts'} · Peak {peakWpm} WPM · Avg error {avgErrorRate}%
          </p>
        </div>

        <div
          role="group"
          aria-label="X-axis mode"
          className="inline-flex items-center gap-0.5 rounded-md border border-white/10 p-0.5 self-start sm:self-auto"
        >
          {(
            [
              { id: 'totalKeys', label: 'Total Keys' },
              { id: 'timePlaying', label: 'Time Playing' },
            ] as { id: XAxisMode; label: string }[]
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              data-testid={`xaxis-btn-${opt.id}`}
              aria-pressed={xAxisMode === opt.id}
              onClick={() => setXAxisMode(opt.id)}
              className={`rounded px-2.5 py-1 text-xs transition-colors whitespace-nowrap cursor-pointer ${
                xAxisMode === opt.id
                  ? 'bg-white/10 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive readout bar + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-sky-300">
            <span className="h-0.5 w-3.5 bg-sky-400 inline-block" aria-hidden="true" />
            Speed (WPM)
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-300">
            <span className="h-0.5 w-3.5 bg-rose-400 inline-block" aria-hidden="true" />
            Error Rate (%)
          </span>
        </div>

        <div
          data-testid="key-trend-readout"
          className="font-mono-typing tabular-nums text-slate-300"
        >
          {xAxisMode === 'timePlaying'
            ? `Time playing: ${activePoint.playingRangeLabel} (Keys ${activePoint.rangeLabel})`
            : `Total keys: ${activePoint.rangeLabel} (${activePoint.playingRangeLabel})`}{' '}
          ·{' '}
          <span className="text-sky-300">
            {activePoint.wpm !== null ? `${activePoint.wpm} WPM` : '— WPM'}
          </span>{' '}
          ·{' '}
          <span className="text-rose-300">
            {activePoint.errorRate}% err ({activePoint.misses}/{activePoint.attempts})
          </span>
        </div>
      </div>

      {/* SVG Dual-Axis Smooth Chart */}
      <div className="pt-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-48 sm:h-52 overflow-visible select-none"
          role="img"
          aria-label={ariaLabel ?? `Speed and error rate over total keys typed for key ${formatKeyLabel(char)}`}
        >
          <defs>
            <linearGradient id={speedGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id={errorGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#fb7185" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {[0, 0.5, 1].map((frac) => {
            const y = padT + plotH * (1 - frac);
            const wpmTick = Math.round(maxWpm * frac);
            const errTick = Math.round(100 * frac);
            return (
              <g key={frac}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="rgba(148, 163, 184, 0.14)"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-sky-400/80 text-[10px] font-mono-typing"
                >
                  {wpmTick}
                </text>
                <text
                  x={W - padR + 8}
                  y={y + 3.5}
                  textAnchor="start"
                  className="fill-rose-400/80 text-[10px] font-mono-typing"
                >
                  {errTick}%
                </text>
              </g>
            );
          })}

          {/* Target WPM reference line */}
          {targetWpm > 0 && targetWpm <= maxWpm && (
            <g>
              <line
                x1={padL}
                y1={getWpmY(targetWpm)}
                x2={W - padR}
                y2={getWpmY(targetWpm)}
                stroke="rgba(56, 189, 248, 0.45)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={padL + 4}
                y={getWpmY(targetWpm) - 4}
                className="fill-sky-300/75 text-[9px] font-mono-typing"
              >
                Target {targetWpm}
              </text>
            </g>
          )}

          {/* Smooth Error rate area & curve (always shown) */}
          <g>
            {errorAreaPath && <path d={errorAreaPath} fill={`url(#${errorGradId})`} />}
            {errorLinePath && (
              <path
                d={errorLinePath}
                fill="none"
                stroke="#fb7185"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {errorPoints.map((pt) => (
              <circle
                key={`err-pt-${pt.idx}`}
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === pt.idx ? 4.5 : 3}
                fill="#fb7185"
                stroke="#0d1017"
                strokeWidth="1.5"
              />
            ))}
          </g>

          {/* Smooth Speed area & curve (always shown) */}
          <g>
            {speedAreaPath && <path d={speedAreaPath} fill={`url(#${speedGradId})`} />}
            {speedPath && (
              <path
                d={speedPath}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {speedPoints.map((pt) => (
              <circle
                key={`wpm-pt-${pt.idx}`}
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === pt.idx ? 5 : 3.5}
                fill="#38bdf8"
                stroke="#0d1017"
                strokeWidth="1.5"
              />
            ))}
          </g>

          {/* X-axis tick labels */}
          {xTicks.map((tick, i) => (
            <text
              key={`xtick-${i}`}
              x={tick.x}
              y={bottomY + 15}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono-typing"
            >
              {tick.label}
            </text>
          ))}
          <text
            x={padL + plotW / 2}
            y={H - 4}
            textAnchor="middle"
            data-testid="chart-xaxis-label"
            className="fill-slate-400/80 text-[10px]"
          >
            {xAxisMode === 'timePlaying' ? 'Time Playing' : 'Total Keys Typed'}
          </text>

          {/* Interactive vertical hover hitboxes */}
          {points.map((p, idx) => {
            const x = getX(idx);
            const prevX = idx > 0 ? getX(idx - 1) : padL;
            const nextX = idx < points.length - 1 ? getX(idx + 1) : W - padR;
            const leftBound = idx === 0 ? padL : (prevX + x) / 2;
            const rightBound = idx === points.length - 1 ? W - padR : (x + nextX) / 2;

            return (
              <g key={`hit-${idx}`}>
                {hoveredIdx === idx && (
                  <line
                    x1={x}
                    y1={padT}
                    x2={x}
                    y2={bottomY}
                    stroke="rgba(226, 232, 240, 0.35)"
                    strokeWidth="1"
                  />
                )}
                <rect
                  x={leftBound}
                  y={padT}
                  width={Math.max(12, rightBound - leftBound)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
