import { supabase } from './supabase';
import { fetchAll } from './queries';

/**
 * Everything the School Dashboard renders, for one school.
 *
 * Deliberately absent: any week-on-week delta. There is no historical
 * snapshot table, so "+3.2% vs last week" cannot be computed from this
 * schema — the closest honest figure is how many records were created in
 * the last seven days, which is what `addedThisWeek` holds.
 */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Any query that fails stops the dashboard with an error. Left unchecked, a
// failure showed as 0 and looked like a real number.
async function one(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/** Counted by the database, so the 1,000-row limit on a request does not apply. */
async function countOf(query) {
  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function fetchDashboard(schoolId) {
  const since = new Date(Date.now() - WEEK_MS).toISOString();

  const [school, gradeRows, yearRows, newStudents, newTeachers, inactiveTeachers] =
    await Promise.all([
      one(supabase.from('v_schools_overview').select('*').eq('school_id', schoolId).single()),
      // Grade distribution drives both the donut and the grade count.
      fetchAll(() => supabase.from('students').select('class_name')
        .eq('school_id', schoolId).eq('status', 'Active').order('id')),
      fetchAll(() => supabase.from('enrollments').select('academic_year')
        .eq('school_id', schoolId).order('id')),
      countOf(supabase.from('students').select('id', { count: 'exact', head: true })
        .eq('school_id', schoolId).gte('created_at', since)),
      countOf(supabase.from('teachers').select('id', { count: 'exact', head: true })
        .eq('school_id', schoolId).gte('created_at', since)),
      countOf(supabase.from('teachers').select('id', { count: 'exact', head: true })
        .eq('school_id', schoolId).eq('status', 'Inactive')),
    ]);

  const tally = (rows, key) => {
    const map = new Map();
    for (const r of rows) {
      const k = r[key] ?? '—';
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }));
  };

  return {
    school,
    byGrade: tally(gradeRows, 'class_name'),
    byYear: tally(yearRows, 'academic_year'),
    addedThisWeek: {
      students: newStudents,
      teachers: newTeachers,
    },
    inactiveTeachers,
  };
}

// Section administration lives in sections.js; re-exported so the dashboard's
// Add Class modal keeps a single import site.
export { createSection, fetchExistingSections } from './sections';
