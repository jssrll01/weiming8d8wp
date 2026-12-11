import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, Bookmark, Check, ChevronRight, Clock, Copy, Download, Eraser, Fingerprint, Info, KeyRound, Languages, Lock, LogOut, Palette, Play, RotateCcw, ScrollText, ShieldCheck, Smartphone, Trash2, UserX, Waves, X } from 'lucide-react';
import Button from '../components/Button.jsx';
import { Checkbox, PasswordField, PinInput, Segmented, Select, Toggle } from '../components/Field.jsx';
import { onboarding } from '../components/Onboarding.jsx';
import { Modal, useConfirm, useToast } from '../components/Overlay.jsx';
import { UserRow } from '../components/UserRow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { copyText } from '../utils/clipboard.js';
import { feedback } from '../utils/feedback.js';
import { blocked, drafts, recent, saved } from '../utils/local.js';
import { canInstall, isStandalone, onInstallChange, promptInstall } from '../utils/pwa.js';
import { isPassword, isPin } from '../utils/validators.js';
import '../styles/settings.css';

const VERSION = '1.0.0';
const ACCENTS = [['vermilion', '#c8321f'], ['cinnabar', '#a8261a'], ['rose', '#c2405a'], ['amber', '#b86a14'], ['jade', '#2f7d5b']];

function Section({ icon: Icon, title, children }) {
  return (
    <section className="card set-sec stack anim-up" style={{ '--gap': 'var(--s-4)' }}>
      <h2 className="row set-sec__title">
        <Icon size={18} />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, desc, stack, children }) {
  return (
    <div className={`set-row ${stack ? 'set-row--stack' : ''}`}>
      <div className="set-row__text">
        <span className="set-row__label">{label}</span>
        {desc && <span className="small muted">{desc}</span>}
      </div>
      <div className="set-row__ctl">{children}</div>
    </div>
  );
}

function Act({ icon: Icon, label, desc, onClick, danger, right }) {
  return (
    <button
      type="button"
      className={`set-act ${danger ? 'set-act--danger' : ''}`}
      onClick={() => {
        feedback.tap();
        onClick();
      }}
    >
      <Icon size={20} />
      <span className="set-act__text">
        <span className="set-row__label" style={danger ? { color: 'var(--accent)' } : undefined}>{label}</span>
        {desc && <span className="small muted">{desc}</span>}
      </span>
      {right ?? <ChevronRight size={18} />}
    </button>
  );
}

function FormError({ msg }) {
  if (!msg) return null;
  return (
    <p className="field__error" role="alert">
      <AlertCircle size={14} />
      <span>{msg}</span>
    </p>
  );
}

function Footer({ onClose, onSubmit, busy, label, danger }) {
  const { t } = useSettings();
  return (
    <div className="row" style={{ '--gap': 'var(--s-3)' }}>
      <Button variant="ghost" block onClick={onClose} disabled={busy}>
        {t('common.cancel')}
      </Button>
      <Button variant={danger ? 'danger' : 'primary'} block loading={busy} onClick={onSubmit}>
        {label}
      </Button>
    </div>
  );
}

function PasswordModal({ open, onClose }) {
  const { t, tErr } = useSettings();
  const { changePassword } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ old: '', next: '', again: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setF({ old: '', next: '', again: '' });
      setErrs({});
      setBusy(false);
    }
  }, [open]);
  const set = (k) => (v) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrs((e) => ({ ...e, [k]: '', form: '' }));
  };
  const submit = async () => {
    const er = {};
    if (!f.old) er.old = t('err.required');
    if (!isPassword(f.next)) er.next = t('err.password');
    if (f.next !== f.again) er.again = t('err.passwordMatch');
    if (Object.keys(er).length) {
      setErrs(er);
      feedback.error();
      return;
    }
    setBusy(true);
    try {
      await changePassword({ oldPassword: f.old, newPassword: f.next });
      toast.success(t('set.pwd.done'));
      onClose();
    } catch (e) {
      setErrs(e.code === 'wrongPassword' ? { old: tErr(e) } : { form: tErr(e) });
      feedback.error();
    }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={t('set.changePwd')} footer={<Footer onClose={onClose} onSubmit={submit} busy={busy} label={t('common.save')} />}>
      <div className="stack">
        <PasswordField label={t('set.pwd.old')} autoComplete="current-password" value={f.old} onChange={set('old')} error={errs.old} />
        <PasswordField meter label={t('field.newPassword')} autoComplete="new-password" placeholder={t('ph.password')} value={f.next} onChange={set('next')} error={errs.next} />
        <PasswordField label={t('field.confirmPassword')} autoComplete="new-password" value={f.again} onChange={set('again')} error={errs.again} />
        <FormError msg={errs.form} />
      </div>
    </Modal>
  );
}

