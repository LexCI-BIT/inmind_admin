// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const api = vi.hoisted(() => ({ create: null, reissue: null }));
vi.mock('../src/lib/supabase', () => ({ supabase: {}, SUPABASE_URL: 'http://test' }));
vi.mock('../src/lib/importApi', () => ({ createStudentManually: (a) => api.create(a) }));
vi.mock('../src/lib/queries', () => ({ reissueMany: (p) => api.reissue(p) }));

const { AddStudentModal } = await import('../src/components/modals/AddStudentModal');
const { ReissuePanel } = await import('../src/components/ReissuePanel');
const { confirmNavigation } = await import('../src/lib/navGuard');

const school = { name: 'Test School', code: 'TST', academic_year: '2026-27' };
const sections = [{ class_name: '9', section: 'A' }];
const people = [{ user_id: 't1', name: 'Ravi', login_id: 'TST_E1', role: 'teacher', group: 'Staff' }];
const slip = { name: 'Ravi', login_id: 'TST_E1', credential_code: 'NEW-CODE', role: 'teacher', group: 'Staff' };

beforeEach(() => { window.confirm = vi.fn(() => false); });
afterEach(cleanup);

it('keeps the same box while typing in Add Student', () => {
  const { container } = render(
    <AddStudentModal isOpen onClose={() => {}} schoolId={1} school={school} sections={sections} />
  );
  const box = container.querySelector('#st-first');
  box.focus();
  fireEvent.change(box, { target: { value: 'A' } });
  expect(container.querySelector('#st-first')).toBe(box);
  expect(document.activeElement).toBe(box);
});

it('asks before the new codes are closed or navigated away from', async () => {
  api.reissue = async () => ({ slips: [slip], failures: [] });
  const onClose = vi.fn();
  render(<ReissuePanel people={people} schoolName="Test School" schoolCode="TST" onClose={onClose} />);

  // Nothing to lose yet, so nothing is asked.
  expect(confirmNavigation()).toBe(true);
  fireEvent.click(screen.getByText('Reissue 1 code'));
  await screen.findByText('NEW-CODE');

  fireEvent.click(screen.getByLabelText('Close'));
  expect(onClose).not.toHaveBeenCalled();
  expect(confirmNavigation()).toBe(false);

  window.confirm = vi.fn(() => true);
  fireEvent.click(screen.getByLabelText('Close'));
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('shows why when no code could be reissued', async () => {
  api.reissue = async () => ({ slips: [], failures: [{ name: 'Ravi', message: 'not allowed' }] });
  render(<ReissuePanel people={people} onClose={() => {}} />);
  fireEvent.click(screen.getByText('Reissue 1 code'));
  expect(await screen.findByText('Ravi: not allowed')).toBeTruthy();
  expect(confirmNavigation()).toBe(true);
});
