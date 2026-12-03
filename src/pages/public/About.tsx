import { useQuery } from '@tanstack/react-query';
import { useI18n } from '@/i18n';
import { getLayers } from '@/services/api/geo';
import { DEFAULT_WEIGHTS } from '@/services/engine/wsvi';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';

const WEIGHT_ROWS = [
  { group: 'Hazard', items: [['Rainfall deficit via SPI-3', 0.15], ['Vegetation moisture stress via NDMI anomaly', 0.1], ['Surface-water decline', 0.1]] },
  { group: 'Sensitivity', items: [['Erosion risk', 0.1], ['Canopy loss', 0.1], ['Bare-soil fraction', 0.1]] },
  { group: 'Exposure', items: [['Population', 0.15], ['Cropland', 0.1]] },
  { group: 'Low adaptive capacity', items: [['Distance to a perennial source or storage', 0.1]] },
];

const GLOSSARY = [
  ['Drought', 'Tagtuyot'],
  ['Water scarcity', 'Kakulangan sa tubig'],
  ['River', 'Ilog'],
  ['Spring', 'Bukal'],
  ['Forest', 'Kagubatan'],
  ['Rain', 'Ulan'],
];

export default function About() {
  const { t, c } = useI18n();
  const layers = useQuery({ queryKey: ['layers'], queryFn: getLayers });

  return (
    <div className="page stack-32" style={{ maxWidth: 1080 }}>
      <PageHead
        kicker={c('Data and methodology', 'Datos at metodolohiya')}
        title={c('How this system reads the island', 'Paano binabasa ng sistema ang isla')}
        subtitle={c(
          'GeoNode is a screening and decision-support system for water security in Marinduque. It does not replace field survey, engineering design or community consultation.',
          'Ang GeoNode ay screening at decision-support system para sa seguridad ng tubig sa Marinduque. Hindi ito kapalit ng field survey, engineering design o konsultasyon sa komunidad.'
        )}
      />

      <section className="prose">
        <h2>{c('Purpose', 'Layunin')}</h2>
        <p>
          {c(
            'The system answers one question: where is water security at risk in Marinduque, why, who is exposed, and which intervention should come first? One analytical engine feeds two surfaces. The public surface shows generalised, published, plain-language results. The DENR surface shows detailed results, drivers, confidence and operational tools.',
            'Isang tanong ang sinasagot ng sistema: saan nasa panganib ang seguridad ng tubig sa Marinduque, bakit, sino ang apektado, at aling interbensyon ang dapat unahin? Isang analytical engine ang nagpapakain sa dalawang bahagi. Ang pampublikong bahagi ay nagpapakita ng pangkalahatan, nailathala at simpleng resulta. Ang DENR surface ay may detalyadong resulta, drivers, kumpiyansa at operational tools.'
          )}
        </p>
        <p>
          {c(
            'Every screen reads the same monthly assessment. A figure on the dashboard, in the map inspector, in a generated brief and in the assistant is computed from the same components, so numbers never disagree.',
            'Bawat screen ay gumagamit ng parehong buwanang pagtatasa. Ang figure sa dashboard, map inspector, generated brief at assistant ay mula sa parehong components, kaya hindi nagkakasalungat ang mga numero.'
          )}
        </p>
      </section>

      <section>
        <div className="section-title">
          <h2>{c('How the vulnerability index is produced', 'Paano ginagawa ang vulnerability index')}</h2>
          <Chip tone="accent">WSVI · 0–100</Chip>
        </div>
        <div className="prose">
          <p>
            {c(
              'Each sub-watershed receives a score from 0 to 100 every month, computed in the browser from component scores and adjustable weights. Classes are Low 0–24, Moderate 25–49, High 50–74 and Critical 75–100. Every score displays its top three drivers, found by ranking each indicator’s weighted contribution.',
              'Bawat sub-watershed ay may iskor mula 0 hanggang 100 kada buwan, kinukuwenta sa browser mula sa component scores at adjustable weights. Ang mga kategorya ay Mababa 0–24, Katamtaman 25–49, Mataas 50–74 at Kritikal 75–100. Bawat iskor ay may tatlong pangunahing driver, mula sa ranking ng weighted contribution ng bawat indicator.'
            )}
          </p>
        </div>
        <div className="surface" style={{ padding: 20, marginTop: 12 }}>
          {WEIGHT_ROWS.map((row) => (
            <div key={row.group} style={{ marginBottom: 12 }}>
              <div className="label">{row.group}</div>
              {row.items.map(([label, weight]) => (
                <div key={String(label)} className="between" style={{ padding: '4px 0' }}>
                  <span className="small muted">{label}</span>
                  <span className="mono small">{Number(weight).toFixed(2)}</span>
                </div>
              ))}
            </div>
          ))}
          <div className="between">
            <span className="small" style={{ color: 'var(--text-primary)' }}>{c('Total', 'Kabuuan')}</span>
            <span className="mono small">
              {Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0).toFixed(2)}
            </span>
          </div>
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>{c('Layer catalogue', 'Katalogo ng layer')}</h2>
          <span className="small faint">{c('Source labels shown in trust markers', 'Source label sa trust markers')}</span>
        </div>
        {layers.isLoading && <Skeleton height={200} />}
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{c('Layer', 'Layer')}</th>
                <th>{t('common.source')}</th>
                <th>{t('common.cadence')}</th>
                <th>{t('common.resolution')}</th>
                <th>{c('Visibility', 'Visibility')}</th>
              </tr>
            </thead>
            <tbody>
              {(layers.data ?? []).map((layer) => (
                <tr key={layer.id}>
                  <td>
                    <span className="primary">{layer.label}</span>
                  </td>
                  <td>{layer.source}</td>
                  <td>{layer.cadence}</td>
                  <td>{layer.resolution}</td>
                  <td>
                    <Chip tone={layer.visibility === 'public' ? 'gain' : 'outline'}>
                      {layer.visibility === 'public' ? c('Public', 'Publiko') : 'DENR'}
                    </Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid-2">
        <div>
          <h2>{c('Limitations', 'Mga limitasyon')}</h2>
          <ul className="bullets" style={{ marginTop: 10 }}>
            <li>
              {c(
                'WSVI is a remote-sensing screening product, not a water balance model or an engineering assessment.',
                'Ang WSVI ay screening product mula sa remote sensing, hindi water balance model o engineering assessment.'
              )}
            </li>
            <li>
              {c(
                'Geology is unavailable, so recharge and retention zones carry reduced confidence and a requires-field-validation tag.',
                'Wala ang geology, kaya may mababang kumpiyansa ang recharge at retention zones at may requires-field-validation tag.'
              )}
            </li>
            <li>
              {c(
                'Cloud cover leaves gaps. Gaps are shown as no usable observation and are never interpolated silently.',
                'May butas ang cloud cover. Ipinapakita ang mga ito bilang walang magamit na obserbasyon at hindi kailanman tahimik na ini-interpolate.'
              )}
            </li>
            <li>
              {c(
                'Population and cropland exposure use PSA boundaries and WorldPop, which carry their own uncertainty.',
                'Ang population at cropland exposure ay gumagamit ng PSA boundaries at WorldPop, na may sariling uncertainty.'
              )}
            </li>
            <li>
              {c(
                'The drought outlook is presented as an outlook, never a guarantee. Confidence bands widen with lead time.',
                'Ang drought outlook ay pananaw lamang, hindi garantiya. Lumalaki ang confidence band habang tumatagal ang panahon.'
              )}
            </li>
          </ul>
        </div>
        <div>
          <h2>{c('Access and review', 'Access at review')}</h2>
          <ul className="bullets" style={{ marginTop: 10 }}>
            <li>
              {c(
                'Public pages show published results only. Detailed datasets, review queues and operational tools require a DENR account.',
                'Ang pampublikong pahina ay nagpapakita lamang ng nailathalang resulta. Ang detalyadong datos, review queue at operational tool ay kailangan ng DENR account.'
              )}
            </li>
            <li>
              {c(
                'Recommendations move through Suggested, Reviewed, Approved and Rejected. A note is required for every status change, and each one is written to the audit log.',
                'Ang rekomendasyon ay dumadaan sa Suggested, Reviewed, Approved at Rejected. Kailangan ang tala sa bawat pagbabago ng status, at nakatala ito sa audit log.'
              )}
            </li>
            <li>
              {c(
                'Reports move through Draft, In review, Approved and Published. Only approved reports can be published.',
                'Ang ulat ay dumadaan sa Draft, In review, Approved at Published. Tanging aprubadong ulat lamang ang maaaring ilathala.'
              )}
            </li>
          </ul>
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>{c('Glossary used by the assistant', 'Glossary ng assistant')}</h2>
        </div>
        <div className="row-wrap">
          {GLOSSARY.map(([en, tl]) => (
            <Chip key={en} tone="outline">
              {en} · {tl}
            </Chip>
          ))}
        </div>
      </section>

      <section>
        <h2>{c('Attribution', 'Attribution')}</h2>
        <div className="prose" style={{ marginTop: 8 }}>
          <p>
            Sentinel-2 L2A (NDVI, NDMI, BSI, NBR, MNDWI) · CHIRPS · Open-Meteo and Open-Meteo
            Marine · ERA5-Land · Copernicus DEM · SoilGrids · ESA WorldCover · JRC Global Surface
            Water · PSA barangay boundaries · WorldPop · NOAA Oceanic Niño Index · OpenStreetMap
            contributors · Esri World Imagery and Canvas basemaps.
          </p>
        </div>
        <Banner tone="accent">
          {c(
            'Basemap tiles are served by Esri under its public tile terms. Analysis layers are redrawn from the monthly assessment and carry the source and date shown in their trust markers.',
            'Ang basemap tiles ay mula sa Esri sa ilalim ng public tile terms nito. Ang analysis layers ay mula sa buwanang pagtatasa at may source at petsang nakalagay sa trust markers.'
          )}
        </Banner>
      </section>

      <div className="trust">
        <Trust source="DENR-PENRO Marinduque" date={c('Revised December 2026', 'Binago Disyembre 2026')} cadence={c('Monthly assessment', 'Buwanang pagtatasa')} />
      </div>
    </div>
  );
}
