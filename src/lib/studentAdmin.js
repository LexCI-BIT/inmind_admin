import { supabase } from './supabase';

/**
 * Student record administration.
 *
 * Parent contact lives on the linked parent ACCOUNT, never on
 * students.parents_name / .parents_phone. Those columns are legacy from the
 * app's own signup flow, are null for every imported student, and are being
 * dropped — nothing here reads or writes them.
 */

/** Everything the profile screen shows for one student. */
export async function fetchStudentDetail({ schoolId, studentId }) {
  const { data: student, error } = await supabase
    .from('students')
    .select(
      'id, user_id, login_id, admission_number, roll_number, class_name, section, ' +
      'status, gender, preferred_language, date_of_birth, school_email, ' +
      'users:user_id (full_name, email)'
    )
    .eq('school_id', schoolId)
    .eq('id', studentId)
    .maybeSingle();

  if (error) throw error;
  if (!student) return null;

  const [enrolRes, attRes, linkRes, credRes] = await Promise.all([
    supabase
      .from('enrollments')
      .select('academic_year, grade, section, roll_number, is_current, created_at')
      .eq('student_id', student.user_id)
      .order('academic_year', { ascending: false }),
    supabase
      .from('v_student_attendance')
      .select('days_present, school_days, attendance_pct, last_seen')
      .eq('student_id', student.user_id)
      .maybeSingle(),
    supabase
      .from('parent_student')
      .select('parent_id, relationship, verified')
      .eq('student_id', student.user_id),
    supabase
      .from('user_credentials')
      .select('issued_at, expires_at, redeemed_at')
      .eq('user_id', student.user_id)
      .order('issued_at', { ascending: false })
      .limit(1),
  ]);

  // Parent account + the other children it is linked to. A shared account is
  // the correct model for a family, but it means editing contact details
  // affects every sibling — the UI has to say so before saving.
  let parent = null;
  let siblings = [];
  // True when the sibling lookup failed, so the UI can say "could not check"
  // rather than implying there are none.
  let siblingsUnknown = false;
  const parentId = linkRes.data?.[0]?.parent_id ?? null;

  if (parentId) {
    const [parentRes, sibRes] = await Promise.all([
      supabase
        .from('users')
        .select('id, full_name, phone_number, contact_email, email')
        .eq('id', parentId)
        .maybeSingle(),
      supabase
        .from('parent_student')
        .select('student_id')
        .eq('parent_id', parentId),
    ]);

    parent = parentRes.data ?? null;

    // A failure here must not blank the sibling list silently. An empty list
    // renders as "this parent has no other children", which is the same
    // screen as "we could not check" — and that difference is an admin
    // editing a shared number and surprising a family they never saw.
    if (sibRes.error) {
      console.warn('[student] sibling link lookup failed:', sibRes.error.message);
      siblingsUnknown = true;
    }

    const otherIds = (sibRes.data ?? [])
      .map((r) => r.student_id)
      .filter((id) => id !== student.user_id);

    if (otherIds.length) {
      const { data: sibNames, error: sibNamesErr } = await supabase
        .from('users').select('id, full_name').in('id', otherIds);

      if (sibNamesErr) {
        console.warn('[student] sibling name lookup failed:', sibNamesErr.message);
        siblingsUnknown = true;
      }
      siblings = sibNames ?? [];
    }
  }

  return {
    ...student,
    full_name: student.users?.full_name?.trim() || null,
    email: student.users?.email || student.school_email || null,
    enrollments: enrolRes.data ?? [],
    attendance: attRes.data
      ? { ...attRes.data, attendance_pct: attRes.data.attendance_pct === null ? null : Number(attRes.data.attendance_pct) }
      : null,
    credential: credRes.data?.[0] ?? null,
    parent,
    siblings,
    siblingsUnknown,
  };
}

/**
 * Updates the student record and, when the name changed, the users row.
 *
 * admission_number is deliberately absent: login_id is derived from it
 * (SCHOOLCODE_ADMISSIONNUMBER) and the auth account's email from login_id,
 * so changing it here would leave the login working on the OLD value while
 * the console displayed the NEW one.
 */
export async function updateStudent({ userId, fullName, patch }) {
  const { error: sErr } = await supabase.from('students').update(patch).eq('user_id', userId);
  if (sErr) throw sErr;

  if (fullName !== undefined) {
    const { error: uErr } = await supabase
      .from('users').update({ full_name: fullName }).eq('id', userId);
    if (uErr) throw uErr;
  }
}

export async function updateParentContact({ parentId, full_name, phone_number, contact_email }) {
  const { error } = await supabase
    .from('users')
    .update({
      full_name: full_name?.trim() || null,
      phone_number: phone_number?.trim() || null,
      contact_email: contact_email?.trim().toLowerCase() || null,
    })
    .eq('id', parentId);

  if (error) throw error;
}

/**
 * Moves a student to another section.
 *
 * Three writes. students.class_name/.section are what cohort resolution and
 * RLS read; the enrollments row is the per-year record; and any OTHER year
 * still flagged current is stood down first, because
 * uq_enrollments_one_current permits one current enrolment per student.
 *
 * The target year's row is updated when it exists and inserted when it does
 * not — enrollments_unique is (student_id, academic_year), so a second row
 * for the same year could never be created anyway.
 */
export async function moveStudentSection({
  userId, schoolId, className, section, academicYear, rollNumber,
}) {
  if (!schoolId || !academicYear) {
    throw new Error('Missing school or academic year — reload the page and try again.');
  }

  const { error: sErr } = await supabase
    .from('students')
    .update({ class_name: className, section })
    .eq('user_id', userId);

  if (sErr) throw sErr;

  // uq_enrollments_one_current allows a single current enrolment per student,
  // so any other year still flagged current has to be stood down BEFORE the
  // target row is raised — otherwise the update trips the index.
  const { error: standDownErr } = await supabase
    .from('enrollments')
    .update({ is_current: false })
    .eq('student_id', userId)
    .eq('is_current', true)
    .neq('academic_year', academicYear);

  if (standDownErr) throw standDownErr;

  const { data: existing, error: findErr } = await supabase
    .from('enrollments')
    .select('id')
    .eq('student_id', userId)
    .eq('academic_year', academicYear)
    .maybeSingle();

  if (findErr) throw findErr;

  if (existing) {
    const { error } = await supabase
      .from('enrollments')
      .update({ grade: className, section, is_current: true })
      .eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('enrollments')
      .insert({
        student_id: userId,
        school_id: schoolId,
        academic_year: academicYear,
        grade: className,
        section,
        roll_number: rollNumber ?? null,
        is_current: true,
      });
    if (error) throw error;
  }
}

/** Programme day a section is on today, or null when it has no cohort. */
export function programmeDayFor(cohort) {
  if (!cohort?.programme_start_date) return null;
  const start = new Date(`${cohort.programme_start_date}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  return Math.floor((new Date(new Date().toDateString()) - start) / 86400000) + 1;
}
