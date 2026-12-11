import { useEffect, useState } from 'react';
import { Copy, Download, Link2, Share2 } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { copyText } from '../utils/clipboard.js';
import { wallUrl } from '../utils/local.js';
import Button from './Button.jsx';
import { Modal, useToast } from './Overlay.jsx';
import { Skeleton } from './Skeletons.jsx';

export default function ShareSheet({ open, onClose, target }) {
  const { t } = useSettings();
  const toast = useToast();
  const [qr, setQr] = useState('');
  const url = target ? wallUrl(target.weimingId) : '';

  useEffect(() => {
    if (!open || !url) return undefined;
    let alive = true;
    setQr('');
    import('qrcode')
      .then((m) => (m.default || m).toDataURL(url, { margin: 1, width: 512, errorCorrectionLevel: 'M', color: { dark: '#1d1916', light: '#fbf8f1' } }))
      .then((d) => alive && setQr(d))
      .catch(() => alive && setQr('error'));
    return () => {
      alive = false;
    };
  }, [open, url]);

  const copy = async (text, msg) => {
    if (await copyText(text)) toast.success(msg);
    else toast.error(t('auth.copyFailed'));
  };
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const share = async () => {
    try {
      await navigator.share({ title: t('app.share.title', { name: target.username }), text: t('app.share.text'), url });
    } catch (e) {
      if (e?.name !== 'AbortError') copy(url, t('app.share.linkCopied'));
    }
  };
  const ready = qr && qr !== 'error';

  return (
    <Modal open={open} onClose={onClose} title={t('app.share.sheet')}>
      {target && (
        <div className="stack center share">
          <div className="qr">
            {ready ? (
              <img src={qr} alt={t('app.share.qrAlt', { id: target.weimingId })} className="anim-fade" />
            ) : qr === 'error' ? (
              <p className="small muted">{t('app.share.qrFail')}</p>
            ) : (
              <Skeleton w="100%" h="100%" r="var(--r-sm)" />
            )}
          </div>
          <div className="stack center" style={{ '--gap': 'var(--s-1)' }}>
            <strong className="display">{target.username}</strong>
            <span className="mono small muted">{target.weimingId}</span>
          </div>
          <p className="share__url mono small">{url}</p>
          <div className="share__grid">
            <Button variant="soft" icon={Link2} onClick={() => copy(url, t('app.share.linkCopied'))}>
              {t('app.share.copyLink')}
            </Button>
            <Button variant="soft" icon={Copy} onClick={() => copy(target.weimingId, t('toast.idCopied'))}>
              {t('app.copyId')}
            </Button>
            {canShare && (
              <Button variant="soft" icon={Share2} onClick={share}>
                {t('app.share.native')}
              </Button>
            )}
            {ready && (
              <a className="btn btn--soft" href={qr} download={`${target.weimingId}-qr.png`}>
                <Download size={18} />
                <span className="btn__label">{t('app.share.saveQr')}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
