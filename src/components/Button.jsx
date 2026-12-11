import { forwardRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { feedback } from '../utils/feedback.js';

const Button = forwardRef(function Button(
  { variant = 'primary', icon: Icon, loading = false, block = false, children, onClick, className = '', type = 'button', disabled, ...rest },
  ref
) {
  const [ripples, setRipples] = useState([]);

  const handle = (e) => {
    if (loading || disabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    const size = Math.max(r.width, r.height) * 2;
    const id = Date.now() + Math.random();
    setRipples((s) => [...s, { id, size, x: (e.clientX || r.left + r.width / 2) - r.left - size / 2, y: (e.clientY || r.top + r.height / 2) - r.top - size / 2 }]);
    setTimeout(() => setRipples((s) => s.filter((x) => x.id !== id)), 600);
    feedback.tap();
    onClick?.(e);
  };

  return (
    <button
      ref={ref}
      type={type}
      className={`btn btn--${variant} ${block ? 'btn--block' : ''} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={handle}
      {...rest}
    >
      {ripples.map((r) => (
        <span key={r.id} className="btn__ripple" style={{ width: r.size, height: r.size, left: r.x, top: r.y }} />
      ))}
      {loading ? <Loader2 size={18} className="anim-spin" /> : Icon ? <Icon size={18} /> : null}
      <span className="btn__label">{children}</span>
    </button>
  );
});

export default Button;
