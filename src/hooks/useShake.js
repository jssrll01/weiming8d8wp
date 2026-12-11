import { useCallback, useRef } from 'react';

export default function useShake() {
  const ref = useRef(null);
  const shake = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove('anim-shake');
    void el.offsetWidth;
    el.classList.add('anim-shake');
  }, []);
  return [ref, shake];
}
