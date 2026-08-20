/**
 * Column definitions and validation for the bulk importer.
 *
 * The allowed value lists below mirror the CHECK constraints on students,
 * teachers and import_batches. Keeping them in step matters: a value that
 * passes here but fails the constraint would blow up inside the edge function
 * mid-commit, after some accounts had already been created.
 */

export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];
export const STUDENT_STATUSES = ['Active', 'Inactive', 'Transferred', 'Graduated'];
export const TEACHER_STATUSES = ['Active', 'Inactive'];
export const STAFF_ROLES = [
  'Teacher', 'Class Teacher', 'Subject Teacher', 'Counsellor', 'Head of Department',
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** True only for a real YYYY-MM-DD calendar date (rejects 2026-02-31). */
export function isIsoDate(value) {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export const STUDENT_COLUMNS = [
  { key: 'school_code',            label: 'school_code',            required: true,  example: 'TESTSCH' },
  { key: 'admission_number',       label: 'admission_number',       required: true,  example: 'ADM2026001' },
  { key: 'first_name',             label: 'first_name',             required: true,  example: 'Aarav' },
  { key: 'last_name',              label: 'last_name',              required: true,  example: 'Sharma' },
  { key: 'date_of_birth',          label: 'date_of_birth',          required: false, example: '2011-04-18' },
  { key: 'gender',                 label: 'gender',                 required: false, example: 'Male' },
  { key: 'grade',                  label: 'grade',                  required: true,  example: '9' },
  { key: 'section',                label: 'section',                required: true,  example: 'A' },
  { key: 'roll_number',            label: 'roll_number',            required: false, example: '12' },
  { key: 'academic_year',          label: 'academic_year',          required: false, example: '2026-27' },
  { key: 'student_email',          label: 'student_email',          required: false, example: 'aarav@example.com' },
  { key: 'parent_guardian_name',   label: 'parent_guardian_name',   required: false, example: 'Rohit Sharma' },
  { key: 'parent_guardian_mobile', label: 'parent_guardian_mobile', required: false, example: '+91 98765 43210' },
  { key: 'parent_guardian_email',  label: 'parent_guardian_email',  required: false, example: 'rohit@example.com' },
  { key: 'preferred_language',     label: 'preferred_language',     required: false, example: 'English' },
  { key: 'status',                 label: 'status',                 required: false, example: 'Active' },
];

export const TEACHER_COLUMNS = [
  { key: 'school_code',    label: 'school_code',    required: true,  example: 'TESTSCH' },
  { key: 'employee_id',    label: 'employee_id',    required: true,  example: 'EMP2026001' },
  { key: 'first_name',     label: 'first_name',     required: true,  example: 'Anita' },
  { key: 'last_name',      label: 'last_name',      required: true,  example: 'Rao' },
  { key: 'email',          label: 'email',          required: false, example: 'anita.rao@example.com' },
  { key: 'mobile_number',  label: 'mobile_number',  required: false, example: '+91 98765 43210' },
  { key: 'gender',         label: 'gender',         required: false, example: 'Female' },
  { key: 'role',           label: 'role',           required: true,  example: 'Class Teacher' },
  { key: 'subjects',       label: 'subjects',       required: false, example: 'Mathematics; Statistics' },
  { key: 'grade_levels',   label: 'grade_levels',   required: false, example: '9; 10' },
  { key: 'class_sections', label: 'class_sections', required: false, example: '9-A; 10-B' },
  { key: 'joining_date',   label: 'joining_date',   required: false, example: '2019-06-03' },
  { key: 'status',         label: 'status',         required: false, example: 'Active' },
];

export const KINDS = {
  students: {
    key: 'students',
    label: 'Students',
    columns: STUDENT_COLUMNS,
    identifier: 'admission_number',
    dateFields: ['date_of_birth'],
    statuses: STUDENT_STATUSES,
    templateName: 'inmind-students-template.xlsx',
  },
  teachers: {
    key: 'teachers',
    label: 'Teachers',
    columns: TEACHER_COLUMNS,
    identifier: 'employee_id',
    dateFields: ['joining_date'],
    statuses: TEACHER_STATUSES,
    templateName: 'inmind-teachers-template.xlsx',
  },
};

/** Case-insensitive match against an allowed list, returning the canonical form. */
function canonical(value, allowed) {
  const hit = allowed.find((a) => a.toLowerCase() === String(value).trim().toLowerCase());
  return hit ?? null;
}

/**
 * Validates one parsed row.
 *
 * Returns { errors, warnings, normalised }. Errors block the commit;
 * warnings do not. `normalised` is what gets written to import_rows.raw, so
 * canonical casing reaches the edge function rather than whatever the school
 * happened to type.
 */
export function validateRow(kind, row, context) {
  const spec = KINDS[kind];
  const errors = [];
  const warnings = [];
  const out = { ...row };

  for (const col of spec.columns) {
    if (col.required && !String(row[col.key] ?? '').trim()) {
      errors.push(`${col.label} is required`);
    }
  }

  // school_code must be the admin's own school. The edge function trusts the
  // batch's school_id, so a mismatched code here means the file was prepared
  // for someone else and should not be silently absorbed.
  const code = String(row.school_code ?? '').trim().toUpperCase();
  if (code && context.schoolCode && code !== context.schoolCode.toUpperCase()) {
    errors.push(`school_code "${row.school_code}" is not this school (${context.schoolCode})`);
  } else if (code) {
    out.school_code = context.schoolCode ?? code;
  }

  for (const field of spec.dateFields) {
    const v = String(row[field] ?? '').trim();
    if (v && !isIsoDate(v)) errors.push(`${field} must be a real date in YYYY-MM-DD form`);
  }

  const gender = String(row.gender ?? '').trim();
  if (gender) {
    const g = canonical(gender, GENDERS);
    if (!g) errors.push(`gender must be one of: ${GENDERS.join(', ')}`);
    else out.gender = g;
  }

  const status = String(row.status ?? '').trim();
  if (status) {
    const s = canonical(status, spec.statuses);
    if (!s) errors.push(`status must be one of: ${spec.statuses.join(', ')}`);
    else out.status = s;
  }

  // Identifier: unique inside the file, and not already taken in this school.
  const idValue = String(row[spec.identifier] ?? '').trim();
  if (idValue) {
    const key = idValue.toUpperCase();
    if ((context.fileCounts.get(key) ?? 0) > 1) {
      errors.push(`${spec.identifier} "${idValue}" appears more than once in this file`);
    }
    if (context.existing.has(key)) {
      errors.push(`${spec.identifier} "${idValue}" already exists at this school`);
    }
  }

  if (kind === 'students') {
    if (!String(row.preferred_language ?? '').trim()) out.preferred_language = 'English';

    // Match the database trigger, which uppercases and trims grade/section on
    // write. Without doing the same here the file's "9-a" would fail to match
    // the stored "9-A" and every row would look like an unknown section.
    const g = String(row.grade ?? '').trim().toUpperCase();
    const sec = String(row.section ?? '').trim().toUpperCase();
    if (g) out.grade = g;
    if (sec) out.section = sec;

    // Scope: an import belongs to a section (or, from the grade screen, to a
    // grade). A row that disagrees is an error, not something to absorb —
    // silently importing 9-B students into 9-A is the failure this prevents.
    const lockedGrade = context.lockedGrade ? String(context.lockedGrade).toUpperCase() : null;
    const lockedSection = context.lockedSection ? String(context.lockedSection).toUpperCase() : null;

    if (lockedGrade && g && g !== lockedGrade) {
      errors.push(
        `This row is for grade ${g}, but you are importing into grade ${lockedGrade}`
      );
    }
    if (lockedSection && sec && sec !== lockedSection) {
      errors.push(
        `This row is for ${g || '?'}-${sec}, but you are importing into ${lockedGrade}-${lockedSection}`
      );
    }

    // Sections are created deliberately, never as a side effect of an import:
    // a cohort carries programme_start_date, and one invented here would have
    // no date and serve no content.
    const sectionKey = `${g}|${sec}`;
    if (g && sec && !lockedSection && !context.knownSections.has(sectionKey)) {
      errors.push(
        `Grade ${g} section ${sec} does not exist. Create the section first, then import into it.`
      );
    }
    if (row.student_email && !EMAIL_RE.test(String(row.student_email).trim())) {
      warnings.push('student_email does not look like an email address');
    }
    if (row.parent_guardian_email && !EMAIL_RE.test(String(row.parent_guardian_email).trim())) {
      warnings.push('parent_guardian_email does not look like an email address; sibling matching will be skipped');
    }
    if (!String(row.parent_guardian_name ?? '').trim()) {
      warnings.push('No parent_guardian_name — no parent account will be created for this student');
    }
  }

  if (kind === 'teachers') {
    const role = String(row.role ?? '').trim();
    if (role) {
      const r = canonical(role, STAFF_ROLES);
      if (!r) errors.push(`role must be one of: ${STAFF_ROLES.join(', ')}`);
      else out.role = r;
    }
    if (row.email && !EMAIL_RE.test(String(row.email).trim())) {
      warnings.push('email does not look like an email address');
    }
    // "9-A; 10-B" — anything else is silently dropped by the edge function,
    // so flag it here rather than letting the assignment vanish.
    const cs = String(row.class_sections ?? '').trim();
    if (cs) {
      const bad = cs.split(';').map((s) => s.trim()).filter(Boolean)
        .filter((pair) => pair.split('-').filter((p) => p.trim()).length !== 2);
      if (bad.length) {
        errors.push(`class_sections must look like "9-A; 10-B" — could not read: ${bad.join(', ')}`);
      }
    }
  }

  // Blank optional fields become null rather than "". The edge function writes
  // raw straight into the column with `?? null`, which does not catch an empty
  // string, so without this a skipped roll number lands as '' and every later
  // `is null` check on it silently misses.
  for (const key of Object.keys(out)) {
    if (typeof out[key] === 'string' && out[key].trim() === '') out[key] = null;
  }

  return { errors, warnings, normalised: out };
}

/**
 * Validates a whole file. Seat overrun is a batch-level warning applied to
 * every otherwise-valid row: it never blocks, per the import rules.
 */
export function validateRows(kind, rows, context) {
  const spec = KINDS[kind];

  const fileCounts = new Map();
  for (const row of rows) {
    const v = String(row[spec.identifier] ?? '').trim().toUpperCase();
    if (v) fileCounts.set(v, (fileCounts.get(v) ?? 0) + 1);
  }

  const ctx = { ...context, fileCounts };
  const results = rows.map((row, i) => {
    const { errors, warnings, normalised } = validateRow(kind, row, ctx);
    return { row_number: i + 1, raw: normalised, errors, warnings };
  });

  if (kind === 'students' && context.seatsLicensed > 0) {
    const incoming = results.filter((r) => r.errors.length === 0).length;
    const total = context.currentStudents + incoming;
    if (total > context.seatsLicensed) {
      const over = total - context.seatsLicensed;
      for (const r of results) {
        if (r.errors.length === 0) {
          r.warnings.push(
            `This import puts the school ${over} seat${over === 1 ? '' : 's'} over its licence ` +
            `(${total} of ${context.seatsLicensed})`
          );
        }
      }
    }
  }

  return results;
}

export function summarise(results) {
  const errorRows = results.filter((r) => r.errors.length > 0).length;
  const warningRows = results.filter((r) => r.errors.length === 0 && r.warnings.length > 0).length;
  return {
    total: results.length,
    valid: results.length - errorRows,
    errorRows,
    warningRows,
    cleanRows: results.length - errorRows - warningRows,
  };
}
