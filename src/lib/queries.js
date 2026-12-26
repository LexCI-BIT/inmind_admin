import { supabase } from './supabase';

/**
 * Every query here filters school_id explicitly.
 *
 * That is deliberate belt-and-braces: the RLS policies on students, teachers
 * and cohorts are NOT school-scoped today (students_select is
 * `user_id = auth.uid() OR current_role() IN ('admin','teacher')`, with no
 * school predicate), so the database would happily hand back another school's
 * rows once a second school exists. The client filter keeps this console
 * correct in the meantime, and becomes a harmless no-op once the policies are
 * tightened.
 *
 * Nothing in this file reads trait scores, metrics, check-ins or reflections.
 * Admins manage accounts; behavioural data is not theirs to see.
 */

/** Most recent credential per user, keyed by user_id. */
export async function fetchCredentialsByUser(schoolId) {
  const { data, error } = await supabase
    .from('user_credentials')
    .select('user_id, issued_at, expires_at, redeemed_at')
    .eq('school_id', schoolId)
    .order('issued_at', { ascending: false });

  if (error) throw error;

  const byUser = new Map();
  // Ordered newest first, so the first row seen for a user is the current one.
  for (const row of data ?? []) {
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
  const { data, error } = await supabase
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
    .order('roll_number');

  if (error) throw error;

  return (data ?? []).map((s) => ({
    ...s,
    full_name: s.users?.full_name?.trim() || null,
    email: s.users?.email || s.school_email || null,
  }));
}

export async function fetchTeachers(schoolId) {
  const [teachersRes, assignmentsRes] = await Promise.all([
    supabase
      .from('teachers')
      .select(
        'id, user_id, login_id, employee_id, staff_role, subjects, grade_levels, ' +
        'status, joining_date, mobile_number, gender, users:user_id (full_name, email)'
      )
      .eq('school_id', schoolId),
    supabase
      .from('teacher_class')
      .select('teacher_id, class_name, section, is_primary, academic_year')
      .eq('school_id', schoolId),
  ]);

  if (teachersRes.error) throw teachersRes.error;
  if (assignmentsRes.error) throw assignmentsRes.error;

  const byTeacher = new Map();
  for (const a of assignmentsRes.data ?? []) {
    if (!byTeacher.has(a.teacher_id)) byTeacher.set(a.teacher_id, []);
    byTeacher.get(a.teacher_id).push(a);
  }

  const teachers = (teachersRes.data ?? [])
    .map((t) => ({
      ...t,
      full_name: t.users?.full_name?.trim() || null,
      email: t.users?.email || null,
      assignments: byTeacher.get(t.user_id) ?? [],
    }))
    .sort(byText((t) => t.full_name));

  return { teachers, assignments: assignmentsRes.data ?? [] };
}

export async function fetchCohorts(schoolId) {
  const { data, error } = await supabase
    .from('cohorts')
    .select('id, class_name, section, programme_start_date, academic_year, room, capacity')
    .eq('school_id', schoolId);

  if (error) throw error;
  return data ?? [];
}

/**
 * Attendance here means app participation — days a student opened InMind —
 * not anything they said or scored inside it. That distinction is why an
 * admin may see it at all.
 */
export async function fetchAttendance(schoolId) {
  const [studentRes, sectionRes] = await Promise.all([
    supabase
      .from('v_student_attendance')
      .select('student_id, days_present, school_days, attendance_pct, last_seen')
      .eq('school_id', schoolId),
    supabase
      .from('v_section_attendance')
      .select('class_name, section, students, avg_attendance_pct, regular, rarely_active, active_today')
      .eq('school_id', schoolId),
  ]);

  // Attendance is decoration, never load-bearing: if either view is
  // unavailable the roster still renders, just without percentages.
  const byStudent = new Map();
  for (const r of studentRes.data ?? []) {
    byStudent.set(r.student_id, {
      ...r,
      attendance_pct: r.attendance_pct === null ? null : Number(r.attendance_pct),
    });
  }

  const bySection = new Map();
  for (const r of sectionRes.data ?? []) {
    bySection.set(sectionKey(r.class_name, r.section), {
      ...r,
      avg_attendance_pct: r.avg_attendance_pct === null ? null : Number(r.avg_attendance_pct),
    });
  }

  return { byStudent, bySection, error: studentRes.error || sectionRes.error || null };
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

/** Loads everything the roster screens need in one pass. */
export async function fetchRoster(schoolId) {
  const [students, cohorts, teacherData, credentials, attendance] = await Promise.all([
    fetchStudents(schoolId),
    fetchCohorts(schoolId),
    fetchTeachers(schoolId),
    fetchCredentialsByUser(schoolId),
    fetchAttendance(schoolId),
  ]);

  const sections = buildSections({
    students,
    cohorts,
    teachers: teacherData.teachers,
  });

  return {
    students,
    cohorts,
    teachers: teacherData.teachers,
    assignments: teacherData.assignments,
    credentials,
    attendance,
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
