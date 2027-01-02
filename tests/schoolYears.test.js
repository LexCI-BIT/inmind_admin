import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/lib/supabase', () => ({ supabase: {}, SUPABASE_URL: 'http://test' }));
const { buildSections, currentCohorts, currentTeachers, fetchAll } = await import('../src/lib/queries');

const NOW = '2026-27';
const OLD = '2025-26';
const cohort = (section, academic_year) => ({ class_name: '9', section, academic_year });
const teacher = (name, ...classes) => ({
  full_name: name,
  assignments: classes.map(([section, academic_year]) => ({ class_name: '9', section, academic_year, is_primary: true })),
});

function sections(allCohorts, allTeachers) {
  const cohorts = currentCohorts(allCohorts, NOW);
  return buildSections({ students: [], cohorts, teachers: currentTeachers(allTeachers, cohorts, NOW) });
}

describe('a section that exists in two years', () => {
  it.each([[[NOW, OLD]], [[OLD, NOW]]])('shows only this year, loaded as %s', (order) => {
    const [a] = sections(order.map((y) => cohort('A', y)), [teacher('Last', ['A', OLD]), teacher('This', ['A', NOW])]);
    expect(a.cohort.academic_year).toBe(NOW);
    expect(a.teachers.map((t) => t.full_name)).toEqual(['This']);
  });
});

describe('a section that exists only in an older year', () => {
  it('is kept, with teachers from that year and from this one', () => {
    const [c] = sections([cohort('C', OLD)], [teacher('Last', ['C', OLD]), teacher('This', ['C', NOW])]);
    expect(c.cohort.academic_year).toBe(OLD);
    expect(c.teachers.map((t) => t.full_name)).toEqual(['Last', 'This']);
  });
});

describe('fetchAll', () => {
  it('reads past the 1,000-row limit', async () => {
    const all = Array.from({ length: 2500 }, (_, i) => i);
    const rows = await fetchAll(() => ({ range: async (a, b) => ({ data: all.slice(a, b + 1), error: null }) }));
    expect(rows).toEqual(all);
  });

  it('throws instead of returning part of the list', async () => {
    await expect(fetchAll(() => ({ range: async () => ({ data: null, error: new Error('down') }) })))
      .rejects.toThrow('down');
  });
});