function PinModal({ open, onClose }) {
  const { t, tErr } = useSettings();
  const { changePin } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ pw: '', pin: '', pin2: '' });
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setF({ pw: '', pin: '', pin2: '' });
      setErrs({});
      setBusy(false);
    }
  }, [open]);
  const set = (k) => (v) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrs((e) => ({ ...e, [k]: '', form: '' }));
  };
  const submit = async () => {
    const er = {};
    if (!f.pw) er.pw = t('err.required');
    if (!isPin(f.pin)) er.pin = t('err.pin');
    if (f.pin !== f.pin2) er.pin2 = t('err.pinMatch');
    if (Object.keys(er).length) {
      setErrs(er);
      feedback.error();
      return;
    }
    setBusy(true);
    try {
      await changePin({ password: f.pw, newPin: f.pin });
      toast.success(t('set.pin.done'));
      onClose();
    } catch (e) {
      setErrs(e.code === 'wrongPassword' ? { pw: tErr(e) } : { form: tErr(e) });
      feedback.error();
    }
    setBusy(false);
  };
  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={t('set.changePin')} footer={<Footer onClose={onClose} onSubmit={submit} busy={busy} label={t('common.save')} />}>
      <div className="stack">
        <PasswordField label={t('field.password')} autoComplete="current-password" value={f.pw} onChange={set('pw')} error={errs.pw} />
        <PinInput label={t('set.pin.new')} value={f.pin} onChange={set('pin')} error={errs.pin} />
        <PinInput label={t('field.confirmPin')} value={f.pin2} onChange={set('pin2')} error={errs.pin2} />
        <FormError msg={errs.form} />
      </div>
    </Modal>
  );
}

function DeleteModal({ open, onClose }) {
  const { t, tErr } = useSettings();
  const { deleteAccount } = useAuth();
  const [pw, setPw] = useState('');
  const [ack, setAck] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setPw('');
      setAck(false);
      setErr('');
      setBusy(false);
    }
  }, [open]);
  const submit = async () => {
    if (!pw) return setErr(t('err.required'));
    if (!ack) return setErr(t('set.delete.need'));
    setBusy(true);
    try {
      await deleteAccount({ password: pw });
    } catch (e) {
      setErr(tErr(e));
      feedback.error();
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onClose={() => !busy && onClose()} title={t('set.delete')} footer={<Footer onClose={onClose} onSubmit={submit} busy={busy} danger label={t('set.delete.confirm')} />}>
      <div className="stack">
        <p>{t('set.delete.body')}</p>
        <PasswordField label={t('field.password')} autoComplete="current-password" value={pw} onChange={(v) => { setPw(v); setErr(''); }} />
        <Checkbox checked={ack} onChange={(v) => { setAck(v); setErr(''); }} label={t('set.delete.ack')} />
        <FormError msg={err} />
      </div>
    </Modal>
  );
}

function BlockedModal({ open, onClose, items, onRemove, onOpen }) {
  const { t } = useSettings();
  return (
    <Modal open={open} onClose={onClose} title={t('set.blocked')}>
      {items.length ? (
        <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
          {items.map((u) => (
            <UserRow key={u.weimingId} u={u} onOpen={onOpen} onRemove={onRemove} removeLabel={t('app.block.undo')} />
          ))}
        </div>
      ) : (
        <p className="small muted">{t('set.blocked.empty')}</p>
      )}
    </Modal>
  );
}

