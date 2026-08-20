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
 */
export async function setPrimaryClass({ schoolId, teacherId, className, section, academicYear }) {
  const { error: delErr } = await supabase
    .from('teacher_class')
    .delete()
    .eq('teacher_id', teacherId)
    .eq('is_primary', true);

  if (delErr) throw delErr;

  if (!className || !section) return;

  const { error } = await supabase
    .from('teacher_class')
    .upsert({
      teacher_id: teacherId,
      class_name: className,
      section,
      is_primary: true,
      academic_year: academicYear || null,
      school_id: schoolId,
    }, { onConflict: 'teacher_id,class_name,section' });

  if (error) throw error;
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
