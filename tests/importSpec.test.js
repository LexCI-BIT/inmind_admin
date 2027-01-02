import { describe, expect, it } from 'vitest';
import { isIsoDate, summarise, validateRows } from '../src/lib/importSpec';

const student = (over = {}) => ({
  school_code: 'TST', admission_number: 'A1', first_name: 'Asha', last_name: 'Rao',
  grade: '9', section: 'A', status: 'Active', parent_guardian_name: 'R Rao', ...over,
});
const context = {
  schoolCode: 'TST', existing: new Set(), knownSections: new Set(['9|A']),
  seatsLicensed: 0, currentStudents: 0,
};

describe('student rows', () => {
  it('accepts a good row and tidies the grade and section', () => {
    const [r] = validateRows('students', [student({ section: ' a ' })], context);
    expect(r.errors).toEqual([]);
    expect(r.raw.section).toBe('A');
  });

  it('refuses an admission number this school already uses, whatever its case', () => {
    const [r] = validateRows('students', [student({ admission_number: 'a1' })],
      { ...context, existing: new Set(['A1']) });
    expect(r.errors.join()).toContain('already exists');
  });

  it('refuses the same admission number twice in one file', () => {
    const rows = validateRows('students', [student(), student()], context);
    expect(summarise(rows).errorRows).toBe(2);
  });

  it('refuses a section that does not exist and a row for another section', () => {
    const [unknown] = validateRows('students', [student({ section: 'Z' })], context);
    expect(unknown.errors.join()).toContain('does not exist');
    const [other] = validateRows('students', [student({ section: 'B' })],
      { ...context, lockedGrade: '9', lockedSection: 'A' });
    expect(other.errors.join()).toContain('importing into 9-A');
  });
});

it('only accepts real dates', () => {
  expect(isIsoDate('2026-02-28')).toBe(true);
  expect(isIsoDate('2026-02-31')).toBe(false);
  expect(isIsoDate('28/02/2026')).toBe(false);
});
