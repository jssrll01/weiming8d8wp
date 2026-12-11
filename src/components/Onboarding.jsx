import { useEffect, useState } from 'react';
import { ArrowRight, EyeOff, Inbox, Reply, ShieldCheck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { flags } from '../utils/local.js';
import { Seal } from './Brand.jsx';
import Button from './Button.jsx';
import { Modal } from './Overlay.jsx';

const STEPS = [
  { k: 'welcome', icon: null },
  { k: 'wall', icon: Inbox },
  { k: 'anon', icon: EyeOff },
  { k: 'reply', icon: Reply },
  { k: 'safety', icon: ShieldCheck },
];

export const onboarding = {
  seen: (u) => flags.get('onboarded', u),
  done: (u) => flags.set('onboarded', u, true),
  reset: (u) => flags.set('onboarded', u, false),
};

export default function Onboarding({ open, onClose }) {
  const { t } = useSettings();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  const s = STEPS[i];
  const last = i === STEPS.length - 1;
  const Icon = s.icon;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('app.onb.title')}
      footer={
        <div className="row">
          <Button variant="plain" onClick={onClose}>
            {t('app.onb.skip')}
          </Button>
          <span className="grow" />
          <Button icon={last ? null : ArrowRight} onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? t('app.onb.start') : t('common.next')}
          </Button>
        </div>
      }
    >
      <div className="onb" key={i}>
        <span className="onb__icon anim-scale">{Icon ? <Icon size={30} /> : <Seal size={56} />}</span>
        <h2 className="anim-up">{t(`app.onb.${s.k}.t`)}</h2>
        <p className="anim-up" style={{ '--i': 1 }}>
          {t(`app.onb.${s.k}.b`)}
        </p>
        <div className="onb__dots" aria-label={t('app.onb.step', { n: i + 1, total: STEPS.length })}>
          {STEPS.map((_, j) => (
            <button key={j} type="button" className={`onb__dot ${j === i ? 'onb__dot--on' : ''}`} onClick={() => setI(j)} aria-label={t('app.onb.step', { n: j + 1, total: STEPS.length })} />
          ))}
        </div>
      </div>
    </Modal>
  );
}
