/**
 * A one-slot guard for in-app navigation away from unrecoverable state.
 *
 * `beforeunload` only covers reload/close — clicking a sidebar link is a React
 * Router transition and fires nothing. That matters exactly once: while the
 * credential slips are on screen, since those plaintext codes exist nowhere
 * else and navigating away destroys them.
 *
 * React Router 7's useBlocker needs a data router (createBrowserRouter); this
 * app uses BrowserRouter + <Routes>, so the guard is a module-level flag the
 * sidebar checks before it navigates.
 */
let message = null;

export function setNavGuard(text) {
  message = text;
}

export function clearNavGuard() {
  message = null;
}

/** True if navigation may proceed. Prompts only when a guard is armed. */
export function confirmNavigation() {
  if (!message) return true;
  // eslint-disable-next-line no-alert
  return window.confirm(message);
}
