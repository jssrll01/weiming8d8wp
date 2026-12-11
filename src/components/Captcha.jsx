import { useMemo, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { randomInt } from '../utils/crypto.js';
import { feedback } from '../utils/feedback.js';
import { TextField } from './Field.jsx';

export default function CaptchaField({ cap }) {
  const { t } = useSettings();
  const [rot, setRot] = useState(0);

  const art = useMemo(() => {
    const glyphs = cap.code.split('').map((ch, i) => ({
      ch,
      x: 18 + i * 31,
      y: 36 + randomInt(9) - 3,
      r: randomInt(41) - 20,
      s: 28 + randomInt(7),
      alt: i % 2 === 1,
    }));
    const lines = Array.from({ length: 5 }, () => ({
      x1: randomInt(176),
      y1: randomInt(56),
      x2: randomInt(176),
      y2: randomInt(56),
    }));
    const dots = Array.from({ length: 14 }, () => ({ x: randomInt(176), y: randomInt(56), r: 1 + randomInt(2) }));
    return { glyphs, lines, dots };
  }, [cap.code]);

  return (
    <div className="stack" style={{ '--gap': 'var(--s-3)' }}>
      <div className="captcha">
        <div className="captcha__box" aria-label={t('field.captcha')}>
          <svg viewBox="0 0 176 56" preserveAspectRatio="xMidYMid slice" width="100%" height="56" aria-hidden="true">
            {art.lines.map((l, i) => (
              <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} className="captcha__n" strokeWidth="1.2" />
            ))}
            {art.dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r={d.r} className="captcha__d" />
            ))}
            {art.glyphs.map((g, i) => (
              <text
                key={i}
                x={g.x}
                y={g.y}
                textAnchor="middle"
                fontSize={g.s}
                fontWeight="700"
                transform={`rotate(${g.r} ${g.x} ${g.y})`}
                className={g.alt ? 'captcha__g captcha__g--b' : 'captcha__g'}
              >
                {g.ch}
              </text>
            ))}
          </svg>
        </div>
        <button
          type="button"
          className="icon-btn"
          aria-label={t('captcha.refresh')}
          onClick={() => {
            feedback.tap();
            setRot((r) => r + 360);
            cap.refresh();
          }}
        >
          <RefreshCw size={20} style={{ transform: `rotate(${rot}deg)`, transition: 'transform 480ms var(--ease)' }} />
        </button>
      </div>
      <TextField
        label={t('captcha.label')}
        icon={ShieldCheck}
        placeholder={t('ph.captcha')}
        value={cap.value}
        onChange={cap.change}
        error={cap.failed ? t('err.captcha') : ''}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        maxLength={8}
      />
    </div>
  );
}
