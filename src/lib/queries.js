import { supabase } from './supabase';

/**
 * Every query here filters school_id explicitly.
 *
 * For a school admin that is belt-and-braces: the RLS policies on students,
 * teachers, cohorts, teacher_class and user_credentials already limit them to
 * their own school (checked January 2027). A superadmin can read every school,
 * so for them this filter is what makes a screen follow the school switcher.
 *
 * Nothing in this file reads trait scores, metrics, check-ins or reflections.
 * Admins manage accounts; behavioural data is not theirs to see.
 */

const PAGE_SIZE = 1000;

/**
 * Every row of a query. The API returns at most 1,000 rows per request and
 * says nothing about the rest, so a large school would quietly lose students.
 * The query needs a fixed order, or pages could overlap.
 */
export async function fetchAll(makeQuery) {
  const rows = [];
  for (;;) {
    const { data, error } = await makeQuery().range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE_SIZE) return rows;
  }
}

/** Most recent credential per user, keyed by user_id. */
export async function fetchCredentialsByUser(schoolId) {
  const data = await fetchAll(() => supabase
    .from('user_credentials')
    .select('user_id, issued_at, expires_at, redeemed_at')
    .eq('school_id', schoolId)
    .order('issued_at', { ascending: false })
    .order('user_id'));

  const byUser = new Map();
  // Ordered newest first, so the first row seen for a user is the current one.
  for (const row of data) {
    if (!byUser.has(row.user_id)) byUser.set(row.user_id, row);
  }
  return byUser;
}

/**
 * unused | redeemed | expired | none.
 * Only hashes are stored, so a code's plaintext is never available here —
 * this is state only.
 */
export function credentialState(cred) {
  if (!cred) return { key: 'none', label: 'Not issued' };
  if (cred.redeemed_at) return { key: 'redeemed', label: 'Redeemed' };
  if (cred.expires_at && new Date(cred.expires_at) < new Date()) {
    return { key: 'expired', label: 'Expired' };
  }
  return { key: 'unused', label: 'Unused' };
}

export async function fetchStudents(schoolId) {
  const data = await fetchAll(() => supabase
    .from('students')
    .select(
      // parents_name / parents_phone are gone from the table — parent contact
      // is the linked account. Selecting them here broke every roster query.
      'id, user_id, login_id, admission_number, roll_number, class_name, section, ' +
      'status, gender, preferred_language, ' +
      'school_email, date_of_birth, users:user_id (full_name, email)'
    )
    .eq('school_id', schoolId)
    .order('class_name')
    .order('section')
    .order('roll_number')
    .order('id'));

  return data.map((s) => ({
    ...s,
    full_name: s.users?.full_name?.trim() || null,
    email: s.users?.email || s.school_email || null,
  }));
}

export async function fetchTeachers(schoolId) {
  const [teacherRows, assignments] = await Promise.all([
    fetchAll(() => supabase
      .from('teachers')
      .select(
        'id, user_id, login_id, employee_id, staff_role, subjects, grade_levels, ' +
        'status, joining_date, mobile_number, gender, users:user_id (full_name, email)'
      )
      .eq('school_id', schoolId)
      .order('id')),
    fetchAll(() => supabase
      .from('teacher_class')
      .select('teacher_id, class_name, section, is_primary, academic_year')
      .eq('school_id', schoolId)
      .order('teacher_id')
      .order('class_name')
      .order('section')
      .order('academic_year')),
  ]);

  const byTeacher = new Map();
  for (const a of assignments) {
    if (!byTeacher.has(a.teacher_id)) byTeacher.set(a.teacher_id, []);
    byTeacher.get(a.teacher_id).push(a);
  }

  const teachers = teacherRows
    .map((t) => ({
      ...t,
      full_name: t.users?.full_name?.trim() || null,
      email: t.users?.email || null,
      assignments: byTeacher.get(t.user_id) ?? [],
    }))
    .sort(byText((t) => t.full_name));

  return { teachers, assignments };
}

export async function fetchCohorts(schoolId) {
  const { data, error } = await supabase
    .from('cohorts')
    .select('id, class_name, section, programme_start_date, academic_year, room, capacity')
    .eq('school_id', schoolId);

  if (error) throw error;
  return data ?? [];
}

