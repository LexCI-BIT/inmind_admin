import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { LoadingCard, ErrorCard, EmptyCard } from './ui';
import { useAuth } from '../lib/AuthContext';
import { fetchStudents, fetchTeachers } from '../lib/queries';
import { confirmNavigation } from '../lib/navGuard';

const MAX_RESULTS = 20;
const DEBOUNCE_MS = 200;

const clean = (v) => String(v ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

/** People matching the term. Exact matches come first, then "starts with", so
 *  typing a roll number is not buried under IDs that merely contain it. */
function findPeople(people, term, fields) {
  return people
    .map((person) => {
      const values = fields.map((f) => clean(person[f])).filter(Boolean);
      const score = values.includes(term) ? 0
        : values.some((v) => v.startsWith(term)) ? 1
          : values.some((v) => v.includes(term)) ? 2 : 3;
      return { person, score };
    })
    .filter((m) => m.score < 3)
    .sort((a, b) => a.score - b.score)
    .map((m) => m.person);
}

function Group({ title, matches, children }) {
  if (matches.length === 0) return null;
  return (
    <div className="mb-4">
      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">
        {title} ({matches.length})
      </p>
      <div className="rounded-[16px] overflow-hidden border border-gray-200 divide-y divide-gray-100">
        {matches.slice(0, MAX_RESULTS).map(children)}
      </div>
      {matches.length > MAX_RESULTS && (
        <p className="text-[10px] text-gray-500 mt-1.5">
          Showing the first {MAX_RESULTS}. Type more to narrow the list.
        </p>
      )}
    </div>
  );
}

function PersonRow({ name, line, onClick }) {
  return (
    <button onClick={onClick} className="w-full text-left bg-white hover:bg-[#f7f8fa] px-4 py-3 flex items-center gap-3 transition-colors">
      <div className="size-9 rounded-full bg-[#e8f4fc] grid place-items-center shrink-0 text-[12px] font-bold text-[#1a5276]">
        {(name || '?').charAt(0).toUpperCase()}
      </div>
      <div className="min-w-0">
        <p className="text-[13px] font-bold text-gray-900 leading-tight truncate">
          {name || <span className="text-gray-400 italic font-medium">Name not set</span>}
        </p>
        <p className="text-[10px] text-gray-500 mt-0.5 break-all">{line}</p>
      </div>
    </button>
  );
}

function SearchOverlay({ onClose }) {
  const navigate = useNavigate();
  const { activeSchoolId } = useAuth();
  const [text, setText] = useState('');
  const [term, setTerm] = useState('');
  const [people, setPeople] = useState(null); // null while loading

  // Students and teachers load on their own, so one failing still leaves the
  // other searchable, with a note saying what is missing.
  const load = useCallback(async (isCurrent = () => true) => {
    setPeople(null);
    if (!activeSchoolId) {
      setPeople({ students: [], teachers: [], errors: ['No school is linked to this account.'] });
      return;
    }
    const [s, t] = await Promise.allSettled([fetchStudents(activeSchoolId), fetchTeachers(activeSchoolId)]);
    if (!isCurrent()) return;
    setPeople({
      students: s.value ?? [],
      teachers: t.value?.teachers ?? [],
      errors: [
        s.reason && `Could not load students: ${s.reason.message || s.reason}`,
        t.reason && `Could not load teachers: ${t.reason.message || t.reason}`,
      ].filter(Boolean),
    });
  }, [activeSchoolId]);

  useEffect(() => {
    let alive = true;
    load(() => alive);
    return () => { alive = false; };
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(clean(text)), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const students = useMemo(
    () => (term && people ? findPeople(people.students, term, ['full_name', 'login_id', 'roll_number', 'admission_number']) : []),
    [people, term]
  );
  const teachers = useMemo(
    () => (term && people ? findPeople(people.teachers, term, ['full_name', 'login_id', 'employee_id']) : []),
    [people, term]
  );

  const go = (path) => {
    // Same check as the sidebar: unprinted login codes are lost on leaving.
    if (!confirmNavigation()) return;
    onClose();
    navigate(path);
  };

  const errors = people?.errors ?? [];

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Search people" className="fixed inset-0 z-50 bg-[#f0f4f8]">
      <div className="mx-auto h-full w-full max-w-[440px] flex flex-col">
        <div className="bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Name, login ID, roll, admission or employee no."
              aria-label="Search students and teachers"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
            />
          </div>
          <button onClick={onClose} aria-label="Close search" className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {!people && <LoadingCard />}

          {errors.length > 0 && (
            <div className="flex flex-col gap-2 mb-4">
              {errors.map((message) => <ErrorCard key={message} message={message} />)}
              <button onClick={() => load()} className="self-start text-[12px] font-bold text-[#2980b9] hover:text-[#1a5276]">
                Try again
              </button>
            </div>
          )}

          {people && !term && errors.length < 2 && (
            <p className="text-[11.5px] text-gray-500 text-center py-6">
              Type to find a student or teacher in your school.
            </p>
          )}

          {people && term && students.length + teachers.length === 0 && errors.length === 0 && (
            <EmptyCard title="No one found" body="Check the spelling, or try a login ID or roll number." />
          )}

          <Group title="Students" matches={students}>
            {(s) => (
              <PersonRow
                key={s.id}
                name={s.full_name}
                line={[
                  `Grade ${s.class_name ?? '—'}-${s.section ?? '—'}`,
                  `Roll ${s.roll_number || '—'}`,
                  s.login_id,
                  s.admission_number && `Adm. ${s.admission_number}`,
                ].filter(Boolean).join(' · ')}
                onClick={() => go(
                  `/classes/${encodeURIComponent(s.class_name || '—')}/${encodeURIComponent(s.section || '—')}/student/${s.id}`
                )}
              />
            )}
          </Group>

          <Group title="Teachers" matches={teachers}>
            {(t) => (
              <PersonRow
                key={t.id}
                name={t.full_name}
                line={['Teacher', t.login_id, t.employee_id && `Emp. ${t.employee_id}`].filter(Boolean).join(' · ')}
                onClick={() => go('/teachers')}
              />
            )}
          </Group>
        </div>
      </div>
    </div>,
    document.body
  );
}

export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const close = useCallback(() => { setOpen(false); buttonRef.current?.focus(); }, []);

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(true)}
        aria-label="Search students and teachers"
        className="size-9 rounded-lg hover:bg-gray-100 grid place-items-center transition-colors"
      >
        <Search className="w-[18px] h-[18px] text-gray-500" />
      </button>
      {/* Mounted only while open: that is what loads the people. */}
      {open && <SearchOverlay onClose={close} />}
    </>
  );
}
