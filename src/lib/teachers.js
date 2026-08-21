import { supabase } from './supabase';

/**
 * Teacher record editing.
 *
 * Only fields that exist on the teachers table. There is no "years of
 * experience" column and no leave state — tenure is derived from
 * joining_date, and status is the CHECK-constrained Active/Inactive.
 */

export async function updateTeacher({ userId, patch }) {
  const { error } = await supabase
    .from('teachers')
    .update(patch)
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Replaces a teacher's primary class assignment.
 *
 * Delete-then-insert rather than upsert: the teacher may be moving off a
 * section entirely, and an upsert would leave the old row behind as a second
 * primary assignment.
 *
 * `uq_teacher_class_one_primary` makes co-primaries impossible at the
 * database level, so taking over a section that already has a class teacher
 * REQUIRES demoting the incumbent. That never happens implicitly —
 * `replaceExisting` has to be passed, and the UI only passes it after the
 * admin has confirmed who they are displacing.
 */
export async function setPrimaryClass({
  schoolId, teacherId, className, section, academicYear, replaceExisting = false,
}) {
  if (!schoolId || !academicYear) {
    // Both are part of teacher_class_unique. A null school_id also makes the
    // row invisible to every school-scoped query, and a null academic_year
    // defeats the index entirely — NULLs compare as distinct, so duplicates
    // stop being caught.
    throw new Error(
      !schoolId
        ? 'Missing school context — reload the page and try again.'
        : "This school has no academic year set. Add one before assigning class teachers."
    );
  }
  const { error: delErr } = await supabase
    .from('teacher_class')
    .delete()
    .eq('teacher_id', teacherId)
    .eq('academic_year', academicYear)
    .eq('is_primary', true);

  if (delErr) throw delErr;

  if (!className || !section) return;

  if (replaceExisting) {
    const { error: demoteErr } = await supabase
      .from('teacher_class')
      .delete()
      .eq('school_id', schoolId)
      .eq('class_name', className)
      .eq('section', section)
      .eq('academic_year', academicYear)
      .eq('is_primary', true);
    if (demoteErr) throw demoteErr;
  }

  const { error } = await supabase
    .from('teacher_class')
    .upsert({
      teacher_id: teacherId,
      class_name: className,
      section,
      is_primary: true,
      academic_year: academicYear,
      school_id: schoolId,
    }, { onConflict: 'teacher_id,school_id,class_name,section,academic_year' });

  if (error) {
    // 23505 against the one-primary index means someone took the section
    // between the check and the write. Say so plainly.
    if (error.code === '23505') {
      throw new Error(
        `Grade ${className} — ${section} already has a class teacher. ` +
        'Reopen this form to see who, and confirm the replacement.'
      );
    }
    throw error;
  }
}

/** Whole years since joining, or null when no joining date is recorded. */
export function tenureYears(joiningDate) {
  if (!joiningDate) return null;
  const start = new Date(`${joiningDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  const beforeAnniversary =
    now.getMonth() < start.getMonth() ||
    (now.getMonth() === start.getMonth() && now.getDate() < start.getDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}
