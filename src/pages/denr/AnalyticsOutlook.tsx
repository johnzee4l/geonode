import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getIndicators, getOutlook, getTrends } from '@/services/api/indicators';
import { UNITS } from '@/data/seed/geo';
import { monthShort } from '@/lib/format';
import {
  Banner,
  Chip,
  Kpi,
  PageHead,
  Select,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';
import { LineTrend } from '@/components/ui/charts';

export default function Outlook() {
  const { t, c, language } = useI18n();
  const [unitId, setUnitId] = useState('boac-river');
  const trends = useQuery({ queryKey: ['trends'], queryFn: getTrends });
  const outlook = useQuery({ queryKey: ['outlook', unitId], queryFn: () => getOutlook(unitId) });
  const indicators = useQuery({ queryKey: ['indicators', unitId], queryFn: () => getIndicators(unitId) });
  const unit = UNITS.find((u) => u.id === unitId);

  const history = (indicators.data ?? []).slice(-12).map((p) => ({
    month: monthShort(p.month, language),
    spi3: p.spi3,
    projected: null as number | null,
    low: null as number | null,
    high: null as number | null,
  }));
  const last = history[history.length - 1];
  const projected = (outlook.data?.outlook ?? []).map((p) => ({
    month: monthShort(p.month, language),
    spi3: null as number | null,
    projected: p.spi3,
    low: p.low,
    high: p.high,
  }));
  if (last) {
    last.projected = last.spi3;
    last.low = last.spi3;
    last.high = last.spi3;
  }
  const chart = [...history, ...projected];
  const sorted = [...(trends.data ?? [])].sort(
    (a, b) => b.wsviTrend.slope - a.wsviTrend.slope
  );

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.analysis')}
        title={t('nav.outlook')}
        subtitle={c(
          'Trend direction and a three-month drought outlook with widening confidence bands. The outlook is a screening signal, not a forecast guarantee.',
          'Direksyon ng takbo at tatlong buwang drought outlook na may lumalawak na confidence band. Ang pananaw ay screening signal, hindi garantiya.'
        )}
        actions={
          <Select value={unitId} onChange={(event) => setUnitId(event.target.value)} aria-label={c('Sub-watershed', 'Sub-watershed')}>
            {UNITS.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </Select>
        }
      />

      {outlook.isLoading && <Skeleton height={260} />}
      {outlook.data && (
        <div className="grid-4">
          <div className="surface" style={{ padding: 18 }}>
            <Kpi
              label={c('Direction', 'Direksyon')}
              value={
                <span
                  className={`delta ${outlook.data.trend.direction === 'rising' ? 'down' : outlook.data.trend.direction === 'declining' ? 'up' : 'flat'}`}
                  style={{ fontSize: 18 }}
                >
                  {outlook.data.trend.direction === 'rising'
                    ? '▲'
                    : outlook.data.trend.direction === 'declining'
                      ? '▼'
                      : '—'}{' '}
                  {outlook.data.trend.direction}
                </span>
              }
              note={`${c('significance', 'kahalagahan')} ${outlook.data.trend.significance}`}
            />
          </div>
          <div className="surface" style={{ padding: 18 }}>
            <Kpi label={c('Slope', 'Slope')} value={outlook.data.trend.slope.toFixed(2)} note={c('SPI-3 per month', 'SPI-3 kada buwan')} />
          </div>
          <div className="surface" style={{ padding: 18 }}>
            <Kpi
              label={c('Backtest error', 'Backtest error')}
              value={outlook.data.backtestError.toFixed(2)}
              note={c('mean absolute SPI points', 'mean absolute SPI points')}
            />
          </div>
          <div className="surface" style={{ padding: 18 }}>
            <Kpi
              label={c('Signal', 'Senyal')}
              value={<span style={{ fontSize: 17 }}>{outlook.data.elNinoSignal}</span>}
              note={c('from the latest SPI-3', 'mula sa pinakabagong SPI-3')}
            />
          </div>
        </div>
      )}

      <div className="surface" style={{ padding: 20 }}>
        <div className="section-title">
          <div>
            <h2>{unit?.name} · SPI-3</h2>
            <p className="small faint">
              {c(
                'Twelve months observed, three months projected with a widening band.',
                'Labindalawang buwang naobserbahan, tatlong buwang projected na may lumalawak na band.'
              )}
            </p>
          </div>
          <Chip tone="accent">{c('Outlook', 'Pananaw')}</Chip>
        </div>
        {chart.length > 0 && (
          <LineTrend
            data={chart}
            xKey="month"
            height={280}
            yDomain={[-3, 3]}
            series={[
              { key: 'spi3', label: c('Observed SPI-3', 'Naobserbahang SPI-3') },
              { key: 'projected', label: c('Projected', 'Projected'), dashed: true },
              { key: 'high', label: c('Upper band', 'Upper band'), dashed: true },
              { key: 'low', label: c('Lower band', 'Lower band'), dashed: true },
            ]}
          />
        )}
        <Banner tone="warn">
          {c(
            'The band widens with lead time. A projected crossing of -1.0 indicates drought pressure, but every outlook requires confirmation against the next composite.',
            'Lumalawak ang band sa tagal ng panahon. Ang projected na pagbaba sa -1.0 ay nagpapahiwatig ng drought pressure, ngunit kailangan ng kumpirmasyon sa susunod na composite ang bawat pananaw.'
          )}
        </Banner>
      </div>

      <section>
        <div className="section-title">
          <h2>{c('All units by trend', 'Lahat ng yunit ayon sa takbo')}</h2>
          <span className="small faint">
            <TrendingUp size={12} style={{ verticalAlign: -1 }} /> {c('Rising vulnerability first', 'Unang nakalista ang tumataas na kahinaan')}
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{c('Sub-watershed', 'Sub-watershed')}</th>
                <th>{c('WSVI trend', 'Takbo ng WSVI')}</th>
                <th>{c('Significance', 'Kahalagahan')}</th>
                <th>{c('Rainfall trend', 'Takbo ng ulan')}</th>
                <th>{c('NDVI trend', 'Takbo ng NDVI')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr
                  key={row.unitId}
                  className="clickable"
                  onClick={() => setUnitId(row.unitId)}
                >
                  <td className="primary">{row.unitName}</td>
                  <td>
                    <span className={`delta ${row.wsviTrend.direction === 'rising' ? 'down' : row.wsviTrend.direction === 'declining' ? 'up' : 'flat'}`}>
                      {row.wsviTrend.direction}
                    </span>
                  </td>
                  <td className="small muted">{row.wsviTrend.significance}</td>
                  <td className="small muted">{row.spiTrend.direction}</td>
                  <td className="small muted">{row.ndviTrend.direction}</td>
                  <td className="right">
                    <Chip tone="outline">{row.unitId === unitId ? c('Selected', 'Napili') : c('View', 'Tingnan')}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Trust
        source="CHIRPS · Open-Meteo · seasonal regression"
        date={monthShort('2026-11', language)}
        cadence={c('Monthly outlook', 'Buwanang pananaw')}
        confidence={c('Screening, not a forecast guarantee', 'Screening, hindi garantiya')}
      />
    </div>
  );
}
