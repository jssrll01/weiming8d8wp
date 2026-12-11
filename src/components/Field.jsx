import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Check, ChevronDown, Eye, EyeOff, Lock } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';
import { passwordStrength } from '../utils/validators.js';

export const TextField = forwardRef(function TextField(
  { label, icon: Icon, error, hint, right, onChange, className = '', ...rest },
  ref
) {
  const id = useId();
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`}>
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="field__box">
        {Icon && <Icon size={18} className="field__icon" />}
        <input id={id} ref={ref} className="field__input" onChange={(e) => onChange?.(e.target.value)} aria-invalid={!!error} {...rest} />
        {right}
      </div>
      {error ? (
        <p className="field__error" role="alert">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="field__hint">{hint}</p>
      ) : null}
    </div>
  );
});

export function StrengthMeter({ value }) {
  const { t } = useSettings();
  if (!value) return null;
  const s = passwordStrength(value);
  return (
    <div className="meter" aria-live="polite">
      <div className="meter__bars">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`meter__bar ${s >= i ? 'meter__bar--on' : ''}`} />
        ))}
      </div>
      <span className="meter__label">
        {t('pwd.strength')}: {t(`pwd.s${s}`)}
      </span>
    </div>
  );
}

export const PasswordField = forwardRef(function PasswordField({ meter = false, ...props }, ref) {
  const { t } = useSettings();
  const [show, setShow] = useState(false);
  return (
    <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
      <TextField
        ref={ref}
        type={show ? 'text' : 'password'}
        icon={Lock}
        right={
          <button
            type="button"
            className="icon-btn icon-btn--sm"
            tabIndex={-1}
            onClick={() => setShow((s) => !s)}
            aria-label={show ? t('field.hidePassword') : t('field.showPassword')}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        }
        {...props}
      />
      {meter && <StrengthMeter value={props.value} />}
    </div>
  );
});

export function PinInput({ label, value, onChange, error, autoFocus = false, onComplete, hint, name }) {
  const { t } = useSettings();
  const ref = useRef(null);
  const [focus, setFocus] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  const handle = (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, 6);
    onChange(v);
    if (v.length === 6) onComplete?.(v);
  };

  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <div className="row between">
        <span className="field__label" onClick={() => ref.current?.focus()}>
          {label}
        </span>
        <button
          type="button"
          className="icon-btn icon-btn--sm"
          tabIndex={-1}
          onClick={() => setShow((s) => !s)}
          aria-label={show ? t('field.hidePassword') : t('field.showPassword')}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      <div className="pin">
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ch = value[i];
          const active = focus && (i === value.length || (i === 5 && value.length === 6));
          return (
            <div key={i} className={`pin__cell ${active ? 'pin__cell--active' : ''} ${ch ? 'pin__cell--filled' : ''}`}>
              {ch ? show ? ch : <span className="pin__dot" /> : null}
            </div>
          );
        })}
        <input
          ref={ref}
          className="pin__input"
          name={name}
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={value}
          onChange={handle}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          aria-label={label}
          aria-invalid={!!error}
        />
      </div>
      {error ? (
        <p className="field__error" role="alert">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  );
}

export function Checkbox({ checked, onChange, label, extra, error }) {
  return (
    <div className="stack" style={{ '--gap': 'var(--s-2)' }}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        className={`check ${checked ? 'check--on' : ''}`}
        onClick={() => {
          feedback.tap();
          onChange(!checked);
        }}
      >
        <span className="check__box">
          <Check size={14} strokeWidth={3} />
        </span>
        <span className="check__label">{label}</span>
      </button>
      {extra}
      {error && (
        <p className="field__error" role="alert">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className="toggle"
      data-on={checked ? 'true' : 'false'}
      onClick={() => {
        feedback.tap();
        onChange(!checked);
      }}
    >
      <span className="toggle__thumb" />
    </button>
  );
}

export function Segmented({ value, options, onChange }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          className={`seg__btn ${o.value === value ? 'seg__btn--on' : ''}`}
          onClick={() => {
            feedback.tap();
            onChange(o.value);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select({ label, value, options, onChange, icon: Icon, placeholder, error }) {
  const { t } = useSettings();
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const root = useRef(null);
  const sel = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [open]);

  useEffect(() => {
    const card = root.current?.closest('.card');
    if (!card || !open) return undefined;
    card.classList.add('card--raised');
    return () => card.classList.remove('card--raised');
  }, [open]);

  const toggle = () => {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen((o) => !o);
  };
  const pick = (o) => {
    feedback.tap();
    onChange(o.value);
    setOpen(false);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) toggle();
      else setHi((h) => Math.min(options.length - 1, h + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHi((h) => Math.max(0, h - 1));
    } else if (e.key === 'Enter' && open && hi >= 0) {
      e.preventDefault();
      pick(options[hi]);
    }
  };

  return (
    <div className={`field select ${open ? 'select--open' : ''} ${error ? 'field--error' : ''}`} ref={root}>
      {label && <span className="field__label">{label}</span>}
      <button type="button" className="field__box select__trigger" aria-haspopup="listbox" aria-expanded={open} onClick={toggle} onKeyDown={onKey}>
        {Icon && <Icon size={18} className="field__icon" />}
        <span className={`grow select__value ${sel ? '' : 'muted'}`}>{sel ? sel.label : placeholder || t('ui.select')}</span>
        <ChevronDown size={18} className="select__chev" />
      </button>
      {open && (
        <ul className="select__list" role="listbox">
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`select__opt ${i === hi ? 'select__opt--hi' : ''} ${o.value === value ? 'select__opt--on' : ''}`}
              onMouseEnter={() => setHi(i)}
              onClick={() => pick(o)}
            >
              <span>{o.label}</span>
              {o.value === value && <Check size={16} />}
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p className="field__error" role="alert">
          <AlertCircle size={14} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
