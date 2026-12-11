import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import Button from './Button.jsx';

/* ------------------------------- Modal ------------------------------- */
export function Modal({ open, onClose, title, children, footer, dismissible = true }) {
  const { t } = useSettings();
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const box = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
      return undefined;
    }
    if (mounted) {
      setLeaving(true);
      const id = setTimeout(() => {
        setMounted(false);
        setLeaving(false);
      }, 220);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [open]); // eslint-disable-line

  useEffect(() => {
    if (!mounted) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e) => {
      if (e.key === 'Escape' && dismissible) closeRef.current?.();
    };
    window.addEventListener('keydown', key);
    if (!box.current?.contains(document.activeElement)) box.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', key);
    };
  }, [mounted, dismissible]);

  if (!mounted) return null;
  return createPortal(
    <div className={`modal-root ${leaving ? 'modal-root--leaving' : ''}`}>
      <div className="modal-backdrop" onClick={() => dismissible && onClose?.()} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <div className="modal__grip" aria-hidden="true" />
        {(title || dismissible) && (
          <div className="modal__head">
            <h3>{title}</h3>
            {dismissible && (
              <button type="button" className="icon-btn icon-btn--sm" onClick={onClose} aria-label={t('common.close')}>
                <X size={20} />
              </button>
            )}
          </div>
        )}
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__foot">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------- Toast ------------------------------- */
const ToastCtx = createContext(null);
let seq = 0;
const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

export function ToastProvider({ children }) {
  const { t } = useSettings();
  const [items, setItems] = useState([]);

  const dismiss = useCallback((id) => {
    setItems((s) => s.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 220);
  }, []);

  const push = useCallback(
    (type, message, opts = {}) => {
      const id = ++seq;
      setItems((s) => [...s.slice(-2), { id, type, message, action: opts.action }]);
      if (type === 'error') feedback.error();
      else if (type === 'success') feedback.success();
      setTimeout(() => dismiss(id), opts.duration ?? (opts.action ? 5200 : 3200));
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      show: push,
      success: (m, o) => push('success', m, o),
      error: (m, o) => push('error', m, o),
      info: (m, o) => push('info', m, o),
      dismiss,
    }),
    [push, dismiss]
  );

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((it) => {
          const Icon = ICONS[it.type] || Info;
          return (
            <div key={it.id} className={`toast toast--${it.type} ${it.leaving ? 'toast--leaving' : ''}`}>
              <Icon size={18} className="toast__icon" />
              <span className="toast__msg">{it.message}</span>
              {it.action && (
                <button
                  type="button"
                  className="toast__action"
                  onClick={() => {
                    it.action.onClick?.();
                    dismiss(it.id);
                  }}
                >
                  {it.action.label}
                </button>
              )}
              <button type="button" className="toast__x" onClick={() => dismiss(it.id)} aria-label={t('common.close')}>
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ------------------------------ Confirm ------------------------------ */
const ConfirmCtx = createContext(null);

export function ConfirmProvider({ children }) {
  const { t } = useSettings();
  const [st, setSt] = useState(null);
  const [open, setOpen] = useState(false);

  const confirm = useCallback(
    (opts) =>
      new Promise((res) => {
        setSt({ opts, res });
        setOpen(true);
      }),
    []
  );

  const close = (v) => {
    setOpen(false);
    st?.res(v);
  };
  const o = st?.opts || {};

  return (
    <ConfirmCtx.Provider value={confirm}>
      {children}
      <Modal
        open={open}
        onClose={() => close(false)}
        title={o.title}
        footer={
          <div className="row" style={{ '--gap': 'var(--s-3)' }}>
            <Button variant="ghost" block onClick={() => close(false)}>
              {o.cancelText || t('common.cancel')}
            </Button>
            <Button variant={o.danger ? 'danger' : 'primary'} block onClick={() => close(true)}>
              {o.confirmText || t('common.confirm')}
            </Button>
          </div>
        }
      >
        {o.body && <p>{o.body}</p>}
      </Modal>
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);
