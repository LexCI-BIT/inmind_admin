import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { fetchRoster } from './queries';

/**
 * One roster load shared by the class, section, student and teacher screens.
 * The dataset is a single school's students + teachers, which is small enough
 * to fetch whole; filtering and grouping happen in memory.
 */
export function useRoster() {
  const { activeSchoolId, activeSchool } = useAuth();
  const academicYear = activeSchool?.academic_year ?? null;
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const load = useCallback(
    async (signal) => {
      if (!activeSchoolId) {
        setState({ loading: false, error: '', data: null });
        return;
      }
      setState((s) => ({ ...s, loading: true, error: '' }));
      try {
        const data = await fetchRoster(activeSchoolId, academicYear);
        if (!signal?.aborted) setState({ loading: false, error: '', data });
      } catch (err) {
        if (!signal?.aborted) {
          setState({ loading: false, error: err?.message || 'Could not load the roster.', data: null });
        }
      }
    },
    [activeSchoolId, academicYear]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { ...state, reload: () => load() };
}
