import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Mail } from 'lucide-react';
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
import { isEmail, isPin } from '../utils/validators.js';
import { AlertCircle } from 'lucide-react';

export default function Login() {
  const { t, tErr } = useSettings();
  const { login } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const loc = useLocation();
  const cap = useCaptcha();
  const [formRef, shake] = useShake();
  const [f, setF] = useState({ email: '', password: '', pin: '' });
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

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const er = {};
    if (!isEmail(f.email)) er.email = t('err.email');
    if (!f.password) er.password = t('err.required');
    if (!isPin(f.pin)) er.pin = t('err.pin');
    if (Object.keys(er).length) {
      setErrs(er);
      return fail();
    }
    if (!cap.verify()) return fail();

    setBusy(true);
    setFormErr('');
    try {
      const u = await login({ email: f.email.trim(), password: f.password, pin: f.pin });
      feedback.success();
      toast.success(t('toast.welcome', { name: u.username }));
      nav(loc.state?.from || '/', { replace: true });
    } catch (err) {
      setFormErr(tErr(err));
      cap.refresh();
      fail();
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.login.title')}
      sub={t('auth.login.sub')}
      footer={
        <>
          <span>
            {t('auth.login.noAccount')} <Link to="/register" state={loc.state}>{t('auth.login.toRegister')}</Link>
          </span>
          <Link to="/rules" className="muted">{t('rules.title')}</Link>
        </>
      }
    >
      <form className="stack stagger" ref={formRef} onSubmit={submit} noValidate style={{ '--gap': 'var(--s-4)' }}>
        {formErr && (
          <div className="banner" role="alert">
            <AlertCircle size={16} />
            <span>{formErr}</span>
          </div>
        )}
        <TextField label={t('field.email')} icon={Mail} type="email" inputMode="email" autoComplete="email" autoCapitalize="off" placeholder={t('ph.email')} value={f.email} onChange={set('email')} error={errs.email} />
        <PasswordField label={t('field.password')} autoComplete="current-password" value={f.password} onChange={set('password')} error={errs.password} />
        <PinInput label={t('field.pin')} value={f.pin} onChange={set('pin')} error={errs.pin} />
        <CaptchaField cap={cap} />
        <Button type="submit" block icon={LogIn} loading={busy}>{t('auth.login.submit')}</Button>
        <Link to="/forgot" className="link-btn center" style={{ alignSelf: 'center' }}>{t('auth.login.forgot')}</Link>
      </form>
    </AuthShell>
  );
}
