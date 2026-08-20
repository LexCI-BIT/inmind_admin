import { supabase } from './supabase';

/**
 * Everything the School Dashboard renders, for one school.
 *
 * Deliberately absent: any week-on-week delta. There is no historical
 * snapshot table, so "+3.2% vs last week" cannot be computed from this
 * schema — the closest honest figure is how many records were created in
 * the last seven days, which is what `addedThisWeek` holds.
 */
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export async function fetchDashboard(schoolId) {
  const since = new Date(Date.now() - WEEK_MS).toISOString();

  const [schoolRes, gradesRes, yearsRes, newStudentsRes, newTeachersRes, inactiveRes] =
    await Promise.all([
      supabase.from('v_schools_overview').select('*').eq('school_id', schoolId).single(),
      // Grade distribution drives both the donut and the grade count.
      supabase.from('students').select('class_name').eq('school_id', schoolId).eq('status', 'Active'),
      supabase.from('enrollments').select('academic_year').eq('school_id', schoolId),
      supabase.from('students').select('id').eq('school_id', schoolId).gte('created_at', since),
      supabase.from('teachers').select('id').eq('school_id', schoolId).gte('created_at', since),
      supabase.from('teachers').select('id').eq('school_id', schoolId).eq('status', 'Inactive'),
    ]);

  if (schoolRes.error) throw schoolRes.error;

  const tally = (rows, key) => {
    const map = new Map();
    for (const r of rows ?? []) {
      const k = r[key] ?? '—';
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => String(a.label).localeCompare(String(b.label), undefined, { numeric: true }));
  };

  return {
    school: schoolRes.data,
    byGrade: tally(gradesRes.data, 'class_name'),
    byYear: tally(yearsRes.data, 'academic_year'),
    addedThisWeek: {
      students: newStudentsRes.data?.length ?? 0,
      teachers: newTeachersRes.data?.length ?? 0,
    },
    inactiveTeachers: inactiveRes.data?.length ?? 0,
  };
}

/** Creates a section by inserting its cohort row. */
export async function createSection({ schoolId, className, section, programmeStartDate, academicYear }) {
  const { data, error } = await supabase
    .from('cohorts')
    .insert({
      school_id: schoolId,
      class_name: className.trim(),
      section: section.trim(),
      programme_start_date: programmeStartDate,
      academic_year: academicYear || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** Existing class/section pairs, so the create form can refuse a duplicate. */
export async function fetchExistingSections(schoolId) {
  const { data, error } = await supabase
    .from('cohorts')
    .select('class_name, section')
    .eq('school_id', schoolId);

  if (error) throw error;
  return new Set((data ?? []).map((c) => `${c.class_name}|${c.section}`.toLowerCase()));
}
