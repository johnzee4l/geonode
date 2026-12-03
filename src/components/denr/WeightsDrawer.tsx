import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { DriverKey, WeightValues } from '@/types/domain';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import {
  getWeightSets,
  setActiveWeightSet,
  updateWeights,
  resetWeights,
  setWsviActor,
} from '@/services/api/wsvi';
import { DRIVER_LABELS, normaliseWeights } from '@/services/engine/wsvi';
import { Button, Field, Select } from '@/components/ui/primitives';
import { Dialog } from '@/components/ui/Dialog';

const KEYS: DriverKey[] = [
  'spi3',
  'ndmiAnomaly',
  'waterDecline',
  'erosion',
  'canopyLoss',
  'bareSoil',
  'population',
  'cropland',
  'adaptiveGap',
];

export function WeightsButton({ onOpen }: { onOpen: () => void }) {
  const { c } = useI18n();
  return (
    <button
      type="button"
      className="glass"
      onClick={onOpen}
      style={{
        borderRadius: 999,
        padding: '10px 14px',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        color: 'var(--text-primary)',
        fontSize: 12.5,
      }}
    >
      <SlidersHorizontal size={14} style={{ color: 'var(--accent)' }} />
      {c('Model weights', 'Timbang ng modelo')}
    </button>
  );
}

export function WeightsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, c } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const sets = useQuery({ queryKey: ['weight-sets'], queryFn: getWeightSets });
  const [weights, setWeights] = useState<WeightValues | null>(null);
  const [saving, setSaving] = useState(false);
  const active = sets.data?.sets.find((s) => s.id === sets.data?.activeSetId);

  useEffect(() => {
    if (open && active) setWeights(active.weights);
  }, [open, active]);

  const normalised = weights ? normaliseWeights(weights) : null;

  const invalidate = () => {
    ['overview', 'map-month', 'wsvi', 'priority-sites', 'unit-history', 'weight-sets', 'island-series'].forEach(
      (key) => queryClient.invalidateQueries({ queryKey: [key] })
    );
  };

  const apply = async () => {
    if (!normalised) return;
    setSaving(true);
    try {
      if (user) setWsviActor(user.id);
      await updateWeights(normalised);
      invalidate();
      toast(c('Weights applied across the assessment.', 'Nailapat ang timbang sa buong pagtatasa.'), 'success');
      onClose();
    } catch {
      toast(c('Weights could not be applied.', 'Hindi nailapat ang timbang.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    setSaving(true);
    try {
      if (user) setWsviActor(user.id);
      const set = await resetWeights();
      setWeights(set.weights);
      invalidate();
      toast(c('Weights reset to the saved set.', 'Na-reset ang timbang sa naka-save na set.'), 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      wide
      title={c('WSVI weights', 'Timbang ng WSVI')}
      description={c(
        'Sliders auto-normalise to 1.0. Every change recomputes scores, classes, priority ranking and the overview rings immediately.',
        'Awtomatikong nag-normalise sa 1.0 ang slider. Agad na nagbabago ang iskor, kategorya, ranking at overview rings sa bawat pagbabago.'
      )}
      actions={
        <>
          <Button variant="ghost" onClick={reset} loading={saving} icon={<RotateCcw size={14} />}>
            {c('Reset to default', 'I-reset sa default')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button variant="primary" onClick={apply} loading={saving}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <div className="stack">
        <Field label={c('Named weight set', 'Pinangalanang weight set')} htmlFor="weight-set">
          <Select
            id="weight-set"
            value={sets.data?.activeSetId ?? 'default'}
            onChange={async (event) => {
              const set = await setActiveWeightSet(event.target.value);
              setWeights(set.weights);
              invalidate();
            }}
          >
            {(sets.data?.sets ?? []).map((set) => (
              <option key={set.id} value={set.id}>
                {set.name}
              </option>
            ))}
          </Select>
        </Field>
        {weights && normalised && (
          <div className="grid-2">
            <div className="stack">
              {KEYS.slice(0, 5).map((key) => (
                <div key={key} className="weight-row">
                  <span className="label">{DRIVER_LABELS[key]}</span>
                  <span className="val">{(normalised[key] * 100).toFixed(1)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={Math.round(weights[key] * 100)}
                    aria-label={DRIVER_LABELS[key]}
                    onChange={(event) =>
                      setWeights({ ...weights, [key]: Number(event.target.value) / 100 })
                    }
                  />
                </div>
              ))}
            </div>
            <div className="stack">
              {KEYS.slice(5).map((key) => (
                <div key={key} className="weight-row">
                  <span className="label">{DRIVER_LABELS[key]}</span>
                  <span className="val">{(normalised[key] * 100).toFixed(1)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={1}
                    value={Math.round(weights[key] * 100)}
                    aria-label={DRIVER_LABELS[key]}
                    onChange={(event) =>
                      setWeights({ ...weights, [key]: Number(event.target.value) / 100 })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="between surface" style={{ padding: '10px 14px' }}>
          <span className="small muted">{c('Total', 'Kabuuan')}</span>
          <span className="mono">100.0%</span>
        </div>
      </div>
    </Dialog>
  );
}
