import { Link } from 'react-router-dom';
import { ArrowLeft, Languages, TriangleAlert } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { isConfigured } from '../api/sheets.js';
import { feedback } from '../utils/feedback.js';
import { Logo } from './Brand.jsx';
import { Typewriter } from './Anim.jsx';

export function LangSwitch() {
  const { lang, set, t } = useSettings();
  return (
    <button
      type="button"
      className="chip"
      aria-label={t('ui.language')}
      onClick={() => {
        feedback.tap();
        set('lang', lang === 'zh' ? 'en' : 'zh');
      }}
    >
      <Languages size={16} />
      <span>{lang === 'zh' ? 'English' : '中文'}</span>
    </button>
  );
}

export default function AuthShell({ title, sub, children, footer, back }) {
  const { t } = useSettings();
  return (
    <div className="page page--bare auth">
      <div className="row between">
        {back ? (
          <Link className="icon-btn" to={back} aria-label={t('common.back')}>
            <ArrowLeft size={20} />
          </Link>
        ) : (
          <span />
        )}
        <LangSwitch />
      </div>

      <header className="auth__head">
        <Logo />
        <p className="auth__tag">
          <Typewriter text={t('app.tagline')} delay={250} />
        </p>
      </header>

      {!isConfigured && (
        <div className="banner" role="alert">
          <TriangleAlert size={16} />
          <span>{t('auth.configBanner')}</span>
        </div>
      )}

      <section className="card auth__card stack page-enter" style={{ '--gap': 'var(--s-5)' }}>
        <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {children}
      </section>

      {footer && <footer className="auth__foot">{footer}</footer>}
    </div>
  );
}
