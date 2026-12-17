import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  buildBestWpmSeries,
  buildSmoothSvgPath,
  computeKeyWpm,
  formatKeyLabel,
  formatPlayingDuration,
  type BestWpmPoint,
  type KeyzenProgressState,
  type KeyzenSettings,
} from '../engine/keyzen';
import type { XAxisMode } from './KeyTrendChart';

interface BestWpmChartProps {
  progress: KeyzenProgressState;
  settings: KeyzenSettings;
  onClose: () => void;
}

export const BestWpmChart: React.FC<BestWpmChartProps> = ({
  progress,
  settings,
  onClose,
}) => {
  const [xAxisMode, setXAxisMode] = useState<XAxisMode>('totalKeys');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const points = useMemo(
    () => buildBestWpmSeries(progress, 16),
    [progress]
  );

  const fastestKey = useMemo(() => {
    let best: { ch: string; wpm: number } | null = null;
    for (const st of Object.values(progress.keyStats)) {
      if (st.latencySamples === 0) continue;
      const wpm = computeKeyWpm(st);
      if (!best || wpm > best.wpm) {
        best = { ch: st.char, wpm };
      }
    }
    return best;
  }, [progress.keyStats]);

  const peakRollingWpm = useMemo(() => {
    if (points.length === 0) return 0;
    return Math.max(...points.map((p) => Math.max(p.bestWpm, p.peakBurstWpm)));
  }, [points]);

  const totalKeysCount = progress.totalCorrect + progress.totalErrors;

  if (points.length === 0) {
    return (
      <div
        data-testid="subcategory-trend-chart"
        data-subcategory="wpm"
        className="border-y border-white/[0.07] py-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            Best WPM Over Practice
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close subcategory details"
            className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          No typing speed samples recorded yet. Type on the Trainer to measure your Best WPM separately over Total Keys and Time Playing.
        </p>
      </div>
    );
  }

  const maxRawWpm = Math.max(
    60,
    progress.bestSessionWpm,
    settings.targetWpm > 0 ? settings.targetWpm + 10 : 0,
    ...points.map((p) => Math.max(p.bestWpm, p.rollingWpm))
  );
  const maxWpm = Math.ceil(maxRawWpm / 20) * 20;

  const W = 720;
  const H = 205;
  const padL = 44;
  const padR = 24;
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

  const getY = (wpm: number): number =>
    padT + plotH - (Math.min(maxWpm, Math.max(0, wpm)) / maxWpm) * plotH;

  const bestPts = points.map((p, idx) => ({
    x: getX(idx),
    y: getY(p.bestWpm),
    point: p,
    idx,
  }));

  const rollingPts = points
    .map((p, idx) =>
      p.rollingWpm > 0
        ? { x: getX(idx), y: getY(p.rollingWpm), point: p, idx }
        : null
    )
    .filter(
      (item): item is { x: number; y: number; point: BestWpmPoint; idx: number } =>
        item !== null
    );

  const bestPath =
    bestPts.length > 1 ? buildSmoothSvgPath(bestPts, padT, bottomY) : '';
  const bestAreaPath =
    bestPts.length > 1
      ? `${bestPath} L ${bestPts[bestPts.length - 1].x.toFixed(1)} ${bottomY.toFixed(1)} L ${bestPts[0].x.toFixed(1)} ${bottomY.toFixed(1)} Z`
      : '';
  const rollingPath =
    rollingPts.length > 1 ? buildSmoothSvgPath(rollingPts, padT, bottomY) : '';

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
      data-testid="subcategory-trend-chart"
      data-subcategory="wpm"
      data-xaxis={xAxisMode}
      className="border-y border-white/[0.07] py-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-white">
              Best WPM Over Practice
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close subcategory details"
              className="lg:hidden p-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-400 font-mono-typing tabular-nums">
            {totalKeysCount} total keys typed · Measured separately from error rate
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div className="grid grid-cols-3 gap-5">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Best Session
              </div>
              <div
                data-testid="bestwpm-session"
                className="mt-0.5 text-base font-bold text-amber-300 font-mono-typing tabular-nums"
              >
                {progress.bestSessionWpm} WPM
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Peak Rolling
              </div>
              <div
                data-testid="bestwpm-peak-rolling"
                className="mt-0.5 text-base font-bold text-sky-300 font-mono-typing tabular-nums"
              >
                {peakRollingWpm} WPM
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Fastest Key
              </div>
              <div
                data-testid="bestwpm-fastest-key"
                className="mt-0.5 text-base font-bold text-slate-200 font-mono-typing tabular-nums"
              >
                {fastestKey ? `${formatKeyLabel(fastestKey.ch)} · ${fastestKey.wpm}` : '—'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close subcategory details"
            className="hidden lg:inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      <div className="mt-5 border-t border-white/[0.06] pt-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Running Best WPM &amp; 5-Key Rolling Speed
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-typing tabular-nums">
              Current peak: {points[points.length - 1].bestWpm} WPM
            </p>
          </div>

          <div
            role="group"
            aria-label="Best WPM X-axis mode"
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
                data-testid={`bestwpm-xaxis-btn-${opt.id}`}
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

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <span className="h-0.5 w-3.5 bg-amber-400 inline-block" aria-hidden="true" />
              Best WPM
            </span>
            <span className="inline-flex items-center gap-1.5 text-sky-300">
              <span className="h-0.5 w-3.5 bg-sky-400 inline-block" aria-hidden="true" />
              5-Key Rolling WPM
            </span>
          </div>

          <div
            data-testid="bestwpm-readout"
            className="font-mono-typing tabular-nums text-slate-300"
          >
            {xAxisMode === 'timePlaying'
              ? `Time playing: ${activePoint.playingRangeLabel} (Keys ${activePoint.rangeLabel})`
              : `Total keys: ${activePoint.rangeLabel} (${activePoint.playingRangeLabel})`}{' '}
            ·{' '}
            <span className="text-amber-300 font-semibold">
              Best {activePoint.bestWpm} WPM
            </span>{' '}
            ·{' '}
            <span className="text-sky-300">
              Rolling {activePoint.rollingWpm > 0 ? `${activePoint.rollingWpm} WPM` : '—'}
            </span>
          </div>
        </div>

        <div className="pt-1">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-48 sm:h-52 overflow-visible select-none"
            role="img"
            aria-label="Best WPM over total keys typed and time playing"
          >
            <defs>
              <linearGradient id="bestWpmAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const wpmTick = Math.round(maxWpm * frac);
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
                    className="fill-amber-300/80 text-[10px] font-mono-typing"
                  >
                    {wpmTick}
                  </text>
                </g>
              );
            })}

            {settings.targetWpm > 0 && settings.targetWpm <= maxWpm && (
              <g>
                <line
                  x1={padL}
                  y1={getY(settings.targetWpm)}
                  x2={W - padR}
                  y2={getY(settings.targetWpm)}
                  stroke="rgba(251, 191, 36, 0.4)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL + 4}
                  y={getY(settings.targetWpm) - 4}
                  className="fill-amber-300/75 text-[9px] font-mono-typing"
                >
                  Target {settings.targetWpm}
                </text>
              </g>
            )}

            {/* 5-key rolling speed curve */}
            {rollingPath && (
              <path
                d={rollingPath}
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.8"
              />
            )}
            {rollingPts.map((pt) => (
              <circle
                key={`roll-pt-${pt.idx}`}
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === pt.idx ? 4.2 : 2.8}
                fill="#38bdf8"
                stroke="#0d1017"
                strokeWidth="1.2"
              />
            ))}

            {/* Running Best WPM area & curve */}
            {bestAreaPath && <path d={bestAreaPath} fill="url(#bestWpmAreaGrad)" />}
            {bestPath && (
              <path
                d={bestPath}
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {bestPts.map((pt) => (
              <circle
                key={`best-pt-${pt.idx}`}
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === pt.idx ? 5 : 3.5}
                fill="#fbbf24"
                stroke="#0d1017"
                strokeWidth="1.5"
              />
            ))}

            {xTicks.map((tick, i) => (
              <text
                key={`best-xtick-${i}`}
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
              data-testid="bestwpm-xaxis-label"
              className="fill-slate-400/80 text-[10px]"
            >
              {xAxisMode === 'timePlaying' ? 'Time Playing' : 'Total Keys Typed'}
            </text>

            {points.map((_, idx) => {
              const x = getX(idx);
              const prevX = idx > 0 ? getX(idx - 1) : padL;
              const nextX = idx < points.length - 1 ? getX(idx + 1) : W - padR;
              const leftBound = idx === 0 ? padL : (prevX + x) / 2;
              const rightBound = idx === points.length - 1 ? W - padR : (x + nextX) / 2;

              return (
                <g key={`best-hit-${idx}`}>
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
    </div>
  );
};
