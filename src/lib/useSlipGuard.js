import { useCallback, useEffect, useRef } from 'react';
import { setNavGuard, clearNavGuard } from './navGuard';

const ONE_CODE = 'The one-time code is shown only once. Close without printing it or writing it down?';

/**
 * Protects one-time codes while they are being made and while their slips are
 * on screen. Every way off the page asks first: the screen's own buttons, the
 * menu (navGuard), a reload (beforeunload) and the phone's Back button, which
 * is caught with one extra history entry for this same page.
 *
 * busy: the codes are being made. Leaving now would lose codes nobody has seen
 * yet, so the screen stays until the answer arrives.
 * onClose: called once leaving is agreed, by close() or the Back button.
 */
export function useSlipGuard({ busy, slipShown, onClose, message = ONE_CODE }) {
  const guarded = useRef(false);
  const latest = useRef({});
  useEffect(() => { latest.current = { slipShown, onClose, message }; });

  const guard = useCallback(() => {
    if (guarded.current) return;
    guarded.current = true;
    window.history.pushState(window.history.state, '');
    setNavGuard(latest.current.message);
  }, []);

  const unguard = useCallback(({ popped = false } = {}) => {
    if (!guarded.current) return;
    guarded.current = false;
    clearNavGuard();
    if (!popped) window.history.back();
  }, []);

  useEffect(() => {
    const onUnload = (e) => { if (guarded.current) { e.preventDefault(); e.returnValue = ''; } };
    const onPop = () => {
      if (!guarded.current) return;
      if (latest.current.slipShown && window.confirm(latest.current.message)) {
        unguard({ popped: true });
        latest.current.onClose();
      } else {
        window.history.pushState(window.history.state, '');
      }
    };
    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('popstate', onPop);
      // No history.back() here: leaving through the menu has already moved on,
      // and going back would undo that.
      if (guarded.current) clearNavGuard();
      guarded.current = false;
    };
  }, [unguard]);

  const mayLeave = () => !(busy && guarded.current) && (!slipShown || window.confirm(message));

  const close = () => {
    if (!mayLeave()) return;
    unguard();
    onClose();
  };

  /**
   * For buttons that go to another page. navigate() replaces the extra history
   * entry; stepping back over it as well would undo the move.
   */
  const leaveTo = (navigate, path) => {
    if (!mayLeave()) return;
    const replace = guarded.current;
    unguard({ popped: true });
    navigate(path, { replace });
  };

  return { guard, unguard, close, mayLeave, leaveTo };
}
