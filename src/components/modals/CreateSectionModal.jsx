import { useEffect, useState } from 'react';
import { X, PlusCircle, CalendarClock, AlertCircle } from 'lucide-react';
import { createSection, fetchExistingSections } from '../../lib/dashboard';

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Creates a section by inserting its cohort row.
 *
 * programme_start_date is a first-class field here, not a hidden default: it
 * decides which day of the programme the class is served, so an admin picking
 * the wrong date silently puts a whole class on the wrong content.
 */
export function CreateSectionModal({ isOpen, onClose, schoolId, school, onCreated }) {
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [startDate, setStartDate] = useState(todayIso());
  const [academicYear, setAcademicYear] = useState('');
  const [existing, setExisting] = useState(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setClassName('');
    setSection('');
    setStartDate(todayIso());
    setAcademicYear(school?.academic_year ?? '');
    setError('');
    fetchExistingSections(schoolId).then(setExisting).catch(() => setExisting(new Set()));
  }, [isOpen, schoolId, school?.academic_year]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!className.trim() || !section.trim()) {
      setError('Enter both a class and a section.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setError('Choose a programme start date.');
      return;
    }
    if (existing.has(`${className.trim()}|${section.trim()}`.toLowerCase())) {
      setError(`Grade ${className.trim()} section ${section.trim()} already exists.`);
      return;
    }

    setSubmitting(true);
    try {
      const row = await createSection({
        schoolId,
        className,
        section,
        programmeStartDate: startDate,
        academicYear,
      });
      onCreated?.(row);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not create the section.');
    } finally {
      setSubmitting(false);
    }
  };

  const daysFromToday = Math.round(
    (new Date(`${startDate}T00:00:00`) - new Date(new Date().toDateString())) / 86400000
  );

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose} />
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[440px] rounded-t-[20px] bg-white shadow-2xl max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sticky top-0 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="size-9 rounded-full bg-[#1a5276] grid place-items-center shrink-0">
              <PlusCircle className="w-[18px] h-[18px] text-white" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Add Class</h2>
              <p className="text-[10.5px] text-gray-500">Create a new section</p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="size-8 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-5" noValidate>
          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
              <p className="text-[12px] font-medium text-red-700 leading-snug">{error}</p>
            </div>
          )}

          <div className="flex gap-3 mb-5">
            <div className="flex-1">
              <label htmlFor="cs-class" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                Grade / Class
              </label>
              <input
                id="cs-class"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="9"
                className="w-full px-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="cs-section" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
                Section
              </label>
              <input
                id="cs-section"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="A"
                className="w-full px-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
              />
            </div>
          </div>

          <label htmlFor="cs-start" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
            Programme start date
          </label>
          <div className="relative mb-2">
            <CalendarClock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              id="cs-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-800 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50"
            />
          </div>
          <div className="rounded-xl border border-[#aed6f1] bg-[#e8f4fc] px-3.5 py-2.5 mb-5">
            <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
              This decides which day of the programme the class sees. A class starting
              today begins on day 1;{' '}
              {daysFromToday === 0
                ? 'this date is today.'
                : daysFromToday < 0
                  ? `this date is ${Math.abs(daysFromToday)} day${Math.abs(daysFromToday) === 1 ? '' : 's'} in the past, so the class starts on day ${1 - daysFromToday}.`
                  : `this date is ${daysFromToday} day${daysFromToday === 1 ? '' : 's'} away, so the class has not started yet.`}
            </p>
          </div>

          <label htmlFor="cs-year" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
            Academic year
          </label>
          <input
            id="cs-year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="2026-27"
            className="w-full px-3 py-3 border border-gray-200 rounded-xl text-[13px] text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/50 mb-6"
          />

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 py-3 text-[12.5px] font-bold text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] py-3 text-[12.5px] font-bold text-white transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? 'Creating…' : 'Create section'}
            </button>
          </div>
          <p className="text-[10px] text-gray-400 text-center mt-3 leading-relaxed">
            This creates the section only. Students are added through the bulk importer.
          </p>
        </form>
      </div>
    </>
  );
}
