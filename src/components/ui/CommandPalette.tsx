import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CornerDownLeft, Search } from 'lucide-react';
import { useUi } from '@/store/ui';
import { useSession } from '@/store/session';
import { useMap } from '@/store/map';
import { useI18n } from '@/i18n';
import { ADMIN_NAV, PUBLIC_NAV, DENR_NAV_GROUPS } from '@/app/nav';
import { UNITS } from '@/data/seed/geo';

interface Command {
  id: string;
  label: string;
  hint?: string;
  group: string;
  action: () => void;
}

export function CommandPalette() {
  const { t, c } = useI18n();
  const open = useUi((s) => s.commandOpen);
  const close = useUi((s) => s.closeCommand);
  const user = useSession((s) => s.user);
  const navigate = useNavigate();
  const selectUnit = useMap((s) => s.selectUnit);
  const dispatchAction = useMap((s) => s.dispatchAction);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const isDenr = !!user && (user.role === 'denr' || user.role === 'admin');

  const commands = useMemo<Command[]>(() => {
    const items: Command[] = [];
    PUBLIC_NAV.forEach((item) =>
      items.push({
        id: `nav-${item.to}`,
        label: t(item.labelKey),
        group: c('Pages', 'Mga pahina'),
        action: () => navigate(item.to),
      })
    );
    if (isDenr) {
      DENR_NAV_GROUPS.flatMap((g) => g.items).forEach((item) =>
        items.push({
          id: `nav-${item.to}`,
          label: t(item.labelKey),
          group: c('DENR operations', 'Operasyon ng DENR'),
          action: () => navigate(item.to),
        })
      );
    }
    if (user?.role === 'admin') {
      ADMIN_NAV.forEach((item) =>
        items.push({
          id: `nav-${item.to}`,
          label: t(item.labelKey),
          group: c('Administration', 'Administrasyon'),
          action: () => navigate(item.to),
        })
      );
    }
    UNITS.forEach((unit) =>
      items.push({
        id: `unit-${unit.id}`,
        label: unit.name,
        hint: c('Sub-watershed', 'Sub-watershed'),
        group: c('Sub-watersheds', 'Mga sub-watershed'),
        action: () => {
          selectUnit(unit.id);
          dispatchAction({ kind: 'fly', label: unit.name, unitId: unit.id });
          if (isDenr) navigate(`/app/watersheds/${unit.id}`);
          else navigate('/map');
        },
      })
    );
    return items;
  }, [t, c, navigate, isDenr, user, selectUnit, dispatchAction]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((item) => item.label.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, close]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="overlay"
          style={{ display: 'block' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            className="command"
            role="dialog"
            aria-modal="true"
            aria-label={t('common.searchShort')}
            style={{ margin: '10vh auto 0' }}
          >
            <div className="row" style={{ gap: 8, padding: '0 18px' }}>
              <Search size={17} style={{ color: 'var(--text-tertiary)' }} />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                placeholder={t('common.search')}
                aria-label={t('common.search')}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActive((i) => Math.min(filtered.length - 1, i + 1));
                  }
                  if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActive((i) => Math.max(0, i - 1));
                  }
                  if (event.key === 'Enter' && filtered[active]) {
                    filtered[active].action();
                    close();
                  }
                }}
              />
              <kbd className="mono faint" style={{ fontSize: 10 }}>ESC</kbd>
            </div>
            <ul role="listbox" aria-label={t('common.searchShort')}>
              {filtered.length === 0 && (
                <li className="small faint" style={{ padding: '12px 14px' }}>
                  {t('common.noResults')}
                </li>
              )}
              {filtered.map((item, index) => (
                <li key={item.id} role="option" aria-selected={index === active}>
                  <button
                    type="button"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => {
                      item.action();
                      close();
                    }}
                  >
                    {item.label}
                    {item.hint && <small>{item.hint}</small>}
                    {index === active && <CornerDownLeft size={12} style={{ marginLeft: 8 }} />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
