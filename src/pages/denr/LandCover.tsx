import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trees } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getLandCover } from '@/services/api/landcover';
import { LAND_COVER_COLORS, type LandCoverClass } from '@/data/seed/landcover';
import { UNITS } from '@/data/seed/geo';
import { nf } from '@/lib/format';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';

const W = 620;
const H = 400;

export default function LandCover() {
  const { t, c } = useI18n();
  const [active, setActive] = useState<LandCoverClass | null>(null);
  const data = useQuery({ queryKey: ['land-cover'], queryFn: getLandCover });

  const bounds = useMemo(() => {
    const coords = UNITS.flatMap((unit) => unit.geometry.coordinates[0]);
    return {
      minLng: Math.min(...coords.map((c) => c[0])),
      maxLng: Math.max(...coords.map((c) => c[0])),
      minLat: Math.min(...coords.map((c) => c[1])),
      maxLat: Math.max(...coords.map((c) => c[1])),
    };
  }, []);

  const project = (lng: number, lat: number) => {
    const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * (W - 40) + 20;
    const y = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * (H - 40) + 20;
    return [x, y] as const;
  };

  const unitRows = useMemo(() => {
    if (!data.data) return [];
    return UNITS.map((unit) => {
      const rows2021 = data.data.rows.filter((r) => r.unitId === unit.id && r.year === 2021);
      const rows2015 = data.data.rows.filter((r) => r.unitId === unit.id && r.year === 2015);
      const forest2021 = rows2021.find((r) => r.class === 'Forest')?.share ?? 0;
      const forest2015 = rows2015.find((r) => r.class === 'Forest')?.share ?? 0;
      const dominant = data.data.dominant[unit.id] as LandCoverClass;
      return {
        unitId: unit.id,
        name: unit.name,
        dominant,
        forest2021,
        forestChange: forest2021 - forest2015,
        cropland: rows2021.find((r) => r.class === 'Cropland')?.share ?? 0,
        bare: rows2021.find((r) => r.class === 'Bare and built')?.share ?? 0,
      };
    });
  }, [data.data]);

  const columns: Column<(typeof unitRows)[number]>[] = [
    {
      key: 'name',
      header: c('Sub-watershed', 'Sub-watershed'),
      render: (row) => <span className="primary">{row.name}</span>,
      sortValue: (row) => row.name,
    },
    {
      key: 'dominant',
      header: c('Dominant class', 'Pangunahing kategorya'),
      render: (row) => (
        <span className="row" style={{ gap: 6 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: LAND_COVER_COLORS[row.dominant],
              display: 'inline-block',
            }}
          />
          {row.dominant}
        </span>
      ),
      sortValue: (row) => row.dominant,
    },
    {
      key: 'forest',
      header: c('Forest share', 'Bahagi ng kagubatan'),
      align: 'right',
      render: (row) => <span className="mono">{row.forest2021}%</span>,
      sortValue: (row) => row.forest2021,
    },
    {
      key: 'change',
      header: c('Forest change 2015–2021', 'Pagbabago ng kagubatan 2015–2021'),
      align: 'right',
      render: (row) => (
        <span className={`delta ${row.forestChange < 0 ? 'down' : 'up'}`}>
          {row.forestChange > 0 ? '▲' : '▼'} {Math.abs(row.forestChange).toFixed(1)} pp
        </span>
      ),
      sortValue: (row) => row.forestChange,
    },
    {
      key: 'cropland',
      header: c('Cropland', 'Taniman'),
      align: 'right',
      render: (row) => <span className="mono">{row.cropland}%</span>,
      sortValue: (row) => row.cropland,
    },
    {
      key: 'bare',
      header: c('Bare and built', 'Bare at built'),
      align: 'right',
      render: (row) => <span className="mono">{row.bare}%</span>,
      sortValue: (row) => row.bare,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.analysis')}
        title={t('nav.landCover')}
        subtitle={c(
          'Land-cover composition at 10 m for 2015 and 2021, by sub-watershed. Hover a unit to read its dominant class; select a class to isolate it.',
          'Komposisyon ng land cover sa 10 m para sa 2015 at 2021, ayon sa sub-watershed. I-hover ang yunit para sa dominant class; piliin ang kategorya para ihiwalay ito.'
        )}
      />

      {data.isLoading && <Skeleton height={420} />}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="surface" style={{ padding: 16 }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            style={{ width: '100%', height: 'auto', display: 'block' }}
            role="img"
            aria-label={c('Dominant land-cover class by sub-watershed, 2021', 'Pangunahing land cover ayon sa sub-watershed, 2021')}
          >
            <defs>
              <filter id="lc-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {UNITS.map((unit) => {
              const dominant = (data.data?.dominant[unit.id] ?? 'Other vegetation') as LandCoverClass;
              const dim = active !== null && dominant !== active;
              const points = unit.geometry.coordinates[0]
                .map(([lng, lat]) => project(lng, lat).join(','))
                .join(' ');
              return (
                <polygon
                  key={unit.id}
                  points={points}
                  fill={LAND_COVER_COLORS[dominant]}
                  fillOpacity={dim ? 0.12 : 0.82}
                  stroke="var(--surface-0)"
                  strokeWidth={1.2}
                  style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s' }}
                  onClick={() => setActive(dim || active === dominant ? null : dominant)}
                >
                  <title>
                    {unit.name} · {dominant}
                    {data.data
                      ? `${
                          data.data.rows.find(
                            (r) => r.unitId === unit.id && r.year === 2021 && r.class === dominant
                          )?.share ?? 0
                        }%`
                      : ''}
                  </title>
                </polygon>
              );
            })}
          </svg>
          <div className="row-wrap" style={{ marginTop: 10, gap: 6 }}>
            {(Object.keys(LAND_COVER_COLORS) as LandCoverClass[]).map((klass) => (
              <button
                key={klass}
                type="button"
                className={`chip ${active === klass ? 'chip-accent' : 'chip-outline'}`}
                onClick={() => setActive(active === klass ? null : klass)}
                style={{ cursor: 'pointer' }}
              >
                <span
                  className="dot"
                  style={{ background: LAND_COVER_COLORS[klass] }}
                />
                {klass}
              </button>
            ))}
          </div>
        </div>

        <div className="stack">
          <div className="surface" style={{ padding: 20 }}>
            <div className="section-title">
              <div>
                <h2>{c('Island totals', 'Kabuuan ng isla')}</h2>
                <p className="small faint">{c('Hectares, 2015 and 2021', 'Ektarya, 2015 at 2021')}</p>
              </div>
              <Trees size={17} className="faint" />
            </div>
            {(data.data?.totals ?? []).map((row) => {
              const max = Math.max(...(data.data?.totals ?? []).map((x) => x.area2021));
              return (
                <div key={row.class} style={{ marginBottom: 12 }}>
                  <div className="between small">
                    <span>{row.class}</span>
                    <span className="mono">{nf(row.area2021)} ha</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 999, marginTop: 4 }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${(row.area2021 / max) * 100}%`,
                        background: LAND_COVER_COLORS[row.class as LandCoverClass],
                        borderRadius: 999,
                      }}
                    />
                  </div>
                  <div className="small faint" style={{ marginTop: 2 }}>
                    {row.changeHa >= 0 ? '+' : ''}
                    {nf(row.changeHa)} ha · 2015: {nf(row.area2015)} ha
                  </div>
                </div>
              );
            })}
          </div>
          <Banner tone="warn">
            {c(
              'Class areas are modelled from ESA WorldCover and the tree-cover layer. Boundaries between forest and other vegetation are soft and should not be read as cadastral.',
              'Ang lawak ng kategorya ay mula sa ESA WorldCover at tree-cover layer. Malabo ang hangganan ng kagubatan at iba pang vegetation at hindi ito cadastral.'
            )}
          </Banner>
        </div>
      </div>

      <DataTable
        rows={unitRows}
        columns={columns}
        rowKey={(row) => row.unitId}
        searchable
        getSearchText={(row) => `${row.name} ${row.dominant}`}
        csvName="land-cover"
        pageSize={11}
        initialSort={{ key: 'change', dir: 'asc' }}
      />

      <Trust
        source="ESA WorldCover · Sentinel-2 · Hansen tree cover"
        date="2021"
        resolution={c('10 m', '10 m')}
        cadence={c('2015 and 2021 epochs', '2015 at 2021 epoch')}
      />
    </div>
  );
}
