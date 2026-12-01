import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { RotateCcw } from 'lucide-react';
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  RISK_LEVEL_RANGES,
  getRiskScoreMeta,
} from '../data/riskManagement';
import { InstrumentConfig, RiskItem, RiskLevel } from '../types';

export interface RiskMatrixCoord {
  d: number;
  k: number;
}

interface RiskHeatmapRechartsProps {
  activeConfig: InstrumentConfig;
  cycleLabel: string;
  riskItems: RiskItem[];
  selectedLevel: 'ALL' | RiskLevel;
  selectedCoord: RiskMatrixCoord | null;
  onSelectLevel: (level: 'ALL' | RiskLevel) => void;
  onSelectCoord: (coord: RiskMatrixCoord | null) => void;
}

interface MatrixPoint {
  d: number;
  k: number;
  score: number;
  level: RiskLevel;
  count: number;
  maxCount: number;
  items: RiskItem[];
  isSelected: boolean;
  isDimmed: boolean;
}

const LEVEL_PALETTE: Record<
  RiskLevel,
  { fill: string; soft: string; stroke: string; textOnFill: string; barClass: string }
> = {
  Rendah: {
    fill: '#059669',
    soft: '#d1fae5',
    stroke: '#065f46',
    textOnFill: '#ffffff',
    barClass: 'bg-emerald-600',
  },
  Sedang: {
    fill: '#f59e0b',
    soft: '#fef3c7',
    stroke: '#92400e',
    textOnFill: '#0f172a',
    barClass: 'bg-amber-500',
  },
  Tinggi: {
    fill: '#f97316',
    soft: '#ffedd5',
    stroke: '#9a3412',
    textOnFill: '#ffffff',
    barClass: 'bg-orange-500',
  },
  Ekstrem: {
    fill: '#e11d48',
    soft: '#ffe4e6',
    stroke: '#9f1239',
    textOnFill: '#ffffff',
    barClass: 'bg-rose-600',
  },
};

interface CustomShapeProps {
  cx?: number;
  cy?: number;
  payload?: MatrixPoint;
  onCellClick: (point: MatrixPoint) => void;
}

const HeatmapTileShape: React.FC<CustomShapeProps> = ({
  cx = 0,
  cy = 0,
  payload,
  onCellClick,
}) => {
  if (!payload) return <g />;
  const tileW = 68;
  const tileH = 44;
  const x = cx - tileW / 2;
  const y = cy - tileH / 2;
  const palette = LEVEL_PALETTE[payload.level];
  const hasItems = payload.count > 0;
  const intensity = hasItems
    ? 0.72 + 0.28 * (payload.count / Math.max(1, payload.maxCount))
    : 1;

  return (
    <g
      onClick={() => {
        if (hasItems) onCellClick(payload);
      }}
      style={{
        cursor: hasItems ? 'pointer' : 'default',
        opacity: payload.isDimmed ? 0.35 : 1,
        transition: 'opacity 150ms ease',
      }}
    >
      <rect
        x={x}
        y={y}
        width={tileW}
        height={tileH}
        rx={8}
        fill={hasItems ? palette.fill : palette.soft}
        fillOpacity={hasItems ? intensity : 0.48}
        stroke={payload.isSelected ? '#0f172a' : palette.stroke}
        strokeOpacity={payload.isSelected ? 1 : hasItems ? 0.45 : 0.22}
        strokeWidth={payload.isSelected ? 2.5 : 1}
      />
      {hasItems ? (
        <>
          <text
            x={cx}
            y={cy - 1}
            textAnchor="middle"
            dominantBaseline="central"
            fill={palette.textOnFill}
            fontSize={16}
            fontWeight={800}
            fontFamily="JetBrains Mono, monospace"
          >
            {payload.count}
          </text>
          <text
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            dominantBaseline="central"
            fill={palette.textOnFill}
            fillOpacity={0.9}
            fontSize={9}
            fontWeight={700}
            fontFamily="JetBrains Mono, monospace"
          >
            {payload.score}
          </text>
        </>
      ) : (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fill="#64748b"
          fontSize={10}
          fontWeight={600}
          fontFamily="JetBrains Mono, monospace"
        >
          {payload.score}
        </text>
      )}
    </g>
  );
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: MatrixPoint }>;
}

const HeatmapTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }
  const pt = payload[0].payload;
  const preview = pt.items.slice(0, 4);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg text-xs max-w-xs space-y-1.5">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-1.5">
        <span className="font-bold text-slate-900">
          Level {pt.level} (D×K = {pt.score})
        </span>
        <span className="font-mono font-bold text-brand-800 tabular-nums">
          {pt.count} risiko
        </span>
      </div>
      <div className="text-[11px] text-slate-600">
        Dampak: <strong>{IMPACT_LABELS[pt.d]}</strong> · Kemungkinan:{' '}
        <strong>{LIKELIHOOD_LABELS[pt.k]}</strong>
      </div>
      {preview.length > 0 ? (
        <ul className="space-y-1 pt-1 border-t border-slate-100">
          {preview.map((item) => (
            <li key={item.id} className="text-[11px] text-slate-700 truncate">
              <span className="font-mono font-semibold text-slate-900">
                {item.indikatorTerkait || item.kodeRisiko}
              </span>{' '}
              · {item.pernyataanRisiko}
            </li>
          ))}
          {pt.items.length > preview.length && (
            <li className="text-[10px] font-semibold text-brand-700">
              +{pt.items.length - preview.length} item lainnya
            </li>
          )}
        </ul>
      ) : (
        <div className="text-[11px] text-slate-400">
          Belum ada item risiko pada sel D={pt.d}, K={pt.k}.
        </div>
      )}
    </div>
  );
};

