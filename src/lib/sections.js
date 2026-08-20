import { supabase } from './supabase';

/**
 * Section administration.
 *
 * A section is a cohorts row:
 *   class_name, section, programme_start_date, academic_year, school_id,
 *   room, capacity
 */

export async function fetchExistingSections(schoolId) {
  const { data, error } = await supabase
    .from('cohorts')
    .select('class_name, section')
    .eq('school_id', schoolId);

  if (error) throw error;
  // A database trigger uppercases and trims class_name/section on every write
  // path, so these keys are already canonical — no case folding needed.
  return new Set((data ?? []).map((c) => `${c.class_name}|${c.section}`));
}

export async function createSection({ schoolId, className, section, programmeStartDate, academicYear, room, capacity }) {
  const { data, error } = await supabase
    .from('cohorts')
    .insert({
      school_id: schoolId,
      class_name: String(className).trim(),
      section: String(section).trim(),
      programme_start_date: programmeStartDate,
      academic_year: academicYear || null,
      room: room?.trim() || null,
      capacity: Number.isFinite(capacity) ? capacity : null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Assigns a class teacher. Separate from createSection on purpose: the
 * teacher_class write policy is `current_role() = 'admin'`, which excludes
 * superadmin, so this can fail independently of the section itself. The
 * caller reports that rather than rolling the section back.
 */
export async function assignClassTeacher({ schoolId, teacherId, className, section, academicYear }) {
  const { error } = await supabase
    .from('teacher_class')
    .upsert({
      teacher_id: teacherId,
      class_name: String(className).trim(),
      section: String(section).trim(),
      is_primary: true,
      academic_year: academicYear || null,
      school_id: schoolId,
    }, { onConflict: 'teacher_id,class_name,section' });

  if (error) throw error;
}

/** Teachers available to be named class teacher, newest names last. */
export async function fetchAssignableTeachers(schoolId) {
  const { data, error } = await supabase
    .from('teachers')
    .select('user_id, status, users:user_id (full_name, email)')
    .eq('school_id', schoolId)
    .eq('status', 'Active');

  if (error) throw error;

  return (data ?? [])
    .map((t) => ({
      user_id: t.user_id,
      name: t.users?.full_name?.trim() || t.users?.email || 'Unnamed teacher',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
