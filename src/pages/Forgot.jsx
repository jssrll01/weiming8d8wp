import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Fingerprint, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import Button from '../components/Button.jsx';
import CaptchaField from '../components/Captcha.jsx';
import { PasswordField, PinInput, TextField } from '../components/Field.jsx';
import { useToast } from '../components/Overlay.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useCaptcha from '../hooks/useCaptcha.js';
import useShake from '../hooks/useShake.js';
import { feedback } from '../utils/feedback.js';
import { toWeiId } from '../utils/id.js';
import { isEmail, isPassword, isPin } from '../utils/validators.js';

export default function Forgot() {
  const { t, tErr } = useSettings();
  const { verifyRecovery, resetPassword } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const cap = useCaptcha();
  const [formRef, shake] = useShake();
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ email: '', wid: '', pin: '', pin2: '', password: '', password2: '' });
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (v) => {
    setF((s) => ({ ...s, [k]: v }));
    setErrs((e) => ({ ...e, [k]: '' }));
    setFormErr('');
  };
  const fail = () => {
    feedback.error();
    shake();
  };

  const verify = async (e) => {
    e.preventDefault();
    if (busy) return;
    const er = {};
    const wid = toWeiId(f.wid);
    if (!isEmail(f.email)) er.email = t('err.email');
    if (!wid) er.wid = t('err.weimingId');
    if (!isPin(f.pin)) er.pin = t('err.pin');
    if (!isPin(f.pin2)) er.pin2 = t('err.pin');
    else if (f.pin !== f.pin2) er.pin2 = t('err.pinMatch');
    if (Object.keys(er).length) {
      setErrs(er);
      return fail();
    }
    if (!cap.verify()) return fail();

    setBusy(true);
    setFormErr('');
    try {
      await verifyRecovery({ email: f.email.trim(), weimingId: wid, pin: f.pin });
      feedback.success();
      setStep(2);
    } catch (err) {
      setFormErr(tErr(err));
      cap.refresh();
      fail();
    }
    setBusy(false);
  };

  const reset = async (e) => {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!isPassword(f.password)) er.password = t('err.password');
    if (f.password !== f.password2) er.password2 = t('err.passwordMatch');
    if (Object.keys(er).length) {
      setErrs(er);
      return fail();
    }
    setBusy(true);
    setFormErr('');
    try {
      await resetPassword({ email: f.email.trim(), weimingId: toWeiId(f.wid), pin: f.pin, newPassword: f.password });
      feedback.success();
      toast.success(t('auth.forgot.success'));
      nav('/login', { replace: true });
    } catch (err) {
      setFormErr(tErr(err));
      fail();
      setBusy(false);
    }
  };

  const err = formErr && (
    <div className="banner" role="alert">
      <AlertCircle size={16} />
      <span>{formErr}</span>
    </div>
  );

  return (
    <AuthShell
      title={step === 1 ? t('auth.forgot.title') : t('auth.forgot.newTitle')}
      sub={step === 1 ? t('auth.forgot.sub') : t('auth.forgot.newSub')}
      back="/login"
      footer={<Link to="/login">{t('auth.forgot.back')}</Link>}
    >
      <p className="step-dots small muted">{t('auth.forgot.step', { n: step })}</p>
      {step === 1 ? (
        <form key="s1" className="stack stagger" ref={formRef} onSubmit={verify} noValidate style={{ '--gap': 'var(--s-4)' }}>
          {err}
          <TextField label={t('field.email')} icon={Mail} type="email" inputMode="email" autoComplete="email" autoCapitalize="off" placeholder={t('ph.email')} value={f.email} onChange={set('email')} error={errs.email} />
          <TextField label={t('field.weimingId')} icon={Fingerprint} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder={t('ph.weimingId')} value={f.wid} onChange={set('wid')} error={errs.wid} />
          <PinInput label={t('field.pin')} value={f.pin} onChange={set('pin')} error={errs.pin} />
          <PinInput label={t('field.confirmPin')} value={f.pin2} onChange={set('pin2')} error={errs.pin2} />
          <CaptchaField cap={cap} />
          <Button type="submit" block icon={ShieldCheck} loading={busy}>{t('auth.forgot.verify')}</Button>
        </form>
      ) : (
        <form key="s2" className="stack stagger" ref={formRef} onSubmit={reset} noValidate style={{ '--gap': 'var(--s-4)' }}>
          {err}
          <PasswordField meter label={t('field.newPassword')} autoComplete="new-password" placeholder={t('ph.password')} value={f.password} onChange={set('password')} error={errs.password} />
          <PasswordField label={t('field.confirmPassword')} autoComplete="new-password" value={f.password2} onChange={set('password2')} error={errs.password2} />
          <Button type="submit" block icon={KeyRound} loading={busy}>{t('auth.forgot.reset')}</Button>
        </form>
      )}
    </AuthShell>
  );
}