export const RiskHeatmapRecharts: React.FC<RiskHeatmapRechartsProps> = ({
  activeConfig,
  cycleLabel,
  riskItems,
  selectedLevel,
  selectedCoord,
  onSelectLevel,
  onSelectCoord,
}) => {
  const [scoreMode, setScoreMode] = useState<'INHEREN' | 'RESIDUAL'>('INHEREN');

  const { matrixData, levelCounts, avgScore } = useMemo(() => {
    const grouped = new Map<string, RiskItem[]>();
    let totalScore = 0;

    for (const item of riskItems) {
      const dRaw = scoreMode === 'INHEREN' ? item.dampak : item.dampakResidual;
      const kRaw =
        scoreMode === 'INHEREN' ? item.kemungkinan : item.kemungkinanResidual;
      const d = Math.min(5, Math.max(1, Math.round(dRaw || 1)));
      const k = Math.min(5, Math.max(1, Math.round(kRaw || 1)));
      totalScore += d * k;
      const key = `${d}-${k}`;
      const list = grouped.get(key) || [];
      list.push(item);
      grouped.set(key, list);
    }

    let maxCount = 1;
    for (const list of grouped.values()) {
      if (list.length > maxCount) maxCount = list.length;
    }

    const counts: Record<RiskLevel, number> = {
      Ekstrem: 0,
      Tinggi: 0,
      Sedang: 0,
      Rendah: 0,
    };

    const points: MatrixPoint[] = [];
    for (let k = 1; k <= 5; k++) {
      for (let d = 1; d <= 5; d++) {
        const meta = getRiskScoreMeta(k, d);
        const items = grouped.get(`${d}-${k}`) || [];
        counts[meta.level] += items.length;
        const isSelected =
          selectedCoord !== null &&
          selectedCoord.d === d &&
          selectedCoord.k === k;
        const isDimmed =
          (selectedLevel !== 'ALL' && meta.level !== selectedLevel) ||
          (selectedCoord !== null && !isSelected);

        points.push({
          d,
          k,
          score: meta.score,
          level: meta.level,
          count: items.length,
          maxCount,
          items,
          isSelected,
          isDimmed,
        });
      }
    }

    return {
      matrixData: points,
      levelCounts: counts,
      avgScore:
        riskItems.length > 0 ? (totalScore / riskItems.length).toFixed(1) : '0.0',
    };
  }, [riskItems, scoreMode, selectedLevel, selectedCoord]);

  const handleCellClick = (point: MatrixPoint) => {
    if (selectedCoord && selectedCoord.d === point.d && selectedCoord.k === point.k) {
      onSelectCoord(null);
      return;
    }
    onSelectCoord({ d: point.d, k: point.k });
  };

  return (
    <section
      aria-label="Heatmap Risiko Siklus Aktif Recharts"
      className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print-break-inside-avoid"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 font-display">
            Heatmap Distribusi Risiko (Dampak × Kemungkinan) — {activeConfig.shortLabel}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Siklus <strong>{cycleLabel}</strong> · {riskItems.length} risiko terpetakan · Rata-rata skor D×K: <strong className="font-mono text-slate-800">{avgScore}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setScoreMode('INHEREN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scoreMode === 'INHEREN'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Skor Inheren
            </button>
            <button
              type="button"
              onClick={() => setScoreMode('RESIDUAL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scoreMode === 'RESIDUAL'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Skor Residual
            </button>
          </div>

          {(selectedLevel !== 'ALL' || selectedCoord !== null) && (
            <button
              type="button"
              onClick={() => {
                onSelectLevel('ALL');
                onSelectCoord(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
          )}
        </div>
      </div>

      {riskItems.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500">
          Belum ada indikator terpilih pada siklus aktif untuk dipetakan pada Heatmap Recharts.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Recharts 5x5 Matrix Heatmap */}
          <div className="lg:col-span-8">
            <div className="w-full h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart
                  margin={{ top: 14, right: 20, bottom: 26, left: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="d"
                    name="Dampak"
                    domain={[0.5, 5.5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                    tickFormatter={(v) => `D=${v}`}
                    label={{
                      value: 'Nilai Dampak (1 = Sangat Ringan → 5 = Sangat Berat)',
                      position: 'bottom',
                      offset: 8,
                      style: { fontSize: 11, fill: '#475569', fontWeight: 600 },
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="k"
                    name="Kemungkinan"
                    domain={[0.5, 5.5]}
                    ticks={[1, 2, 3, 4, 5]}
                    tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                    tickFormatter={(v) => `K=${v}`}
                    width={46}
                  />
                  <ZAxis type="number" dataKey="count" range={[100, 100]} />
                  <Tooltip
                    cursor={false}
                    content={<HeatmapTooltip />}
                  />
                  <Scatter
                    name="Distribusi Risiko"
                    data={matrixData}
                    shape={(props: unknown) => {
                      const typed = props as CustomShapeProps;
                      return (
                        <HeatmapTileShape
                          cx={typed.cx}
                          cy={typed.cy}
                          payload={typed.payload}
                          onCellClick={handleCellClick}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-500 text-center mt-1">
              Angka besar di dalam kotak menunjukkan jumlah item risiko; angka kecil menunjukkan skor D×K. Klik kotak terisi untuk memfilter daftar di bawah.
            </p>
          </div>

          {/* Right: Simple Level Distribution Summary */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              Distribusi Level Risiko ({scoreMode === 'INHEREN' ? 'Inheren' : 'Residual'})
            </div>
            <div className="space-y-2.5">
              {(['Ekstrem', 'Tinggi', 'Sedang', 'Rendah'] as const).map((lvl) => {
                const count = levelCounts[lvl];
                const pct =
                  riskItems.length > 0
                    ? Math.round((count / riskItems.length) * 100)
                    : 0;
                const active = selectedLevel === lvl && selectedCoord === null;
                const palette = LEVEL_PALETTE[lvl];
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      onSelectCoord(null);
                      onSelectLevel(active ? 'ALL' : lvl);
                    }}
                    className={`w-full text-left rounded-xl border p-2.5 transition cursor-pointer ${
                      active
                        ? 'border-brand-800 bg-slate-50 ring-1 ring-brand-700'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        {lvl}{' '}
                        <span className="font-normal text-slate-500">
                          ({RISK_LEVEL_RANGES[lvl].rangeLabel.replace('D × K ', '')})
                        </span>
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all ${palette.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
