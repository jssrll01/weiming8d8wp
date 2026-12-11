import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Copy, Mail, User, UserPlus } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import Button from '../components/Button.jsx';
import CaptchaField from '../components/Captcha.jsx';
import { Checkbox, PasswordField, PinInput, TextField } from '../components/Field.jsx';
import { Modal, useToast } from '../components/Overlay.jsx';
import RulesList from '../components/RulesList.jsx';
import { SuccessMark } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import useCaptcha from '../hooks/useCaptcha.js';
import useShake from '../hooks/useShake.js';
import { copyText } from '../utils/clipboard.js';
import { feedback } from '../utils/feedback.js';
import { isEmail, isPassword, isPin, isUsername } from '../utils/validators.js';

export default function Register() {
  const { t, tErr } = useSettings();
  const { register } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const cap = useCaptcha();
  const [formRef, shake] = useShake();
  const [f, setF] = useState({ email: '', username: '', password: '', pin: '' });
  const [agree, setAgree] = useState(false);
  const [errs, setErrs] = useState({});
  const [formErr, setFormErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [done, setDone] = useState(null);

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
    if (!isUsername(f.username)) er.username = t('err.username');
    if (!isPassword(f.password)) er.password = t('err.password');
    if (!isPin(f.pin)) er.pin = t('err.pin');
    if (!agree) er.agree = t('err.agree');
    if (Object.keys(er).length) {
      setErrs(er);
      return fail();
    }
    if (!cap.verify()) return fail();

    setBusy(true);
    setFormErr('');
    try {
      const res = await register({ email: f.email.trim(), username: f.username.trim(), password: f.password, pin: f.pin });
      feedback.success();
      setDone(res);
    } catch (err) {
      if (err.code === 'emailTaken') setErrs({ email: t('err.emailTaken') });
      else if (err.code === 'usernameTaken') setErrs({ username: t('err.usernameTaken') });
      else setFormErr(tErr(err));
      cap.refresh();
      fail();
    }
    setBusy(false);
  };

  const copyId = async () => {
    const ok = await copyText(done.user.weimingId);
    if (ok) toast.success(t('toast.idCopied'));
    else toast.error(t('auth.copyFailed'));
  };

  const enter = async () => {
    setBusy(true);
    try {
      await done.begin();
      nav('/', { replace: true });
    } catch (err) {
      toast.error(tErr(err));
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="page page--bare auth">
        <section className="card auth__card stack center page-enter" style={{ '--gap': 'var(--s-5)', marginTop: 'var(--s-7)' }}>
          <SuccessMark />
          <div className="stack center" style={{ '--gap': 'var(--s-2)' }}>
            <h1>{t('auth.register.success.title')}</h1>
            <p>{t('auth.register.success.sub')}</p>
          </div>
          <div className="stack center" style={{ '--gap': 'var(--s-3)', padding: 'var(--s-3) 0' }}>
            <span className="small muted">{t('auth.register.success.idLabel')}</span>
            <span className="id-stamp mono">{done.user.weimingId}</span>
          </div>
          <Button variant="soft" icon={Copy} onClick={copyId}>{t('common.copy')}</Button>
          <p className="small">{t('auth.register.success.note')}</p>
          <Button block icon={ArrowRight} loading={busy} onClick={enter}>{t('auth.register.success.enter')}</Button>
        </section>
      </div>
    );
  }

  return (
    <AuthShell
      title={t('auth.register.title')}
      sub={t('auth.register.sub')}
      back="/login"
      footer={
        <span>
          {t('auth.register.haveAccount')} <Link to="/login">{t('auth.register.toLogin')}</Link>
        </span>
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
        <TextField label={t('field.username')} icon={User} autoComplete="username" autoCapitalize="off" maxLength={16} placeholder={t('ph.username')} value={f.username} onChange={set('username')} error={errs.username} />
        <PasswordField meter label={t('field.password')} autoComplete="new-password" placeholder={t('ph.password')} value={f.password} onChange={set('password')} error={errs.password} />
        <PinInput label={t('field.pin')} hint={t('pin.hint')} value={f.pin} onChange={set('pin')} error={errs.pin} />
        <CaptchaField cap={cap} />
        <Checkbox
          checked={agree}
          onChange={(v) => {
            setAgree(v);
            setErrs((e) => ({ ...e, agree: '' }));
          }}
          label={t('auth.register.agree')}
          error={errs.agree}
          extra={
            <button type="button" className="link-btn" onClick={() => setRulesOpen(true)}>
              {t('auth.register.viewRules')}
            </button>
          }
        />
        <Button type="submit" block icon={UserPlus} loading={busy}>{t('auth.register.submit')}</Button>
      </form>

      <Modal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        title={t('rules.title')}
        footer={
          <Button
            block
            onClick={() => {
              setAgree(true);
              setErrs((e) => ({ ...e, agree: '' }));
              setRulesOpen(false);
            }}
          >
            {t('rules.accept')}
          </Button>
        }
      >
        <RulesList />
      </Modal>
    </AuthShell>
  );
}
