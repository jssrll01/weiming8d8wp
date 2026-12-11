import { useCallback, useState } from 'react';
import { checkCaptcha, makeCaptcha } from '../utils/captcha.js';

export default function useCaptcha(len = 5) {
  const [code, setCode] = useState(() => makeCaptcha(len));
  const [value, setValue] = useState('');
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(() => {
    setCode(makeCaptcha(len));
    setValue('');
    setFailed(false);
  }, [len]);

  const change = useCallback((v) => {
    setValue(v);
    setFailed(false);
  }, []);

  // case-sensitive; regenerates after a failed attempt
  const verify = useCallback(() => {
    if (checkCaptcha(value, code)) return true;
    setCode(makeCaptcha(len));
    setValue('');
    setFailed(true);
    return false;
  }, [value, code, len]);

  return { code, value, change, failed, refresh, verify };
}
