import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Layers, RotateCcw } from 'lucide-react';
import { INSTRUMENT_CONFIGS } from '../data/instruments';
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  RISK_LEVEL_RANGES,
  getRiskScoreMeta,
} from '../data/riskManagement';
import { InstrumentConfig, RiskItem, RiskLevel } from '../types';

interface RiskHeatmapD3Props {
  activeConfig: InstrumentConfig;
  activeRiskItems: RiskItem[];
  allRiskItems: RiskItem[];
  selectedLevel: 'ALL' | RiskLevel;
  onSelectLevel: (level: 'ALL' | RiskLevel) => void;
}

interface CellDatum {
  k: number;
  d: number;
  score: number;
  level: RiskLevel;
  items: RiskItem[];
}

const LEVEL_COLORS: Record<
  RiskLevel,
  { base: string; soft: string; stroke: string; textOnBase: string }
> = {
  Rendah: {
    base: '#059669',
    soft: '#d1fae5',
    stroke: '#065f46',
    textOnBase: '#ffffff',
  },
  Sedang: {
    base: '#f59e0b',
    soft: '#fef3c7',
    stroke: '#92400e',
    textOnBase: '#0f172a',
  },
  Tinggi: {
    base: '#f97316',
    soft: '#ffedd5',
    stroke: '#9a3412',
    textOnBase: '#ffffff',
  },
  Ekstrem: {
    base: '#e11d48',
    soft: '#ffe4e6',
    stroke: '#9f1239',
    textOnBase: '#ffffff',
  },
};