function SavedModal({ open, onClose, items, onRemove, onOpen }) {
  const { t } = useSettings();
  return (
    <Modal open={open} onClose={onClose} title={t('set.saved')}>
      {items.length ? (
        <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
          {items.map((s) => (
            <div className="saved-row" key={s.id}>
              <button type="button" className="saved-row__main" onClick={() => onOpen(s)}>
                <span className="saved-row__text">{s.text}</span>
                <span className="small muted">{t('set.saved.from', { name: s.username })}</span>
              </button>
              <button type="button" className="icon-btn icon-btn--sm" aria-label={t('app.unsave')} onClick={() => onRemove(s)}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="small muted">{t('set.saved.empty')}</p>
      )}
    </Modal>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();
  const { settings, set, reset, t } = useSettings();
  const toast = useToast();
  const confirm = useConfirm();
  const nav = useNavigate();
  const me = user.weimingId;
  const [modal, setModal] = useState('');
  const [tick, setTick] = useState(0);
  const [inst, setInst] = useState({ can: canInstall(), standalone: isStandalone() });
  const bump = () => setTick((x) => x + 1);
  const blockedList = useMemo(() => blocked.list(me), [me, tick]);
  const savedList = useMemo(() => saved.list(me), [me, tick]);
  const nDrafts = useMemo(() => drafts.count(me), [me, tick]);
  const nt = settings.notifications || {};

  useEffect(() => onInstallChange(() => setInst({ can: canInstall(), standalone: isStandalone() })), []);

  const seg = (list, prefix) => list.map((v) => ({ value: v, label: t(`${prefix}.${v}`) }));
  const setNotif = (k, v) => set('notifications', { ...nt, [k]: v });
  const close = () => setModal('');

  const copyId = async () => ((await copyText(me)) ? toast.success(t('toast.idCopied')) : toast.error(t('auth.copyFailed')));
  const install = async () => {
    if (await promptInstall()) toast.success(t('set.install.ok'));
  };
  const clearRecent = () => {
    recent.clear(me);
    toast.success(t('set.recent.done'));
  };
  const clearDrafts = async () => {
    const ok = await confirm({ title: t('set.drafts.title'), body: t('set.drafts.body'), danger: true, confirmText: t('set.clear') });
    if (!ok) return;
    drafts.clear(me);
    bump();
    toast.success(t('set.drafts.done'));
  };
  const doLogout = async () => {
    const ok = await confirm({ title: t('set.logout.title'), body: t('set.logout.body'), confirmText: t('common.logout') });
    if (!ok) return;
    logout();
    toast.info(t('toast.loggedOut'));
  };
  const doReset = async () => {
    const ok = await confirm({ title: t('set.reset.title'), body: t('set.reset.body'), danger: true, confirmText: t('set.reset') });
    if (!ok) return;
    reset();
    toast.success(t('set.reset.done'));
  };
  const replayTour = () => {
    onboarding.reset(me);
    nav('/');
  };
  const unblock = (u) => {
    blocked.remove(me, u.weimingId);
    bump();
    toast.info(t('app.block.removed'));
  };
  const unsave = (s) => {
    saved.remove(me, s.id);
    bump();
    toast.info(t('app.unsaved'));
  };

  return (
    <div className="page stack" style={{ '--gap': 'var(--s-5)' }}>
      <header className="stack" style={{ '--gap': 'var(--s-2)' }}>
        <h1>{t('set.title')}</h1>
        <p>{t('set.sub')}</p>
      </header>

      <Section icon={Languages} title={t('set.lang')}>
        <Row label={t('set.lang')} desc={t('set.lang.desc')}>
          <Segmented value={settings.lang} onChange={(v) => set('lang', v)} options={[{ value: 'zh', label: '中文' }, { value: 'en', label: 'English' }]} />
        </Row>
      </Section>

      <Section icon={Palette} title={t('set.appearance')}>
        <Row stack label={t('set.theme')}>
          <div className="set-seg"><Segmented value={settings.theme} onChange={(v) => set('theme', v)} options={seg(['light', 'dark', 'auto'], 'set.theme')} /></div>
        </Row>
        <Row stack label={t('set.accent')} desc={t(`set.accent.${settings.accent}`)}>
          <div className="swatches" role="radiogroup" aria-label={t('set.accent')}>
            {ACCENTS.map(([k, c]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={settings.accent === k}
                aria-label={t(`set.accent.${k}`)}
                title={t(`set.accent.${k}`)}
                className={`swatch ${settings.accent === k ? 'swatch--on' : ''}`}
                style={{ '--sw': c }}
                onClick={() => {
                  feedback.tap();
                  set('accent', k);
                }}
              >
                {settings.accent === k && <Check size={16} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </Row>
        <Row stack label={t('set.fontSize')}>
          <div className="set-seg"><Segmented value={settings.fontSize} onChange={(v) => set('fontSize', v)} options={seg(['s', 'm', 'l', 'xl'], 'set.size')} /></div>
        </Row>
        <Row stack label={t('set.layout')}>
          <div className="set-seg"><Segmented value={settings.layout} onChange={(v) => set('layout', v)} options={seg(['comfortable', 'compact'], 'set.layout')} /></div>
        </Row>
        <Row stack label={t('set.card')}>
          <Select value={settings.cardStyle} onChange={(v) => set('cardStyle', v)} options={seg(['paper', 'outline', 'flat', 'seal'], 'set.card')} />
        </Row>
        <Row stack label={t('set.dateFormat')}>
          <Select value={settings.dateFormat} onChange={(v) => set('dateFormat', v)} options={seg(['ymd', 'dmy', 'mdy', 'long'], 'set.date')} />
        </Row>
      </Section>

      <Section icon={Waves} title={t('set.motion')}>
        <Row label={t('set.reduced')} desc={t('set.reduced.desc')}>
          <Toggle label={t('set.reduced')} checked={!!settings.reducedMotion} onChange={(v) => set('reducedMotion', v)} />
        </Row>
        <Row label={t('set.haptic')} desc={t('set.haptic.desc')}>
          <Toggle label={t('set.haptic')} checked={!!settings.haptic} onChange={(v) => set('haptic', v)} />
        </Row>
        <Row label={t('set.sound')} desc={t('set.sound.desc')}>
          <Toggle label={t('set.sound')} checked={!!settings.sound} onChange={(v) => set('sound', v)} />
        </Row>
      </Section>

      <Section icon={Bell} title={t('set.notif')}>
        <Row label={t('set.notif.replies')}>
          <Toggle label={t('set.notif.replies')} checked={!!nt.replies} onChange={(v) => setNotif('replies', v)} />
        </Row>
        <Row label={t('set.notif.system')}>
          <Toggle label={t('set.notif.system')} checked={!!nt.system} onChange={(v) => setNotif('system', v)} />
        </Row>
        <p className="small muted">{t('set.notif.note')}</p>
      </Section>

      <Section icon={ShieldCheck} title={t('set.safety')}>
        <Row stack label={t('set.autoLogout')} desc={t('set.autoLogout.desc')}>
          <Select
            icon={Clock}
            value={Number(settings.autoLogoutMin) || 0}
            onChange={(v) => set('autoLogoutMin', v)}
            options={[0, 5, 15, 30, 60].map((n) => ({ value: n, label: n ? t('time.min', { n }) : t('set.al.off') }))}
          />
        </Row>
        <Act icon={UserX} label={t('set.blocked')} desc={String(blockedList.length)} onClick={() => setModal('blocked')} />
        <Act icon={Bookmark} label={t('set.saved')} desc={String(savedList.length)} onClick={() => setModal('saved')} />
        <Act icon={Eraser} label={t('set.clearRecent')} onClick={clearRecent} right={<span />} />
        <Act icon={Eraser} label={t('set.clearDrafts')} desc={t('set.drafts.count', { n: nDrafts })} onClick={clearDrafts} right={<span />} />
      </Section>

      <Section icon={Fingerprint} title={t('set.account')}>
        <Row label={t('set.account.id')} desc={user.username}>
          <button type="button" className="chip" onClick={copyId} aria-label={t('app.copyId')}>
            <span className="mono">{me}</span>
            <Copy size={14} />
          </button>
        </Row>
        <Act icon={KeyRound} label={t('set.changePwd')} onClick={() => setModal('pwd')} />
        <Act icon={Lock} label={t('set.changePin')} onClick={() => setModal('pin')} />
        <Act icon={LogOut} label={t('common.logout')} onClick={doLogout} right={<span />} />
        <Act icon={Trash2} danger label={t('set.delete')} onClick={() => setModal('delete')} />
      </Section>

      <Section icon={Smartphone} title={t('set.app')}>
        {inst.standalone ? (
          <Row label={t('set.install')}>
            <span className="chip chip--static">
              <Check size={14} />
              {t('set.installed')}
            </span>
          </Row>
        ) : inst.can ? (
          <Row label={t('set.install')} desc={t('set.install.desc')}>
            <Button variant="soft" icon={Download} onClick={install}>
              {t('set.install')}
            </Button>
          </Row>
        ) : (
          <p className="small muted">{t('set.install.na')}</p>
        )}
        <Act icon={Play} label={t('set.tour')} onClick={replayTour} />
        <Act icon={ScrollText} label={t('nav.rules')} desc={t('set.rules.desc')} onClick={() => nav('/rules')} />
        <Act icon={RotateCcw} label={t('set.reset')} onClick={doReset} right={<span />} />
      </Section>

      <Section icon={Info} title={t('set.about')}>
        <p className="small">{t('set.about.body')}</p>
        <Row label={t('set.version')}>
          <span className="mono muted">{VERSION}</span>
        </Row>
      </Section>

      <PasswordModal open={modal === 'pwd'} onClose={close} />
      <PinModal open={modal === 'pin'} onClose={close} />
      <DeleteModal open={modal === 'delete'} onClose={close} />
      <BlockedModal open={modal === 'blocked'} onClose={close} items={blockedList} onRemove={unblock} onOpen={(u) => { close(); nav(`/u/${u.weimingId}`); }} />
      <SavedModal open={modal === 'saved'} onClose={close} items={savedList} onRemove={unsave} onOpen={(s) => { close(); nav(`/u/${s.wallId}`); }} />
    </div>
  );
}
