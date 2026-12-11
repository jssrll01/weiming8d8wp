import { useCallback, useEffect, useState } from 'react';
import { db } from '../api/sheets.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { useToast } from '../components/Overlay.jsx';
import { uid as makeId } from '../utils/crypto.js';
import { queue } from '../utils/local.js';
import useOnline from './useOnline.js';

export const HOLD_MS = 4600;
const subs = new Set();
let busy = false;
let sentTotal = 0;
const notify = () => subs.forEach((f) => f());
const soft = (e) => e?.code === 'network' || e?.code === 'rate';

export default function useOutbox() {
  const { user, guardWrite } = useAuth();
  const { t, tErr } = useSettings();
  const toast = useToast();
  const online = useOnline();
  const me = user?.weimingId;
  const [items, setItems] = useState(() => queue.list(me));
  const [sent, setSent] = useState(sentTotal);

  useEffect(() => {
    const fn = () => {
      setItems(queue.list(me));
      setSent(sentTotal);
    };
    fn();
    subs.add(fn);
    return () => subs.delete(fn);
  }, [me]);

  const flush = useCallback(async () => {
    if (!me || busy || !navigator.onLine) return 0;
    const due = queue.list(me).filter((it) => (it.holdUntil || 0) <= Date.now()).reverse();
    if (!due.length) return 0;
    busy = true;
    let n = 0;
    try {
      for (const it of due) {
        try {
          await guardWrite({ wallId: it.wallId });
          if (!queue.has(me, it.tempId)) continue;
          await db.addConfession({ wallId: it.wallId, authorId: me, text: it.text });
          queue.remove(me, it.tempId);
          n += 1;
        } catch (e) {
          if (soft(e)) break;
          queue.remove(me, it.tempId);
          toast.error(tErr(e));
        }
      }
    } finally {
      busy = false;
      sentTotal += n;
      notify();
    }
    if (n) toast.success(t('app.queue.sent', { n }));
    return n;
  }, [me, guardWrite, toast, t, tErr]);

  useEffect(() => {
    if (online) flush();
  }, [online, flush]);

  // status is checked now (when online) and again right before the real write
  const send = useCallback(
    async (wallId, text, { onUndo } = {}) => {
      if (navigator.onLine) {
        try {
          await guardWrite({ wallId });
        } catch (e) {
          if (!soft(e)) throw e;
        }
      }
      const it = { tempId: makeId('q'), wallId, text, createdAt: Date.now(), holdUntil: Date.now() + HOLD_MS };
      queue.add(me, it);
      notify();
      toast.success(navigator.onLine ? t('app.sent.hold') : t('app.queue.saved'), {
        duration: HOLD_MS - 400,
        action: {
          label: t('app.undo'),
          onClick: () => {
            if (queue.remove(me, it.tempId)) {
              notify();
              onUndo?.(text);
              toast.info(t('app.undone'));
            }
          },
        },
      });
      setTimeout(() => flush(), HOLD_MS + 150);
      return it;
    },
    [me, guardWrite, toast, t, flush]
  );

  return { items, sent, send, flush };
}
