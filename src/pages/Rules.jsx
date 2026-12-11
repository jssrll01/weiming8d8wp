import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ScrollText } from 'lucide-react';
import { Seal } from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import { Checkbox, Segmented } from '../components/Field.jsx';
import { useToast } from '../components/Overlay.jsx';
import RulesList from '../components/RulesList.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';

export default function Rules() {
  const { t, tErr } = useSettings();
  const { user, acceptRules, logout } = useAuth();
  const toast = useToast();
  const gate = !!user && user.rulesAccepted !== '1';
  const [mode, setMode] = useState('one');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);

  const accept = async () => {
    if (!agree || busy) return;
    setBusy(true);
    try {
      await acceptRules();
      feedback.success();
      toast.success(t('toast.rulesAccepted'));
    } catch (e) {
      toast.error(tErr(e));
      setBusy(false);
    }
  };

  return (
    <div className={`page ${gate ? 'page--bare' : ''}`}>
      <header className="stack" style={{ '--gap': 'var(--s-4)', marginBottom: 'var(--s-6)' }}>
        {!user && (
          <Link className="icon-btn" to="/login" aria-label={t('common.back')} style={{ alignSelf: 'flex-start' }}>
            <ArrowLeft size={20} />
          </Link>
        )}
        <div className="row" style={{ '--gap': 'var(--s-4)' }}>
          <Seal size={44} />
          <h1>{gate ? t('rules.firstTitle') : t('rules.title')}</h1>
        </div>
        <p>{gate ? t('rules.firstSub') : t('rules.sub')}</p>
        <div className="row between">
          <span className="chip chip--static">
            <ScrollText size={14} />
            {t('rules.count')}
          </span>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'one', label: t('rules.modeOne') },
              { value: 'both', label: t('rules.modeBoth') },
            ]}
          />
        </div>
      </header>

      <RulesList both={mode === 'both'} />

      {gate && (
        <div className="gate-bar stack" style={{ '--gap': 'var(--s-4)' }}>
          <Checkbox checked={agree} onChange={setAgree} label={t('rules.accept')} />
          <Button block icon={Check} disabled={!agree} loading={busy} onClick={accept}>
            {t('common.continue')}
          </Button>
          {!agree && <p className="small muted center" style={{ textAlign: 'center' }}>{t('rules.gateNote')}</p>}
          <button type="button" className="link-btn" style={{ alignSelf: 'center', color: 'var(--ink-3)' }} onClick={logout}>
            {t('common.logout')}
          </button>
        </div>
      )}
    </div>
  );
}
