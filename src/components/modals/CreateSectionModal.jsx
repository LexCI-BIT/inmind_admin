import { useEffect, useMemo, useState } from 'react';
import {
  X, Plus, Check, DoorOpen, Users, ChevronDown, AlertCircle, Info,
  CalendarClock, UserCircle2,
} from 'lucide-react';
import {
  createSection, fetchExistingSections, assignClassTeacher, fetchAssignableTeachers,
  sectionYearKey,
} from '../../lib/sections';

const todayIso = () => new Date().toISOString().slice(0, 10);
const NEW_GRADE = '__new__';

/**
 * Add a New Class — the single section-creation form, used from the
 * dashboard, the teachers screen and inside a grade.
 *
 * `fixedGrade` locks the grade when the form is opened from within one, so
 * the same component serves both entry points instead of a near-duplicate.
 */
export function CreateSectionModal({
  isOpen, onClose, schoolId, school, sections, fixedGrade = null, onCreated,
}) {
  const [gradeChoice, setGradeChoice] = useState('');
  const [newGrade, setNewGrade] = useState('');
  const [section, setSection] = useState('');
  const [room, setRoom] = useState('');
  const [capacity, setCapacity] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [teachers, setTeachers] = useState([]);
  const [existing, setExisting] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const grades = useMemo(
    () => [...new Set((sections ?? []).map((s) => s.class_name).filter(Boolean))]
      .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })),
    [sections]
  );

  useEffect(() => {
    if (!isOpen) return;
    setGradeChoice(fixedGrade ?? '');
    setNewGrade('');
    setSection('');
    setRoom('');
    setCapacity('');
    setTeacherId('');
    setStartDate(todayIso());
    setError('');
    setNotice('');
    fetchExistingSections(schoolId).then(setExisting).catch(() => setExisting(new Set()));
    fetchAssignableTeachers(schoolId).then(setTeachers).catch(() => setTeachers([]));
  }, [isOpen, schoolId, fixedGrade]);

  if (!isOpen) return null;

  const grade = fixedGrade ?? (gradeChoice === NEW_GRADE ? newGrade.trim() : gradeChoice);

  const dayNumber = (() => {
    const start = new Date(`${startDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return null;
    return Math.floor((new Date(new Date().toDateString()) - start) / 86400000) + 1;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');

    const name = section.trim();
    if (!grade) { setError('Choose a grade.'); return; }
    if (!name) { setError('Enter a section name.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) { setError('Choose a programme start date.'); return; }
    // Scoped to the academic year: the same section may legitimately exist
    // again next year, and the database index allows exactly that.
    if (existing.has(sectionYearKey(grade, name, school?.academic_year))) {
      setError(
        `Grade ${grade} section ${name} already exists` +
        `${school?.academic_year ? ` for ${school.academic_year}` : ''}.`
      );
      return;
    }
    const seats = capacity.trim() === '' ? null : Number(capacity);
    if (seats !== null && (!Number.isInteger(seats) || seats < 1)) {
      setError('Capacity must be a whole number of seats, or left blank.');
      return;
    }

    setSubmitting(true);
    try {
      const row = await createSection({
        schoolId,
        className: grade,
        section: name,
        programmeStartDate: startDate,
        academicYear: school?.academic_year,
        room,
        capacity: seats ?? undefined,
      });

      // The class exists from here. A failed teacher assignment is reported,
      // not rolled back — losing the class would be the worse outcome.
      if (teacherId) {
        try {
          await assignClassTeacher({
            schoolId, teacherId, className: grade, section: name,
            academicYear: school?.academic_year,
          });
        } catch (assignErr) {
          onCreated?.(row);
          setSubmitting(false);
          setNotice(
            `Class created, but the class teacher could not be assigned: ${assignErr.message} ` +
            'Assign it from the Teachers screen.'
          );
          return;
        }
      }

      onCreated?.(row);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not create the class.');
    } finally {
      setSubmitting(false);
    }
  };

  const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
  const field =
    'w-full px-3 py-2.5 border border-gray-200 rounded-lg text-[12.5px] text-gray-800 ' +
    'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60';
  const iconField = `${field} pl-9`;
  const selectField = `${field} appearance-none pr-8 cursor-pointer`;

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          {/* Blue header */}
          <div className="bg-gradient-to-r from-[#1a5276] to-[#2471a3] px-5 py-4 flex items-start justify-between gap-3 relative overflow-hidden">
            <div className="absolute top-0 right-8 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2" />
            <div className="flex items-center gap-3 min-w-0 relative z-10">
              <div className="size-9 rounded-[10px] bg-white/20 border border-white/20 grid place-items-center shrink-0">
                <Plus className="w-4 h-4 text-white" strokeWidth={3} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-white leading-tight">Add a New Class</h2>
                <p className="text-[10.5px] text-blue-100 truncate">
                  Create a new section for {school?.academic_year || 'this academic year'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="size-7 rounded-lg bg-white/15 hover:bg-white/25 grid place-items-center shrink-0 transition-colors relative z-10"
            >
              <X className="w-3.5 h-3.5 text-white" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-5" noValidate>
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}
            {notice && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-[#8a6116] leading-snug">{notice}</p>
              </div>
            )}

            {/* Grade + Section */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <label htmlFor="cs-grade" className={label}>Grade</label>
                {fixedGrade ? (
                  <input id="cs-grade" value={`Grade ${fixedGrade}`} disabled readOnly
                    className={`${field} text-gray-500 cursor-not-allowed`} />
                ) : (
                  <div className="relative">
                    <select id="cs-grade" value={gradeChoice}
                      onChange={(e) => setGradeChoice(e.target.value)} className={selectField}>
                      <option value="">Select</option>
                      {grades.map((g) => <option key={g} value={g}>Grade {g}</option>)}
                      <option value={NEW_GRADE}>+ New grade…</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  </div>
                )}
                {!fixedGrade && gradeChoice === NEW_GRADE && (
                  <div className="mt-2">
                    <label htmlFor="cs-new-grade" className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider mb-1 block">
                      New grade number
                    </label>
                    <input
                      id="cs-new-grade"
                      // inputMode rather than type="number": class_name is text,
                      // and plenty of schools have LKG / UKG / Nursery. This
                      // gives the numeric keypad without rejecting those.
                      inputMode="numeric"
                      autoFocus
                      value={newGrade}
                      onChange={(e) => setNewGrade(e.target.value)}
                      placeholder="10"
                      className={`${field} border-[#2980b9] bg-white`}
                    />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="cs-section" className={label}>Section</label>
                <input id="cs-section" value={section} onChange={(e) => setSection(e.target.value)}
                  placeholder="C" className={field} />
              </div>
            </div>

            {/* Room + Capacity */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <label htmlFor="cs-room" className={label}>Room</label>
                <div className="relative">
                  <DoorOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input id="cs-room" value={room} onChange={(e) => setRoom(e.target.value)}
                    placeholder="E-105" className={iconField} />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="cs-capacity" className={label}>Capacity</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                  <input id="cs-capacity" type="number" min="1" value={capacity}
                    onChange={(e) => setCapacity(e.target.value)} placeholder="40" className={iconField} />
                </div>
              </div>
            </div>

            {/* Class teacher */}
            <div className="mb-4">
              <label htmlFor="cs-teacher" className={label}>Class Teacher</label>
              <div className="relative">
                <UserCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 z-10" />
                <select id="cs-teacher" value={teacherId}
                  onChange={(e) => setTeacherId(e.target.value)} className={`${selectField} pl-9`}>
                  <option value="">— Leave vacant —</option>
                  {teachers.map((t) => <option key={t.user_id} value={t.user_id}>{t.name}</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              </div>
            </div>

            {/* Programme start — required by the table, and it decides which
                day of content the class is served, so it is never hidden. */}
            <div className="mb-4">
              <label htmlFor="cs-start" className={label}>Programme Start Date</label>
              <div className="relative">
                <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                <input id="cs-start" type="date" value={startDate}
                  onChange={(e) => setStartDate(e.target.value)} className={iconField} />
              </div>
            </div>

            {/* Info */}
            <div className="mb-5 flex items-start gap-2 rounded-lg bg-[#e8f4fc] px-3 py-2.5">
              <Info className="w-3.5 h-3.5 text-[#1a5276] shrink-0 mt-0.5" />
              <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
                New class will be added to{' '}
                <span className="font-bold">{grade ? `Grade ${grade}` : 'the selected grade'}</span>.
                You can assign students &amp; teacher after creation.{' '}
                {dayNumber !== null && (
                  <span className="text-[#1a5276]/80">
                    {dayNumber < 1
                      ? `Content starts in ${1 - dayNumber} day${1 - dayNumber === 1 ? '' : 's'}.`
                      : `Content starts on day ${dayNumber}.`}
                  </span>
                )}
              </p>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                {submitting ? 'Creating…' : 'Create Class'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
