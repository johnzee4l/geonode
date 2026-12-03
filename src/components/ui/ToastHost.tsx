import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { useUi } from '@/store/ui';

export function ToastHost() {
  const { toasts, dismissToast } = useUi();
  return (
    <div className="toast-host" aria-live="polite" role="status">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            className={`toast ${toast.kind}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          >
            <span className="toast-icon">
              {toast.kind === 'error' ? (
                <AlertTriangle size={16} />
              ) : toast.kind === 'success' ? (
                <Check size={16} />
              ) : (
                <Info size={16} />
              )}
            </span>
            <span className="grow">{toast.message}</span>
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismissToast(toast.id)}
              style={{ background: 'none', border: 0, color: 'var(--text-tertiary)' }}
            >
              <X size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
