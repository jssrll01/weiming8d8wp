export function installProtection() {
  if (typeof window === 'undefined' || window.__weiProtected) return;
  window.__weiProtected = true;

  const isField = (el) => !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  const on = (t, e, f, o) => t.addEventListener(e, f, o);
  const stop = (e) => { e.preventDefault(); e.stopPropagation(); };

  on(document, 'contextmenu', (e) => e.preventDefault());

  on(document, 'keydown', (e) => {
    const k = (e.key || '').toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (/^f\d{1,2}$/.test(k)) return stop(e);
    if (ctrl && e.shiftKey && ['i', 'j', 'c', 'k'].includes(k)) return stop(e);
    if (ctrl && e.altKey && ['i', 'j', 'c', 'u'].includes(k)) return stop(e);
    if (ctrl && ['u', 's'].includes(k)) return stop(e);
    if (ctrl && ['+', '-', '=', '0'].includes(k)) return stop(e);
  }, true);

  on(document, 'selectstart', (e) => { if (!isField(e.target)) e.preventDefault(); });
  on(document, 'dragstart', (e) => e.preventDefault());
  on(document, 'copy', (e) => { if (!isField(e.target)) e.preventDefault(); });
  on(document, 'wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange', 'gestureend'].forEach((g) => on(document, g, (e) => e.preventDefault()));
  on(document, 'touchmove', (e) => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // double-tap zoom is disabled by CSS (touch-action: manipulation) so fast taps still register
}
