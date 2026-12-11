import { useCallback, useState } from 'react';
import { db } from '../api/sheets.js';
import { useConfirm, useToast } from '../components/Overlay.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { copyText } from '../utils/clipboard.js';
import { blocked, saved } from '../utils/local.js';

export default function useWallActions({ id, wall, listRef, setList, reload }) {
  const { user, guardWrite } = useAuth();
  const { t, tErr } = useSettings();
  const toast = useToast();
  const confirm = useConfirm();
  const me = user.weimingId;
  const name = wall?.username || '';
  const [savedIds, setSavedIds] = useState(() => new Set(saved.list(me).map((s) => s.id)));
  const [isBlocked, setBlocked] = useState(() => blocked.has(me, id));

  const copy = useCallback(
    async (text, msg) => {
      if (await copyText(text)) toast.success(msg);
      else toast.error(t('auth.copyFailed'));
    },
    [toast, t]
  );
  const copyId = useCallback(() => copy(id, t('toast.idCopied')), [copy, id, t]);
  const onCopy = useCallback((c) => copy(c.text, t('app.textCopied')), [copy, t]);

  const onSave = useCallback(
    (c) => {
      if (saved.has(me, c.id)) {
        saved.remove(me, c.id);
        toast.info(t('app.unsaved'));
      } else {
        saved.add(me, { id: c.id, wallId: c.wallId, text: c.text, createdAt: c.createdAt, username: name, savedAt: Date.now() });
        toast.success(t('app.saved'));
      }
      setSavedIds(new Set(saved.list(me).map((s) => s.id)));
    },
    [me, name, toast, t]
  );

  const onPin = useCallback(
    async (c) => {
      const prev = listRef.current;
      const on = !c.pinned;
      setList(prev.map((x) => ({ ...x, pinned: x.id === c.id ? on : on ? false : x.pinned })));
      try {
        await guardWrite({ wallId: id });
        await db.setPinned(id, c.id, on);
        toast.success(t(on ? 'app.pinnedToast' : 'app.unpinnedToast'));
      } catch (e) {
        setList(prev);
        toast.error(tErr(e));
      }
    },
    [id, listRef, setList, guardWrite, toast, t, tErr]
  );

  const restore = useCallback(
    async (c) => {
      try {
        await guardWrite({ wallId: id });
        await db.restoreConfession(id, c.id);
        setList((l) => (l.some((x) => x.id === c.id) ? l : [...l, c]));
        toast.info(t('app.del.restored'));
      } catch (e) {
        toast.error(tErr(e));
      }
    },
    [id, setList, guardWrite, toast, t, tErr]
  );

  const onDelete = useCallback(
    async (c) => {
      const ok = await confirm({ title: t('app.del.title'), body: t('app.del.body'), danger: true, confirmText: t('common.delete') });
      if (!ok) return;
      const prev = listRef.current;
      setList(prev.filter((x) => x.id !== c.id));
      try {
        await guardWrite({ wallId: id });
        await db.deleteConfession(id, c.id);
        toast.success(t('app.del.done'), { action: { label: t('app.undo'), onClick: () => restore(c) } });
      } catch (e) {
        setList(prev);
        toast.error(tErr(e));
      }
    },
    [confirm, id, listRef, setList, guardWrite, toast, t, tErr, restore]
  );

  const sendReply = useCallback(
    async (c, text) => {
      try {
        await guardWrite({ wallId: id });
        const r = await db.addReply({ confessionId: c.id, authorId: me, text });
        setList((l) => l.map((x) => (x.id === c.id ? { ...x, reply: r } : x)));
        toast.success(t('app.reply.done'));
        return true;
      } catch (e) {
        toast.error(tErr(e));
        if (e.code === 'exists') {
          reload(true);
          return true;
        }
        return false;
      }
    },
    [id, me, setList, guardWrite, toast, t, tErr, reload]
  );

  const toggleBlock = useCallback(async () => {
    if (isBlocked) {
      blocked.remove(me, id);
      setBlocked(false);
      toast.info(t('app.block.removed'));
      return;
    }
    const ok = await confirm({ title: t('app.block.title'), body: t('app.block.body'), danger: true, confirmText: t('app.block.do') });
    if (!ok) return;
    blocked.add(me, { username: name, weimingId: id, at: Date.now() });
    setBlocked(true);
    toast.success(t('app.block.done'));
  }, [isBlocked, me, id, name, confirm, toast, t]);

  return { savedIds, isBlocked, copyId, onCopy, onSave, onPin, onDelete, sendReply, toggleBlock };
}