export const RiskHeatmapD3: React.FC<RiskHeatmapD3Props> = ({
  activeConfig,
  activeRiskItems,
  allRiskItems,
  selectedLevel,
  onSelectLevel,
}) => {
  const [scope, setScope] = useState<'ALL_INSTRUMENTS' | 'ACTIVE'>('ACTIVE');
  const [scoreMode, setScoreMode] = useState<'INHEREN' | 'RESIDUAL'>('INHEREN');
  const [inspectedCoord, setInspectedCoord] = useState<{ k: number; d: number } | null>(
    null
  );

  const svgRef = useRef<SVGSVGElement | null>(null);
  const barSvgRef = useRef<SVGSVGElement | null>(null);

  const sourceItems = useMemo(
    () => (scope === 'ALL_INSTRUMENTS' ? allRiskItems : activeRiskItems),
    [scope, allRiskItems, activeRiskItems]
  );

  const cells: CellDatum[] = useMemo(() => {
    const grouped = new Map<string, RiskItem[]>();
    for (const item of sourceItems) {
      const kRaw =
        scoreMode === 'INHEREN' ? item.kemungkinan : item.kemungkinanResidual;
      const dRaw =
        scoreMode === 'INHEREN' ? item.dampak : item.dampakResidual;
      const k = Math.min(5, Math.max(1, Math.round(kRaw || 1)));
      const d = Math.min(5, Math.max(1, Math.round(dRaw || 1)));
      const key = `${k}-${d}`;
      const list = grouped.get(key) || [];
      list.push(item);
      grouped.set(key, list);
    }

    const result: CellDatum[] = [];
    for (const k of [5, 4, 3, 2, 1]) {
      for (const d of [1, 2, 3, 4, 5]) {
        const meta = getRiskScoreMeta(k, d);
        result.push({
          k,
          d,
          score: meta.score,
          level: meta.level,
          items: grouped.get(`${k}-${d}`) || [],
        });
      }
    }
    return result;
  }, [sourceItems, scoreMode]);

  const maxCellCount = useMemo(
    () => Math.max(1, d3.max(cells, (c) => c.items.length) || 1),
    [cells]
  );

  const levelBreakdown = useMemo(() => {
    const counts: Record<RiskLevel, number> = {
      Ekstrem: 0,
      Tinggi: 0,
      Sedang: 0,
      Rendah: 0,
    };
    for (const c of cells) {
      counts[c.level] += c.items.length;
    }
    return counts;
  }, [cells]);

  // Default inspected cell: highest-risk populated cell
  const activeInspectedCell = useMemo(() => {
    if (inspectedCoord) {
      const found = cells.find(
        (c) => c.k === inspectedCoord.k && c.d === inspectedCoord.d
      );
      if (found) return found;
    }
    const populated = cells
      .filter((c) => c.items.length > 0)
      .sort((a, b) => b.score - a.score || b.items.length - a.items.length);
    return populated[0] || cells[0];
  }, [cells, inspectedCoord]);

  // D3 Matrix Heatmap Rendering
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 560;
    const height = 380;
    const margin = { top: 18, right: 16, bottom: 56, left: 108 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3
      .scaleBand<number>()
      .domain([1, 2, 3, 4, 5])
      .range([0, innerWidth])
      .padding(0.08);

    const yScale = d3
      .scaleBand<number>()
      .domain([5, 4, 3, 2, 1])
      .range([0, innerHeight])
      .padding(0.08);

    // Intensity scale for density ring/fill emphasis
    const densityScale = d3
      .scaleLinear()
      .domain([0, maxCellCount])
      .range([0.28, 1]);

    // X Axis (Dampak)
    const xAxisGroup = g
      .append('g')
      .attr('transform', `translate(0,${innerHeight + 6})`);

    [1, 2, 3, 4, 5].forEach((d) => {
      const cx = (xScale(d) || 0) + xScale.bandwidth() / 2;
      const shortImpact = (IMPACT_LABELS[d] || '').split(' - ')[1] || '';
      xAxisGroup
        .append('text')
        .attr('x', cx)
        .attr('y', 11)
        .attr('text-anchor', 'middle')
        .attr('fill', '#0f172a')
        .attr('font-size', '11px')
        .attr('font-weight', '700')
        .attr('font-family', 'JetBrains Mono, monospace')
        .text(`D${d}`);

      xAxisGroup
        .append('text')
        .attr('x', cx)
        .attr('y', 24)
        .attr('text-anchor', 'middle')
        .attr('fill', '#64748b')
        .attr('font-size', '9.5px')
        .attr('font-weight', '600')
        .text(shortImpact);
    });

    g.append('text')
      .attr('x', innerWidth / 2)
      .attr('y', innerHeight + 48)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', '11px')
      .attr('font-weight', '700')
      .text('Skor Dampak (Impact) →');

    // Y Axis (Kemungkinan)
    const yAxisGroup = g.append('g').attr('transform', 'translate(-8,0)');
    [5, 4, 3, 2, 1].forEach((k) => {
      const cy = (yScale(k) || 0) + yScale.bandwidth() / 2;
      const shortLikelihood = (LIKELIHOOD_LABELS[k] || '').split(' - ')[1] || '';
      yAxisGroup
        .append('text')
        .attr('x', 0)
        .attr('y', cy - 3)
        .attr('text-anchor', 'end')
        .attr('fill', '#0f172a')
        .attr('font-size', '11px')
        .attr('font-weight', '700')
        .attr('font-family', 'JetBrains Mono, monospace')
        .text(`K${k}`);

      yAxisGroup
        .append('text')
        .attr('x', 0)
        .attr('y', cy + 10)
        .attr('text-anchor', 'end')
        .attr('fill', '#64748b')
        .attr('font-size', '9.5px')
        .attr('font-weight', '600')
        .text(shortLikelihood);
    });

    g.append('text')
      .attr('transform', `translate(-92, ${innerHeight / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .attr('fill', '#334155')
      .attr('font-size', '11px')
      .attr('font-weight', '700')
      .text('↑ Kemungkinan (Likelihood)');

    // Heatmap Cells
    const cellGroups = g
      .selectAll<SVGGElement, CellDatum>('g.heatmap-cell')
      .data(cells, (c) => `${c.k}-${c.d}`)
      .enter()
      .append('g')
      .attr('class', 'heatmap-cell')
      .attr(
        'transform',
        (c) => `translate(${xScale(c.d) || 0},${yScale(c.k) || 0})`
      )
      .style('cursor', 'pointer')
      .on('mouseenter', (_event, c) => {
        setInspectedCoord({ k: c.k, d: c.d });
      })
      .on('click', (_event, c) => {
        setInspectedCoord({ k: c.k, d: c.d });
        onSelectLevel(selectedLevel === c.level ? 'ALL' : c.level);
      });

    const cw = xScale.bandwidth();
    const ch = yScale.bandwidth();

    cellGroups
      .append('rect')
      .attr('width', cw)
      .attr('height', ch)
      .attr('rx', 8)
      .attr('ry', 8)
      .attr('fill', (c) => {
        const palette = LEVEL_COLORS[c.level];
        if (c.items.length === 0) return palette.soft;
        const interp = d3.interpolateRgb(palette.soft, palette.base);
        return interp(Math.min(1, 0.55 + densityScale(c.items.length) * 0.45));
      })
      .attr('stroke', (c) => {
        const isInspected =
          activeInspectedCell.k === c.k && activeInspectedCell.d === c.d;
        if (isInspected) return '#0f172a';
        if (selectedLevel !== 'ALL' && c.level === selectedLevel) {
          return LEVEL_COLORS[c.level].stroke;
        }
        return c.items.length > 0 ? LEVEL_COLORS[c.level].stroke : '#e2e8f0';
      })
      .attr('stroke-width', (c) => {
        const isInspected =
          activeInspectedCell.k === c.k && activeInspectedCell.d === c.d;
        if (isInspected) return 2.5;
        return c.items.length > 0 ? 1.5 : 1;
      })
      .attr('opacity', (c) => {
        if (selectedLevel === 'ALL') return 1;
        return c.level === selectedLevel ? 1 : 0.4;
      });

    // Top-left cell risk score (K*D)
    cellGroups
      .append('text')
      .attr('x', 6)
      .attr('y', 13)
      .attr('fill', (c) =>
        c.items.length > 0
          ? LEVEL_COLORS[c.level].textOnBase
          : LEVEL_COLORS[c.level].stroke
      )
      .attr('font-size', '9.5px')
      .attr('font-weight', '700')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('opacity', (c) => (c.items.length > 0 ? 0.9 : 0.65))
      .text((c) => `${c.score}`);

    // Center count badge when populated
    const populatedCells = cellGroups.filter((c) => c.items.length > 0);

    populatedCells
      .append('circle')
      .attr('cx', cw / 2)
      .attr('cy', ch / 2 + 2)
      .attr('r', Math.min(cw, ch) * 0.27)
      .attr('fill', '#ffffff')
      .attr('fill-opacity', 0.94);

    populatedCells
      .append('text')
      .attr('x', cw / 2)
      .attr('y', ch / 2 + 6)
      .attr('text-anchor', 'middle')
      .attr('fill', '#0f172a')
      .attr('font-size', '13px')
      .attr('font-weight', '800')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text((c) => `${c.items.length}`);

    // Bottom tiny label "risiko" when empty shows subtle dash or level
    cellGroups
      .filter((c) => c.items.length === 0)
      .append('text')
      .attr('x', cw / 2)
      .attr('y', ch / 2 + 5)
      .attr('text-anchor', 'middle')
      .attr('fill', (c) => LEVEL_COLORS[c.level].stroke)
      .attr('font-size', '10px')
      .attr('font-weight', '600')
      .attr('opacity', 0.45)
      .text('0');
  }, [cells, maxCellCount, selectedLevel, activeInspectedCell, onSelectLevel]);

  // D3 Stacked Distribution Bar for Risk Levels
  useEffect(() => {
    const barEl = barSvgRef.current;
    if (!barEl) return;

    const width = 460;
    const height = 28;
    const svg = d3.select(barEl);
    svg.selectAll('*').remove();

    const total = sourceItems.length;
    if (total === 0) return;

    const order: RiskLevel[] = ['Ekstrem', 'Tinggi', 'Sedang', 'Rendah'];
    const xScale = d3.scaleLinear().domain([0, total]).range([0, width]);

    let cursor = 0;
    const segments = order
      .map((lvl) => {
        const count = levelBreakdown[lvl];
        const seg = {
          level: lvl,
          count,
          x: cursor,
          w: xScale(count),
        };
        cursor += seg.w;
        return seg;
      })
      .filter((s) => s.count > 0);

    const g = svg.append('g');

    g.selectAll('rect')
      .data(segments)
      .enter()
      .append('rect')
      .attr('x', (s) => s.x)
      .attr('y', 2)
      .attr('width', (s) => Math.max(2, s.w - 1.5))
      .attr('height', height - 4)
      .attr('rx', 5)
      .attr('fill', (s) => LEVEL_COLORS[s.level].base)
      .style('cursor', 'pointer')
      .on('click', (_e, s) => {
        onSelectLevel(selectedLevel === s.level ? 'ALL' : s.level);
      });

    g.selectAll('text')
      .data(segments.filter((s) => s.w > 34))
      .enter()
      .append('text')
      .attr('x', (s) => s.x + s.w / 2)
      .attr('y', height / 2 + 4)
      .attr('text-anchor', 'middle')
      .attr('fill', (s) => LEVEL_COLORS[s.level].textOnBase)
      .attr('font-size', '10.5px')
      .attr('font-weight', '700')
      .attr('font-family', 'JetBrains Mono, monospace')
      .style('pointer-events', 'none')
      .text((s) => `${s.count}`);
  }, [sourceItems.length, levelBreakdown, selectedLevel, onSelectLevel]);

  const inspectedPalette = LEVEL_COLORS[activeInspectedCell.level];

  return (
    <section
      aria-label="Visualisasi Matriks Risiko Heatmap D3"
      className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 print-break-inside-avoid"
    >
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
            Visualisasi D3 · Matriks Peta Risiko 5×5
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-display mt-0.5">
            Heatmap Risiko Berdasarkan Kemungkinan &amp; Dampak ({sourceItems.length} Item Risiko)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Arahkan kursor atau klik sel matriks untuk memeriksa rincian risiko dan memfilter Register Risiko di bawah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {/* Scope Switch */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setScope('ALL_INSTRUMENTS')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                scope === 'ALL_INSTRUMENTS'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Semua Instrumen ({allRiskItems.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('ACTIVE')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scope === 'ACTIVE'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Hanya {activeConfig.codeLabel} ({activeRiskItems.length})
            </button>
          </div>

          {/* Inheren vs Residual Switch */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setScoreMode('INHEREN')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scoreMode === 'INHEREN'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Inheren
            </button>
            <button
              type="button"
              onClick={() => setScoreMode('RESIDUAL')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scoreMode === 'RESIDUAL'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Residual
            </button>
          </div>

          {selectedLevel !== 'ALL' && (
            <button
              type="button"
              onClick={() => onSelectLevel('ALL')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter ({selectedLevel})
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: D3 Heatmap SVG + Cell Inspector Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: D3 SVG Matrix + D3 Distribution Bar */}
        <div className="lg:col-span-7 space-y-4">
          <div className="w-full rounded-xl border border-slate-200 bg-slate-50/40 p-2 sm:p-3">
            <svg
              ref={svgRef}
              viewBox="0 0 560 380"
              className="w-full h-auto block select-none"
              role="img"
              aria-label="Matriks Heatmap Risiko Kemungkinan kali Dampak"
            />
          </div>

          {/* D3 Zone Distribution Strip */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-700">
                Proporsi Zona Risiko ({scoreMode === 'INHEREN' ? 'Inheren' : 'Residual'} · Skor D × K)
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                {(['Ekstrem', 'Tinggi', 'Sedang', 'Rendah'] as RiskLevel[]).map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        onSelectLevel(selectedLevel === lvl ? 'ALL' : lvl)
                      }
                      className={`inline-flex items-center gap-1.5 cursor-pointer hover:underline ${
                        selectedLevel === lvl ? 'font-extrabold underline' : ''
                      }`}
                      title={RISK_LEVEL_RANGES[lvl].managerialNote}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: LEVEL_COLORS[lvl].base }}
                      />
                      <span className="text-slate-700">
                        {lvl} ({RISK_LEVEL_RANGES[lvl].rangeLabel.replace('D × K ', '')}):{' '}
                        <strong>{levelBreakdown[lvl]}</strong>
                      </span>
                    </button>
                  )
                )}
              </div>
            </div>
            <svg
              ref={barSvgRef}
              viewBox="0 0 460 28"
              className="w-full h-7 block"
              aria-label="Grafik proporsi level risiko"
            />
          </div>
        </div>

        {/* Right: Inspected Cell Detail Panel */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3 h-full">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <div className="text-[11px] font-semibold text-slate-500">
                Inspeksi Sel Matriks ({scoreMode === 'INHEREN' ? 'Inheren' : 'Residual'})
              </div>
              <div className="text-sm font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                D{activeInspectedCell.d} × K{activeInspectedCell.k} = Skor{' '}
                {activeInspectedCell.score}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                {IMPACT_LABELS[activeInspectedCell.d]} ·{' '}
                {LIKELIHOOD_LABELS[activeInspectedCell.k]}
              </div>
            </div>
            <span
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0"
              style={{
                backgroundColor: inspectedPalette.base,
                color: inspectedPalette.textOnBase,
              }}
            >
              {activeInspectedCell.level} ({RISK_LEVEL_RANGES[activeInspectedCell.level].rangeLabel})
            </span>
          </div>

          {activeInspectedCell.items.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Tidak ada item risiko pada koordinat D{activeInspectedCell.d} × K
              {activeInspectedCell.k}.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {activeInspectedCell.items.map((item) => {
                const instCfg = INSTRUMENT_CONFIGS[item.instrumentId];
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0 font-mono tabular-nums">
                        <span className="font-bold text-brand-900">
                          {instCfg.codeLabel}
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className="font-bold text-slate-900">
                          {item.kodeRisiko}
                        </span>
                        {item.kategoriRisiko && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span className="font-sans font-semibold text-slate-600 truncate">
                              {item.kategoriRisiko}
                            </span>
                          </>
                        )}
                      </div>
                      <span
                        className={`text-[10px] font-bold shrink-0 ${
                          item.statusMitigasi === 'Terkendali'
                            ? 'text-emerald-700'
                            : item.statusMitigasi === 'Dalam Mitigasi'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {item.statusMitigasi}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-800 leading-snug">
                      {item.pernyataanRisiko}
                    </p>
                    {item.sptTerdampak && (
                      <div className="text-[11px] text-brand-800 font-medium">
                        SPT Terdampak: {item.sptTerdampak}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{item.unitKerja}</span>
                      <span>·</span>
                      <span>Owner: {item.riskOwner}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
