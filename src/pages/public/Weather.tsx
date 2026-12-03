import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Anchor, CloudRain, Droplets, Sun, Wind } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getWeather } from '@/services/api/indicators';
import { MUNICIPALITIES } from '@/data/seed/geo';
import { dateShort, monthShort, relativeTime } from '@/lib/format';
import {
  Banner,
  Kpi,
  PageHead,
  Select,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';
import { AreaTrend, LineTrend } from '@/components/ui/charts';

export default function Weather() {
  const { t, c, language } = useI18n();
  const [municipalityId, setMunicipalityId] = useState('boac');
  const weather = useQuery({
    queryKey: ['weather', municipalityId],
    queryFn: () => getWeather(municipalityId),
  });

  const data = weather.data;
  const current = data?.current;

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Conditions', 'Kalagayan')}
        title={t('nav.weather')}
        subtitle={c(
          'Current conditions, hourly and seven-day forecast, rainfall history, air quality and marine conditions for Marinduque.',
          'Kasalukuyang kalagayan, hourly at pitong araw na forecast, kasaysayan ng ulan, kalidad ng hangin at kalagayan ng dagat sa Marinduque.'
        )}
        actions={
          <Select
            value={municipalityId}
            onChange={(event) => setMunicipalityId(event.target.value)}
            aria-label={t('common.municipality')}
            style={{ width: 200 }}
          >
            {MUNICIPALITIES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        }
      />

      {weather.isLoading && <Skeleton height={260} />}

      {data && current && (
        <>
          <div className="grid-4">
            <div className="surface" style={{ padding: 20 }}>
              <div className="row" style={{ gap: 12 }}>
                <Sun size={22} style={{ color: 'var(--data-warn)' }} />
                <div>
                  <div className="label">{c('Right now', 'Ngayon')}</div>
                  <div className="metric-xl" style={{ fontSize: 44 }}>
                    {current.tempC.toFixed(1)}°
                  </div>
                  <div className="small muted">{current.condition}</div>
                </div>
              </div>
              <div className="small faint" style={{ marginTop: 8 }}>
                {c('Feels like', 'Pakiramdam')} {current.feelsLikeC.toFixed(1)}°C ·{' '}
                {relativeTime(data.updatedAt, language)}
              </div>
            </div>
            <Kpi
              label={c('Rain today', 'Ulan ngayon')}
              value={`${current.rainfallMm.toFixed(1)} mm`}
              note={`${c('Humidity', 'Halumigmig')} ${current.humidity}%`}
            />
            <Kpi
              label={c('Wind', 'Hangin')}
              value={`${current.windKph} km/h`}
              note={`${current.windDir} · UV ${current.uv}`}
            />
            <Kpi
              label={c('Air quality', 'Kalidad ng hangin')}
              value={data.airQuality.aqi}
              note={`${data.airQuality.label} · PM2.5 ${data.airQuality.pm25} µg/m³`}
            />
          </div>

          <div className="grid-2">
            <div className="surface" style={{ padding: 20 }}>
              <div className="section-title">
                <div>
                  <h2>{c('Next 24 hours', 'Susunod na 24 oras')}</h2>
                  <p className="small faint">{c('Hourly temperature and rain chance', 'Temperatura at tsansang umulan kada oras')}</p>
                </div>
              </div>
              <LineTrend
                data={data.hourly.map((h) => ({
                  time: h.time,
                  temp: h.tempC,
                  rain: h.rainChance,
                }))}
                xKey="time"
                height={220}
                series={[{ key: 'temp', label: c('Temperature', 'Temperatura') }]}
              />
              <div className="row" style={{ justifyContent: 'space-between', marginTop: 8 }}>
                {[0, 6, 12, 18].map((i) => (
                  <span key={i} className="small faint">
                    {data.hourly[i]?.time} · {data.hourly[i]?.rainChance}% {c('rain', 'ulan')}
                  </span>
                ))}
              </div>
            </div>
            <div className="surface" style={{ padding: 20 }}>
              <div className="section-title">
                <div>
                  <h2>{c('Seven-day forecast', 'Pitong araw na forecast')}</h2>
                  <p className="small faint">{c('Daily range and rain chance', 'Saklaw ng temperatura at tsansa ng ulan')}</p>
                </div>
              </div>
              {data.daily.map((day) => (
                <div className="list-row" key={day.date}>
                  <div style={{ width: 92 }}>
                    <div style={{ fontSize: 13 }}>{dateShort(day.date, language)}</div>
                    <div className="small faint">{day.condition}</div>
                  </div>
                  <div className="grow" />
                  <span className="mono small">
                    {day.minC.toFixed(1)}° / {day.maxC.toFixed(1)}°
                  </span>
                  <div className="row" style={{ gap: 4, width: 96, justifyContent: 'flex-end' }}>
                    <CloudRain size={13} className="faint" />
                    <span className="small faint">{day.rainChance}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="surface" style={{ padding: 20 }}>
              <div className="section-title">
                <div>
                  <h2>{c('Rainfall history', 'Kasaysayan ng ulan')}</h2>
                  <p className="small faint">{c('Last 12 months against the seasonal normal', 'Nakaraang 12 buwan kumpara sa normal')}</p>
                </div>
                <Droplets size={18} className="faint" />
              </div>
              <AreaTrend
                data={data.rainfallHistory.map((row) => ({
                  month: monthShort(row.month, language),
                  actual: row.rainfallMm,
                  normal: row.normalMm,
                }))}
                xKey="month"
                yKey="actual"
                secondaryKey="normal"
                height={230}
                unit="mm"
              />
              <div className="row" style={{ gap: 16, marginTop: 6 }}>
                <span className="small faint">— {c('Actual', 'Aktwal')}</span>
                <span className="small faint">– – {c('Normal', 'Normal')}</span>
              </div>
            </div>
            <div className="stack">
              <div className="surface" style={{ padding: 20 }}>
                <div className="section-title">
                  <div>
                    <h2>{c('Marine conditions', 'Kalagayan ng dagat')}</h2>
                    <p className="small faint">{c('Near the municipal landing sites', 'Malapit sa mga landing site ng munisipyo')}</p>
                  </div>
                  <Anchor size={18} className="faint" />
                </div>
                <div className="grid-2" style={{ gap: 12 }}>
                  <div>
                    <div className="label">{c('Wave height', 'Taas ng alon')}</div>
                    <div className="kpi-value">{data.marine.waveM.toFixed(1)} m</div>
                  </div>
                  <div>
                    <div className="label">{c('Swell', 'Swell')}</div>
                    <div className="kpi-value">{data.marine.swellM.toFixed(1)} m</div>
                  </div>
                  <div>
                    <div className="label">{c('Water temperature', 'Temperatura ng tubig')}</div>
                    <div className="kpi-value">{data.marine.waterTempC.toFixed(1)}°C</div>
                  </div>
                  <div>
                    <div className="label">{c('Tide', 'Kataas ng tubig')}</div>
                    <div className="kpi-value">{data.marine.tide}</div>
                  </div>
                </div>
                <p className="small muted" style={{ marginTop: 10 }}>
                  {data.marine.note}
                </p>
              </div>
              <div className="surface" style={{ padding: 20 }}>
                <div className="section-title">
                  <div>
                    <h2>{c('Drought outlook', 'Pananaw sa tagtuyot')}</h2>
                    <p className="small faint">{c('Simplified outlook from the seasonal assessment', 'Simpleng pananaw mula sa seasonal assessment')}</p>
                  </div>
                  <Wind size={18} className="faint" />
                </div>
                <p className="small muted">{data.outlook}</p>
                <Banner tone="accent">
                  {c(
                    'Outlook, not a guarantee. Rainfall in Marinduque remains highly variable between the western and eastern coasts.',
                    'Pananaw lamang, hindi garantiya. Malaki pa rin ang pagkakaiba ng ulan sa kanluran at silangang baybayin ng Marinduque.'
                  )}
                </Banner>
              </div>
            </div>
          </div>

          <div className="surface" style={{ padding: 20 }}>
            <div className="between">
              <div>
                <div className="label">{c('Air quality detail', 'Detalye ng kalidad ng hangin')}</div>
                <div className="row" style={{ gap: 24, marginTop: 8 }}>
                  <span className="small">
                    PM2.5 <span className="mono">{data.airQuality.pm25}</span>
                  </span>
                  <span className="small">
                    PM10 <span className="mono">{data.airQuality.pm10}</span>
                  </span>
                  <span className="small">
                    O₃ <span className="mono">{data.airQuality.o3}</span>
                  </span>
                </div>
              </div>
              <span className="chip chip-gain">{data.airQuality.label}</span>
            </div>
            <div className="trust" style={{ marginTop: 10 }}>
              <Trust
                source="Open-Meteo · ERA5-Land · CHIRPS"
                date={relativeTime(data.updatedAt, language)}
                cadence={c('Hourly', 'Kada oras')}
              />
            </div>
          </div>
        </>
      )}
      {weather.isError && (
        <Banner tone="warn">
          {c('Weather is temporarily unavailable. Try again shortly.', 'Pansamantalang hindi available ang panahon. Subukan muli.')}
        </Banner>
      )}
    </div>
  );
}