/** Days present / days marked, rounded down. Null when nothing was marked. */
export function registerPct(days, absent) {
  return days > 0 ? Math.floor((100 * (days - absent)) / days) : null;
}

/** A plain date such as 2026-12-31. Formatted in UTC so no time zone can shift the day. */
export function formatDay(value) {
  if (!value) return '—';
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

/**
 * Attendance is the school register that teachers mark, for this school year.
 * Late counts as present and days that were not marked do not count; the
 * server works out the percentages.
 *
 * The error is returned, not thrown: the roster must still render without the
 * register, with a note saying it failed.
 */
export async function fetchAttendance(schoolId) {
  const { data, error } = await supabase.rpc('school_attendance', { p_school: schoolId });
  return {
    academicYear: data?.academic_year ?? null,
    byStudent: new Map((data?.students ?? []).map((r) => [r.student_id, r])),
    bySection: new Map((data?.sections ?? []).map((r) => [sectionKey(r.class_name, r.section), r])),
    error: error?.message ?? null,
  };
}

const withPct = (row, key) => ({ ...row, [key]: row[key] === null ? null : Number(row[key]) });

/**
 * App use: how many of the last 30 days' weekdays a student opened InMind.
 * This is NOT attendance, and says nothing about what they did in the app.
 * Errors are returned for the same reason as in fetchAttendance.
 */
export async function fetchAppUse(schoolId) {
  const [studentRes, sectionRes] = await Promise.allSettled([
    fetchAll(() => supabase
      .from('v_student_attendance')
      .select('student_id, days_present, school_days, attendance_pct, last_seen')
      .eq('school_id', schoolId)
      .order('student_id')),
    fetchAll(() => supabase
      .from('v_section_attendance')
      .select('class_name, section, students, avg_attendance_pct, regular, rarely_active, active_today')
      .eq('school_id', schoolId)
      .order('class_name')
      .order('section')),
  ]);

  const failed = studentRes.reason ?? sectionRes.reason;
  return {
    byStudent: new Map(
      (studentRes.value ?? []).map((r) => [r.student_id, withPct(r, 'attendance_pct')])
    ),
    bySection: new Map(
      (sectionRes.value ?? []).map((r) => [sectionKey(r.class_name, r.section), withPct(r, 'avg_attendance_pct')])
    ),
    error: failed ? failed.message || 'Unknown error' : null,
  };
}

/**
 * Text comparator that always sinks blanks to the bottom. A sentinel like '~'
 * does not work: localeCompare collates punctuation BEFORE letters, so unnamed
 * rows floated to the top of every list.
 */
export function byText(get) {
  return (a, b) => {
    const av = get(a);
    const bv = get(b);
    if (!av && !bv) return 0;
    if (!av) return 1;
    if (!bv) return -1;
    return String(av).localeCompare(String(bv), undefined, { numeric: true });
  };
}

export const sectionKey = (className, section) => `${className ?? '—'}|${section ?? '—'}`;

/**
 * One cohort per section. The same section can exist in several school years,
 * so take this year's; a section not yet set up for this year keeps its latest.
 */
export function currentCohorts(cohorts, academicYear) {
  const byKey = new Map();
  for (const c of cohorts) {
    const key = sectionKey(c.class_name, c.section);
    const held = byKey.get(key);
    const better = !held
      || (held.academic_year !== academicYear
        && (c.academic_year === academicYear
          || String(c.academic_year ?? '') > String(held.academic_year ?? '')));
    if (better) byKey.set(key, c);
  }
  return [...byKey.values()];
}

/**
 * Teachers with only their current class assignments, newest first, so last
 * year's class teacher does not appear beside this year's. This school year's
 * always count: new ones are saved under it, even for a section still shown
 * from an earlier year. That section's own year counts too.
 * Rows with no year are kept: there is nothing to rule them out by.
 */
export function currentTeachers(teachers, cohorts, academicYear) {
  const yearOf = new Map(cohorts.map((c) => [sectionKey(c.class_name, c.section), c.academic_year]));
  return teachers.map((t) => ({
    ...t,
    assignments: t.assignments
      .filter((a) => !a.academic_year || !academicYear || a.academic_year === academicYear
        || a.academic_year === yearOf.get(sectionKey(a.class_name, a.section)))
      .sort((a, b) => String(b.academic_year ?? '').localeCompare(String(a.academic_year ?? ''))),
  }));
}

/**
 * The roster's real shape: one entry per class/section that actually has
 * students, enriched with its cohort (programme_start_date) and class teacher.
 *
 * There is no `sections` table — a section exists because students carry that
 * class_name/section pair. Sections are therefore derived, not looked up.
 */
export function buildSections({ students, cohorts, teachers }) {
  const map = new Map();

  const ensure = (class_name, section) => {
    const key = sectionKey(class_name, section);
    if (!map.has(key)) {
      map.set(key, {
        key,
        class_name: class_name ?? null,
        section: section ?? null,
        students: [],
        cohort: null,
        teachers: [],
      });
    }
    return map.get(key);
  };

  for (const s of students) ensure(s.class_name, s.section).students.push(s);

  // A cohort can exist before anyone is enrolled into it, so cohorts create
  // entries too rather than only decorating existing ones.
  for (const c of cohorts) {
    const entry = ensure(c.class_name, c.section);
    entry.cohort = c;
  }

  for (const t of teachers) {
    for (const a of t.assignments) {
      const entry = map.get(sectionKey(a.class_name, a.section));
      if (entry) entry.teachers.push({ ...t, is_primary: a.is_primary });
    }
  }

  return [...map.values()].sort(
    (a, b) =>
      String(a.class_name ?? '').localeCompare(String(b.class_name ?? ''), undefined, { numeric: true }) ||
      String(a.section ?? '').localeCompare(String(b.section ?? ''))
  );
}

/** Groups sections into the grade cards the /classes screen renders. */
export function buildGrades(sections) {
  const map = new Map();
  for (const s of sections) {
    const key = String(s.class_name ?? '—');
    if (!map.has(key)) map.set(key, { class_name: s.class_name, sections: [], studentCount: 0 });
    const g = map.get(key);
    g.sections.push(s);
    g.studentCount += s.students.length;
  }
  return [...map.values()].sort((a, b) =>
    String(a.class_name ?? '').localeCompare(String(b.class_name ?? ''), undefined, { numeric: true })
  );
}

/** Loads everything the roster screens need in one pass, for one school year. */
export async function fetchRoster(schoolId, academicYear) {
  const [students, allCohorts, teacherData, credentials, attendance, appUse] = await Promise.all([
    fetchStudents(schoolId),
    fetchCohorts(schoolId),
    fetchTeachers(schoolId),
    fetchCredentialsByUser(schoolId),
    fetchAttendance(schoolId),
    fetchAppUse(schoolId),
  ]);

  const cohorts = currentCohorts(allCohorts, academicYear);
  const teachers = currentTeachers(teacherData.teachers, cohorts, academicYear);
  const sections = buildSections({ students, cohorts, teachers });

  return {
    students,
    cohorts,
    teachers,
    credentials,
    attendance,
    appUse,
    sections,
    grades: buildGrades(sections),
  };
}

/**
 * Reissue a one-time login code.
 *
 * reissue_credential enforces the boundary itself: a school admin may only
 * reissue within their own school and it raises 42501 otherwise, so this does
 * not police it — it surfaces the error if it ever fires.
 *
 * The new code is returned ONCE. Only a hash is stored, so a lost slip is
 * replaced, never recovered, and reissuing clears redeemed_at so the
 * credential column flips back to unused.
 */
export async function reissueCredential(userId) {
  const { data, error } = await supabase.rpc('reissue_credential', { p_user_id: userId });
  if (error) throw error;
  return data;
}

/**
 * Reissue for several people at once.
 *
 * A teacher hands out thirty slips and five go missing — that is the real
 * workflow, so this returns one printable sheet rather than making the admin
 * repeat a single-row action. Failures are collected per person instead of
 * aborting the batch: one blocked account should not cost the other
 * twenty-nine their codes.
 */
export async function reissueMany(people) {
  const slips = [];
  const failures = [];
  for (const p of people) {
    try {
      const code = await reissueCredential(p.user_id);
      slips.push({
        name: p.name,
        login_id: p.login_id,
        credential_code: code,
        expires_at: null,
        role: p.role || 'student',
        group: p.group || 'Reissued',
      });
    } catch (e) {
      failures.push({ name: p.name, message: e.message || String(e) });
    }
  }
  return { slips, failures };
}
