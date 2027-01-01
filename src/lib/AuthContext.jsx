import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, ADMIN_ROLES } from './supabase';

const AuthContext = createContext(null);

const ACTIVE_SCHOOL_KEY = 'inmind_admin.activeSchoolId';

// status:
//   'loading'   — resolving the session / profile, render nothing but a splash
//   'signedOut' — no session, or the session was rejected
//   'ready'     — signed in AND role is admin/superadmin
const INITIAL = { status: 'loading', profile: null, schools: [], activeSchoolId: null };

export function AuthProvider({ children }) {
  const [state, setState] = useState(INITIAL);
  const [session, setSession] = useState(null);
  const [authError, setAuthError] = useState('');
  // Guards against a slow profile load from a previous session resolving after
  // a newer one has already been applied (sign out -> sign in quickly).
  const loadIdRef = useRef(0);

  /**
   * Resolve the profile + school scope for a session.
   * Anything that is not admin/superadmin is signed straight back out — this
   * console is not merely hidden from students/teachers, they cannot hold a
   * session here at all.
   */
  const resolve = useCallback(async (sess) => {
    const loadId = ++loadIdRef.current;
    const apply = (next) => {
      if (loadIdRef.current === loadId) setState(next);
    };

    if (!sess?.user) {
      apply({ ...INITIAL, status: 'signedOut' });
      return;
    }

    const { data: profile, error } = await supabase
      .from('users')
      .select('id, role, full_name, email, must_change_password')
      .eq('id', sess.user.id)
      .single();

    if (error || !profile) {
      await supabase.auth.signOut();
      setAuthError('Could not load your profile. Contact your InMind administrator.');
      apply({ ...INITIAL, status: 'signedOut' });
      return;
    }

    if (!ADMIN_ROLES.includes(profile.role)) {
      await supabase.auth.signOut();
      setAuthError('This portal is for school administrators.');
      apply({ ...INITIAL, status: 'signedOut' });
      return;
    }

    // Schools. RLS does the real scoping in both cases:
    //   superadmin -> schools_superadmin_all  -> every row
    //   admin      -> schools_admin_read_own  -> exactly their own row
    // For an admin we still call my_school_id() and pin to it, so a future
    // policy change can never silently widen what the UI treats as "my school".
    const { data: schools, error: schoolsErr } = await supabase
      .from('v_schools_overview')
      .select('*')
      .order('name');

    // Discarding this error rendered an empty console that looked like a
    // school with no data, rather than a query that failed.
    if (schoolsErr) {
      setAuthError(schoolsErr.message || 'Could not load your school. Try again.');
      apply({ ...INITIAL, status: 'signedOut' });
      return;
    }

    const list = schools ?? [];
    let activeSchoolId = null;

    if (profile.role === 'superadmin') {
      const remembered = Number(localStorage.getItem(ACTIVE_SCHOOL_KEY));
      activeSchoolId = list.some((s) => s.school_id === remembered)
        ? remembered
        : (list[0]?.school_id ?? null);
    } else {
      // supabase.rpc() resolves with { data, error } instead of throwing, so
      // an ignored error here left mySchoolId undefined and fell through to
      // list[0] — quietly trusting the query result to define "my school",
      // which is the exact substitution the call above exists to prevent.
      // A failed call must stop, not degrade into the fallback.
      const { data: mySchoolId, error: schoolIdErr } = await supabase.rpc('my_school_id');
      if (schoolIdErr) {
        setAuthError(schoolIdErr.message || 'Could not confirm which school you administer. Try again.');
        apply({ ...INITIAL, status: 'signedOut' });
        return;
      }
      activeSchoolId = mySchoolId ?? list[0]?.school_id ?? null;
    }

    setAuthError('');
    apply({ status: 'ready', profile, schools: list, activeSchoolId });
  }, []);

  useEffect(() => {
    let alive = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session ?? null);
      resolve(data.session ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
      if (!alive) return;
      setSession(sess ?? null);
      // TOKEN_REFRESHED fires on a timer and carries the same user; re-running
      // the profile + schools queries on it would thrash the whole tree.
      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') return;
      resolve(sess ?? null);
    });

    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [resolve]);

  const signIn = useCallback(async (email, password) => {
    setAuthError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      // Supabase returns the same message for unknown email and wrong password,
      // which is the behaviour we want — don't let this screen enumerate admins.
      return { ok: false, message: 'Incorrect email or password.' };
    }
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthError('');
    setState({ ...INITIAL, status: 'signedOut' });
  }, []);

  const setActiveSchool = useCallback((schoolId) => {
    setState((prev) => {
      if (prev.profile?.role !== 'superadmin') return prev;
      localStorage.setItem(ACTIVE_SCHOOL_KEY, String(schoolId));
      return { ...prev, activeSchoolId: schoolId };
    });
  }, []);

  /** Clears must_change_password locally once the password has been changed. */
  const clearMustChangePassword = useCallback(() => {
    setState((prev) =>
      prev.profile ? { ...prev, profile: { ...prev.profile, must_change_password: false } } : prev
    );
  }, []);

  const value = useMemo(() => {
    const activeSchool =
      state.schools.find((s) => s.school_id === state.activeSchoolId) ?? null;
    return {
      ...state,
      session,
      authError,
      activeSchool,
      isSuperadmin: state.profile?.role === 'superadmin',
      mustChangePassword: !!state.profile?.must_change_password,
      signIn,
      signOut,
      setActiveSchool,
      clearMustChangePassword,
    };
  }, [state, session, authError, signIn, signOut, setActiveSchool, clearMustChangePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
