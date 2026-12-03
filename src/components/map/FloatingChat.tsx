import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare, X } from 'lucide-react';
import { useI18n } from '@/i18n';
import { ChatPanel } from '@/components/chat/ChatPanel';

export function FloatingChat() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="map-hud hud-br" style={{ zIndex: 560 }}>
        <button
          type="button"
          className="glass"
          onClick={() => setOpen(true)}
          style={{
            borderRadius: 999,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--text-primary)',
            fontSize: 13,
          }}
        >
          <span style={{ color: 'var(--accent)' }}>
            <MessageSquare size={16} />
          </span>
          {t('chat.title')}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div
            className="map-hud"
            style={{ right: 16, bottom: 72, zIndex: 700, width: 'min(400px, calc(100vw - 32px))' }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
          >
            <div
              className="glass"
              style={{
                borderRadius: 20,
                padding: 16,
                height: 480,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div className="between" style={{ marginBottom: 8 }}>
                <div>
                  <div className="label">{t('chat.assistant')}</div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{t('chat.title')}</div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('common.close')}
                  onClick={() => setOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>
              <div style={{ flex: 1, minHeight: 0 }}>
                <ChatPanel compact />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
