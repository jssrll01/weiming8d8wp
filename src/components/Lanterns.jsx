import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import { feedback } from '../utils/feedback.js';

export default function Lanterns({ open, onClose }) {
  const { t } = useSettings();

  useEffect(() => {
    if (!open) return undefined;
    feedback.success();
    const id = setTimeout(onClose, 6500);
    return () => clearTimeout(id);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="lanterns" role="dialog" aria-label={t('app.lantern.title')} onClick={onClose}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="lantern" style={{ '--i': i }}>
          <span className="lantern__body">
            <span className="lantern__glyph">福</span>
          </span>
          <span className="lantern__tassel" />
        </span>
      ))}
      <p className="lanterns__msg display">{t('app.lantern.msg')}</p>
    </div>,
    document.body
  );
}
