import { supabase, SUPABASE_URL } from './supabase';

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

  const [enrolRes, registerRes, appUseRes, linkRes, credRes] = await Promise.all([
    supabase
      .from('enrollments')
      .select('academic_year, grade, section, roll_number, is_current, created_at')
      .eq('student_id', student.user_id)
      .order('academic_year', { ascending: false }),
    supabase.rpc('school_student_attendance', { p_student: student.user_id }),
    supabase
      .from('v_student_attendance')
      .select('days_present, school_days, attendance_pct, last_seen')
      .eq('student_id', student.user_id)
      .maybeSingle(),
    supabase
      .from('parent_student')
      .select('parent_id, relationship, verified')
      .eq('student_id', student.user_id)
      .order('verified', { ascending: false })
      .order('id'),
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
  // Kept apart from "no parent": on a failed lookup the screen must not offer
  // to add a parent the student may already have.
  let parentError = linkRes.error?.message ?? null;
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

    parent = parentRes.data ? { ...parentRes.data, relationship: linkRes.data[0].relationship } : null;
    if (!parent) parentError = parentRes.error?.message ?? 'the linked parent account could not be read';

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
    // The school register teachers mark. Kept apart from app use, each with
    // its own error, so one failing never hides the other.
    attendance: registerRes.data ?? null,
    attendanceError: registerRes.error?.message ?? null,
    appUse: appUseRes.data
      ? { ...appUseRes.data, attendance_pct: appUseRes.data.attendance_pct === null ? null : Number(appUseRes.data.attendance_pct) }
      : null,
    appUseError: appUseRes.error?.message ?? null,
    credential: credRes.data?.[0] ?? null,
    parent,
    parentError,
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

export const RELATIONSHIPS = [
  { value: 'father', label: 'Father' },
  { value: 'mother', label: 'Mother' },
  { value: 'guardian', label: 'Guardian' },
  { value: 'other', label: 'Other' },
];

/** Parents already at this school with the same mobile or email. */
export async function findParentMatches({ studentId, email, phone }) {
  const { data, error } = await supabase.rpc('school_parent_matches', {
    p_student: studentId, p_email: email || null, p_phone: phone || null,
  });
  if (error) throw error;
  return data ?? [];
}

/** Links a parent who already has a login, so brothers and sisters share it. */
export async function linkParent({ studentId, parentId, relationship }) {
  const { error } = await supabase.rpc('school_link_parent', {
    p_student: studentId, p_parent: parentId, p_relationship: relationship,
  });
  if (error) throw error;
}

/**
 * Makes a parent login through the add-parent edge function. Like
 * commit-import, the answer is the only time the code exists in plain text.
 *
 * An error with `unsure` set means no clear answer came back, so the parent
 * may or may not have been added: trying again blindly could make a second one.
 */
export async function addParent({ studentId, full_name, phone_number, contact_email, relationship }) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Your session expired. Sign in again.');

  let res;
  let body;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/add-parent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ student_id: studentId, full_name, phone_number, contact_email, relationship }),
    });
    body = await res.json();
  } catch {
    body = null;
  }

  if (res?.ok && body?.credential_code) return body;
  if (body?.error) throw new Error(body.error);
  throw Object.assign(new Error('No clear answer came back from the server.'), { unsure: true });
}

/** True when the student has a linked parent now. Used when addParent is unsure. */
export async function hasParent(studentId) {
  const { data, error } = await supabase
    .from('parent_student').select('id').eq('student_id', studentId).limit(1);
  if (error) throw error;
  return data.length > 0;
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
