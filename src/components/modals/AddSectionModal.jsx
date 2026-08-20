import { useEffect, useState } from 'react';
import { X, Plus, Check, Tag, CalendarClock, UserCircle2, ChevronDown, AlertCircle, DoorOpen, Users } from 'lucide-react';
import {
  createSection, fetchExistingSections, assignClassTeacher, fetchAssignableTeachers,
} from '../../lib/sections';

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Add New Section.
 *
 * Programme start date leads the optional fields on purpose: it is required by
 * the table, and it is the field that decides what the class is served.
 */
export function AddSectionModal({ isOpen, onClose, schoolId, gradeNum, academicYear, onCreated }) {
  const [section, setSection] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [room, setRoom] = useState('');
  const [capacity, setCapacity] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [existing, setExisting] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSection('');
    setStartDate(todayIso());
    setRoom('');
    setCapacity('');
    setTeacherId('');
    setError('');
    setNotice('');
    fetchExistingSections(schoolId).then(setExisting).catch(() => setExisting(new Set()));
    fetchAssignableTeachers(schoolId).then(setTeachers).catch(() => setTeachers([]));
  }, [isOpen, schoolId]);

  if (!isOpen) return null;

  const dayNumber = (() => {
    const start = new Date(`${startDate}T00:00:00`);
    if (Number.isNaN(start.getTime())) return null;
    const today = new Date(new Date().toDateString());
    return Math.floor((today - start) / 86400000) + 1;
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');

    const name = section.trim();
    if (!name) { setError('Enter a section name.'); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) { setError('Choose a programme start date.'); return; }
    if (existing.has(`${gradeNum}|${name}`.toLowerCase())) {
      setError(`Grade ${gradeNum} section ${name} already exists.`);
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
        schoolId, className: gradeNum, section: name,
        programmeStartDate: startDate, academicYear,
        room, capacity: seats ?? undefined,
      });

      // The section exists from here on. A failed teacher assignment is
      // reported, not rolled back — losing the section would be worse.
      if (teacherId) {
        try {
          await assignClassTeacher({
            schoolId, teacherId, className: gradeNum, section: name, academicYear,
          });
        } catch (assignErr) {
          onCreated?.(row);
          setSubmitting(false);
          setNotice(
            `Section created, but the class teacher could not be assigned: ${assignErr.message}. ` +
            'Assign it from the Teachers screen.'
          );
          return;
        }
      }

      onCreated?.(row);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not create the section.');
    } finally {
      setSubmitting(false);
    }
  };

  const label = 'text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block';
  const field =
    'w-full pl-9 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-800 ' +
    'placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60';

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-5 pointer-events-none">
        <div className="w-full max-w-[340px] rounded-[16px] bg-white shadow-2xl pointer-events-auto max-h-[92dvh] overflow-y-auto">

          {/* Header */}
          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <Plus className="w-4 h-4 text-white" strokeWidth={3} />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Add New Section</h2>
                <p className="text-[10.5px] text-gray-500 truncate">
                  Grade {gradeNum}{academicYear ? ` · ${academicYear}` : ''}
                </p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-5 pb-5" noValidate>
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}
            {notice && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#f8c471] bg-[#fef5e7] px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-[#8a6116] leading-snug">{notice}</p>
              </div>
            )}

            {/* Section name */}
            <label htmlFor="as-name" className={label}>Section Name</label>
            <div className="relative mb-4">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="as-name"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="C"
                className={field}
              />
            </div>

            {/* Programme start */}
            <label htmlFor="as-start" className={label}>Programme Start Date</label>
            <div className="relative mb-1.5">
              <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="as-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={field}
              />
            </div>
            <p className="text-[10px] text-gray-500 leading-snug mb-4">
              Decides which day of content this section sees.{' '}
              {dayNumber === null
                ? ''
                : dayNumber < 1
                  ? `Starts in ${1 - dayNumber} day${1 - dayNumber === 1 ? '' : 's'}.`
                  : `Starting today would put it on day ${dayNumber}.`}
            </p>

            {/* Room + capacity */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 min-w-0">
                <label htmlFor="as-room" className={label}>Room</label>
                <div className="relative">
                  <DoorOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    id="as-room"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="B-203"
                    className={field}
                  />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="as-capacity" className={label}>Capacity</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    id="as-capacity"
                    type="number"
                    min="1"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    placeholder="40"
                    className={`${field} pr-12`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">seats</span>
                </div>
              </div>
            </div>

            {/* Class teacher */}
            <label htmlFor="as-teacher" className={label}>
              Class Teacher <span className="text-gray-400 normal-case font-medium">(optional)</span>
            </label>
            <div className="relative mb-5">
              <UserCircle2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 z-10" />
              <select
                id="as-teacher"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className={`${field} appearance-none pr-9 cursor-pointer`}
              >
                <option value="">Select a teacher</option>
                {teachers.map((t) => (
                  <option key={t.user_id} value={t.user_id}>{t.name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2.5 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                {submitting ? 'Adding…' : 'Add Section'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
