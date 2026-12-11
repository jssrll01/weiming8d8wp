import { RULES } from '../i18n/rules.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function RulesList({ both = false }) {
  const { lang } = useSettings();
  const other = lang === 'zh' ? 'en' : 'zh';
  return (
    <ol className="rules stagger">
      {RULES.map((r, i) => (
        <li className="rule" key={i}>
          <span className="rule__n mono">{String(i + 1).padStart(2, '0')}</span>
          <div className="grow">
            <p className="rule__t">{r[lang][0]}</p>
            {both && <p className="rule__alt">{r[other][0]}</p>}
            <p className="rule__d">{r[lang][1]}</p>
            {both && <p className="rule__alt">{r[other][1]}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
