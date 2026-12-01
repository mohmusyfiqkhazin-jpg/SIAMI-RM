import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import {
  STATUS_CATEGORIES,
  STATUS_META,
  UNFILLED_CHART_COLOR,
} from '../data/instruments';
import { InstrumentConfig, InstrumentStats } from '../types';

interface AuditChartsProps {
  config: InstrumentConfig;
  stats: InstrumentStats;
}

export const AuditCharts: React.FC<AuditChartsProps> = ({ config, stats }) => {
  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const doughnutCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const barChartRef = useRef<Chart | null>(null);
  const doughnutChartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = barCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const labels = stats.byGroup.map((g) =>
      config.id === 'LAMDIK_PBA' ? g.groupId : g.groupName
    );

    const datasets = STATUS_CATEGORIES.map((cat) => ({
      label: STATUS_META[cat].shortLabel,
      data: stats.byGroup.map((g) => g[cat]),
      backgroundColor: STATUS_META[cat].chartColor,
      borderRadius: 4,
      maxBarThickness: 42,
    }));

    if (barChartRef.current) {
      barChartRef.current.destroy();
    }

    barChartRef.current = new Chart(ctx, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              padding: 14,
              font: { family: 'Public Sans, sans-serif', size: 11 },
            },
          },
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            ticks: {
              font: { family: 'Public Sans, sans-serif', size: 11, weight: 600 },
            },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: {
              stepSize: 2,
              precision: 0,
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
            grid: { color: '#f1f5f9' },
          },
        },
      },
    });

    return () => {
      if (barChartRef.current) {
        barChartRef.current.destroy();
        barChartRef.current = null;
      }
    };
  }, [config.id, stats]);

  const doughnutItems = [
    ...STATUS_CATEGORIES.map((cat) => ({
      label: STATUS_META[cat].shortLabel,
      value: stats.counts[cat],
      color: STATUS_META[cat].chartColor,
    })),
    {
      label: 'Belum Diisi',
      value: stats.counts.unfilled,
      color: UNFILLED_CHART_COLOR,
    },
  ];

  useEffect(() => {
    const canvas = doughnutCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (doughnutChartRef.current) {
      doughnutChartRef.current.destroy();
    }

    doughnutChartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: doughnutItems.map((d) => d.label),
        datasets: [
          {
            data: doughnutItems.map((d) => d.value),
            backgroundColor: doughnutItems.map((d) => d.color),
            borderColor: '#ffffff',
            borderWidth: 2,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: { display: false },
        },
      },
    });

    return () => {
      if (doughnutChartRef.current) {
        doughnutChartRef.current.destroy();
        doughnutChartRef.current = null;
      }
    };
  }, [stats]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 print-break-inside-avoid">
      {/* Stacked Bar Chart */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Distribusi Capaian per {config.groupLabelSingular}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Sebaran 4 kategori status capaian pada {config.shortLabel}
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Grafik Batang Bertumpuk · Real-Time
          </span>
        </div>
        <div className="relative h-72 w-full">
          <canvas ref={barCanvasRef} />
        </div>
      </div>

      {/* Doughnut Chart */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Proporsi Capaian Keseluruhan
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kepatuhan standar minimal: {stats.compliancePct}% ({stats.compliantCount}/{stats.total})
            </p>
          </div>
        </div>

        <div className="relative h-44 w-full my-2 flex items-center justify-center">
          <canvas ref={doughnutCanvasRef} />
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {doughnutItems.map((entry) => {
            const pct = stats.total > 0 ? Math.round((entry.value / stats.total) * 100) : 0;
            return (
              <div
                key={entry.label}
                className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="truncate font-medium text-slate-700">
                    {entry.label}
                  </span>
                </div>
                <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                  {entry.value}{' '}
                  <span className="text-slate-400 font-normal">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
