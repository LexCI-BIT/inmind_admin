import { supabase } from './supabase';

/**
 * Section administration.
 *
 * A section is a cohorts row:
 *   class_name, section, programme_start_date, academic_year, school_id,
 *   room, capacity
 */

/**
 * Existing sections keyed by class|section|academic_year.
 *
 * The year is part of the key because uq_cohorts_school_class_section is
 * (school_id, class_name, section, academic_year) — the SAME section may
 * exist again in a new academic year. Keying on class|section alone would
 * refuse to create 9-A for next year while this year's 9-A exists.
 *
 * A database trigger uppercases and trims class_name/section on every write
 * path, so these keys are already canonical — no case folding needed.
 */
export async function fetchExistingSections(schoolId) {
  const { data, error } = await supabase
    .from('cohorts')
    .select('class_name, section, academic_year')
    .eq('school_id', schoolId);

  if (error) throw error;
  return new Set((data ?? []).map((c) => sectionYearKey(c.class_name, c.section, c.academic_year)));
}

export const sectionYearKey = (className, section, academicYear) =>
  `${String(className ?? '').toUpperCase()}|${String(section ?? '').toUpperCase()}|${academicYear ?? ''}`;

export async function createSection({ schoolId, className, section, programmeStartDate, academicYear, room, capacity }) {
  if (!schoolId || !academicYear) {
    // academic_year is part of uq_cohorts_school_class_section. A null there
    // compares as distinct, so it would let a duplicate section through the
    // very index meant to stop one.
    throw new Error(
      !schoolId
        ? 'Missing school context — reload the page and try again.'
        : 'This school has no academic year set. Add one before creating classes.'
    );
  }

  const { data, error } = await supabase
    .from('cohorts')
    .insert({
      school_id: schoolId,
      class_name: String(className).trim(),
      section: String(section).trim(),
      programme_start_date: programmeStartDate,
      academic_year: academicYear,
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
  const { error } = await supabase
    .from('teacher_class')
    .upsert({
      teacher_id: teacherId,
      class_name: String(className).trim(),
      section: String(section).trim(),
      is_primary: true,
      academic_year: academicYear,
      school_id: schoolId,
    }, { onConflict: 'teacher_id,school_id,class_name,section,academic_year' });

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

/**
 * Active teachers annotated with the class they already hold.
 *
 * Holding a class means an is_primary row for some section in the given
 * year or later; last year's class does not stop a teacher taking one now. A teacher can be
 * a SUBJECT teacher (is_primary = false) of any number of sections and stay
 * eligible — the exclusion is on is_primary only, because a class teacher is
 * a single pastoral role, not a timetable entry.
 */
export async function fetchClassTeacherCandidates(schoolId, academicYear) {
  const [teachersRes, primaryRes] = await Promise.all([
    supabase
      .from('teachers')
      .select('user_id, status, users:user_id (full_name, email)')
      .eq('school_id', schoolId)
      .eq('status', 'Active'),
    supabase
      .from('teacher_class')
      .select('teacher_id, class_name, section, academic_year')
      .eq('school_id', schoolId)
      .eq('is_primary', true),
  ]);

  if (teachersRes.error) throw teachersRes.error;
  if (primaryRes.error) throw primaryRes.error;

  const holdsBy = new Map(
    (primaryRes.data ?? [])
      .filter((a) => !a.academic_year || !academicYear || a.academic_year >= academicYear)
      .map((a) => [a.teacher_id, `${a.class_name}-${a.section}`])
  );

  const candidates = (teachersRes.data ?? [])
    .map((t) => ({
      user_id: t.user_id,
      name: t.users?.full_name?.trim() || t.users?.email || 'Unnamed teacher',
      email: t.users?.email ?? null,
      holds: holdsBy.get(t.user_id) ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { candidates, totalActive: candidates.length };
}

/**
 * Sets the class teacher for one section.
 *
 * Delete-then-insert, in that order, so a reassignment never trips
 * uq_teacher_class_one_primary — the incumbent's row is gone before the new
 * one lands. Only THIS section's primary row is touched; the teacher's
 * subject assignments elsewhere are left alone.
 */
export async function setSectionClassTeacher({
  schoolId, className, section, teacherId, academicYear,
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
    .eq('school_id', schoolId)
    .eq('class_name', className)
    .eq('section', section)
    .eq('academic_year', academicYear)
    .eq('is_primary', true);

  if (delErr) throw delErr;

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
    if (error.code === '23505') {
      throw new Error(
        `${className}-${section} already has a class teacher — remove them first.`
      );
    }
    throw error;
  }
}

/** Clears the class teacher for one section, leaving subject roles intact. */
export async function removeSectionClassTeacher({ schoolId, className, section, academicYear }) {
  if (!schoolId || !academicYear) {
    // Class teacher is a per-year role, so a removal has to name the year it
    // is removing from — without it this would clear every year's assignment
    // for the section, not just this one.
    throw new Error('Missing school or academic year — reload the page and try again.');
  }
  const { error } = await supabase
    .from('teacher_class')
    .delete()
    .eq('school_id', schoolId)
    .eq('class_name', className)
    .eq('section', section)
    .eq('academic_year', academicYear)
    .eq('is_primary', true);

  if (error) throw error;
}
