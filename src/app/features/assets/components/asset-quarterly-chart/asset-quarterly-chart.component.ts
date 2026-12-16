import { Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import * as echarts from 'echarts';
import { AssetRecord } from '../../../../models/asset.model';

interface QuarterlySummary {
  key: string;         // e.g. "2026-Q4"
  label: string;       // e.g. "2026 Q4"
  endRecord: AssetRecord;
  endTotal: number;
  minTotal: number;
  maxTotal: number;
  count: number;
  qoqDiff: number | null;
  qoqPct: number | null;
  prevLabel: string | null;
  prevEndTotal: number | null;
}

@Component({
  selector: 'app-asset-quarterly-chart',
  standalone: true,
  imports: [CommonModule, MatCardModule],
  templateUrl: './asset-quarterly-chart.component.html',
  styleUrl: './asset-quarterly-chart.component.scss'
})
export class AssetQuarterlyChartComponent implements OnInit, OnChanges, OnDestroy {
  @Input() data: AssetRecord[] = [];
  @Output() pointClick = new EventEmitter<AssetRecord>();
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLDivElement>;

  private chartInstance: echarts.ECharts | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private quarters: QuarterlySummary[] = [];

  ngOnInit(): void {
    this.initChart();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] && this.chartInstance) {
      this.updateChart();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.chartInstance?.dispose();
  }

  private initChart(): void {
    if (!this.chartContainer?.nativeElement) return;

    this.chartInstance = echarts.init(this.chartContainer.nativeElement);

    this.chartInstance.on('click', (params: any) => {
      if (params && params.dataIndex !== undefined) {
        const target = this.quarters[params.dataIndex];
        if (target?.endRecord) {
          this.pointClick.emit(target.endRecord);
        }
      }
    });

    this.updateChart();

    this.resizeObserver = new ResizeObserver(() => {
      this.chartInstance?.resize();
    });
    this.resizeObserver.observe(this.chartContainer.nativeElement);
  }

  private buildQuarterlySummaries(records: AssetRecord[]): QuarterlySummary[] {
    if (!records || records.length === 0) return [];

    const sorted = [...records].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const groups = new Map<string, { label: string; records: AssetRecord[] }>();

    for (const rec of sorted) {
      const parts = (rec.date || '').split('-');
      const year = Number(parts[0]);
      const month = Number(parts[1]);
      if (!year || !month) continue;

      const q = Math.ceil(month / 3);
      const key = `${year}-Q${q}`;
      const label = `${year} Q${q}`;

      let group = groups.get(key);
      if (!group) {
        group = { label, records: [] };
        groups.set(key, group);
      }
      group.records.push(rec);
    }

    const summaries: QuarterlySummary[] = [];
    let prev: QuarterlySummary | null = null;

    for (const [key, group] of groups.entries()) {
      const totals = group.records.map(r => Number(r.total) || 0);
      const endRecord = group.records[group.records.length - 1];
      const endTotal = Number(endRecord.total) || 0;
      const minTotal = Math.min(...totals);
      const maxTotal = Math.max(...totals);

      let qoqDiff: number | null = null;
      let qoqPct: number | null = null;
      if (prev) {
        qoqDiff = endTotal - prev.endTotal;
        qoqPct = prev.endTotal !== 0
          ? Math.round((qoqDiff / Math.abs(prev.endTotal)) * 10000) / 100
          : 0;
      }

      const summary: QuarterlySummary = {
        key,
        label: group.label,
        endRecord,
        endTotal,
        minTotal,
        maxTotal,
        count: group.records.length,
        qoqDiff,
        qoqPct,
        prevLabel: prev?.label ?? null,
        prevEndTotal: prev?.endTotal ?? null
      };

      summaries.push(summary);
      prev = summary;
    }

    return summaries;
  }

  private updateChart(): void {
    if (!this.chartInstance) return;

    this.quarters = this.buildQuarterlySummaries(this.data);
    const labels = this.quarters.map(q => q.label);

    const barData = this.quarters.map(q => ({
      value: q.endTotal,
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#3f51b5' },
          { offset: 1, color: '#7986cb' }
        ])
      }
    }));

    const qoqData = this.quarters.map(q => {
      if (q.qoqPct === null) return null;
      const color = q.qoqPct > 0 ? '#2e7d32' : q.qoqPct < 0 ? '#c62828' : '#64748b';
      return {
        value: q.qoqPct,
        itemStyle: { color }
      };
    });

    const option: echarts.EChartsOption = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        borderColor: '#e0e0e0',
        borderWidth: 1,
        textStyle: { color: '#333' },
        extraCssText: 'box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12); border-radius: 8px; padding: 12px 16px;',
        formatter: (params: any) => {
          if (!params || !params.length) return '';
          const idx = params[0].dataIndex;
          const q = this.quarters[idx];
          if (!q) return '';

          let qoqHtml = '';
          if (q.qoqDiff === null || q.qoqPct === null) {
            qoqHtml = `<div style="margin-top: 6px; font-size: 12.5px; color: #888;">📌 Initial quarter (No previous quarter)</div>`;
          } else {
            const isPositive = q.qoqDiff > 0;
            const isZero = q.qoqDiff === 0;
            const color = isPositive ? '#2e7d32' : isZero ? '#555' : '#c62828';
            const sign = isPositive ? '+' : '';
            const arrow = isPositive ? '▲' : isZero ? '—' : '▼';

            qoqHtml = `
              <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #e0e0e0; font-size: 13px;">
                <span style="color: #666;">Previous (${q.prevLabel}): </span>
                <span style="color: #444;">NT$ ${(q.prevEndTotal ?? 0).toLocaleString()}</span>
                <br/>
                <span style="color: #666;">QoQ: </span>
                <strong style="color: ${color}; font-size: 13.5px;">
                  ${arrow} ${sign}NT$ ${q.qoqDiff.toLocaleString()} (${sign}${q.qoqPct.toFixed(2)}%)
                </strong>
              </div>
            `;
          }

          const statsHtml = q.count > 1
            ? `
              <div style="margin-top: 8px; padding-top: 8px; border-top: 1px dashed #e0e0e0; font-size: 12px; color: #555;">
                <span>Range: <b>NT$ ${q.minTotal.toLocaleString()}</b> – <b>NT$ ${q.maxTotal.toLocaleString()}</b></span>
              </div>
            `
            : '';

          return `
            <div style="font-family: Roboto, -apple-system, sans-serif; min-width: 220px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 4px;">
                <span style="font-size: 13px; color: #666;">📊 <b>${q.label}</b></span>
                <span style="font-size: 11.5px; color: #888;">${q.endRecord.date} · ${q.count} snapshot${q.count > 1 ? 's' : ''}</span>
              </div>
              <div style="font-size: 16px; font-weight: bold; color: #1a237e;">
                Net Worth: NT$ ${q.endTotal.toLocaleString()}
              </div>
              ${qoqHtml}
              ${statsHtml}
              <div style="margin-top: 8px; font-size: 11.5px; color: #3f51b5;">👉 Click to view details</div>
            </div>
          `;
        }
      },
      legend: {
        data: ['Net Worth', 'QoQ %'],
        top: '2%',
        right: '2%',
        itemWidth: 12,
        itemHeight: 8,
        textStyle: { fontSize: 12, color: '#555' }
      },
      grid: {
        left: '2%',
        right: '3%',
        bottom: '8%',
        top: '16%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: '#888' } }
      },
      yAxis: [
        {
          type: 'value',
          name: 'Net Worth',
          nameTextStyle: { color: '#888', fontSize: 11, padding: [0, 0, 0, 12] },
          axisLabel: {
            formatter: (val: number) => {
              if (val >= 1000000) return (val / 1000000).toFixed(2) + 'M';
              if (val >= 1000) return (val / 1000).toFixed(0) + 'K';
              return val.toLocaleString();
            }
          },
          splitLine: { lineStyle: { color: '#f0f0f0' } }
        },
        {
          type: 'value',
          name: 'QoQ %',
          nameTextStyle: { color: '#888', fontSize: 11 },
          axisLabel: {
            formatter: (val: number) => `${val > 0 ? '+' : ''}${val}%`
          },
          splitLine: { show: false }
        }
      ],
      series: [
        {
          name: 'Net Worth',
          type: 'bar',
          yAxisIndex: 0,
          barMaxWidth: 42,
          cursor: 'pointer',
          data: barData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: 'rgba(63, 81, 181, 0.35)'
            }
          }
        },
        {
          name: 'QoQ %',
          type: 'line',
          yAxisIndex: 1,
          smooth: true,
          symbol: 'circle',
          symbolSize: 8,
          cursor: 'pointer',
          lineStyle: {
            width: 2.5,
            color: '#ff9800'
          },
          itemStyle: {
            color: '#ff9800'
          },
          label: {
            show: true,
            position: 'top',
            fontSize: 11,
            fontWeight: 600,
            formatter: (params: any) => {
              const val = Number(params.value);
              if (Number.isNaN(val)) return '';
              return `${val > 0 ? '+' : ''}${val.toFixed(1)}%`;
            },
            color: '#475569'
          },
          data: qoqData
        }
      ]
    };

    this.chartInstance.setOption(option, true);
  }
}
