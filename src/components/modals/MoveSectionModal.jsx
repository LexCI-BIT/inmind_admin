import { useEffect, useMemo, useState } from 'react';
import {
  X, Check, ArrowLeftRight, AlertCircle, AlertTriangle, ChevronDown, CalendarClock,
} from 'lucide-react';
import { moveStudentSection, programmeDayFor } from '../../lib/studentAdmin';
import { formatDate } from '../ui';

/**
 * Moves a student to another section.
 *
 * A move is not a field edit: the destination's programme_start_date decides
 * which day of content the student is served from tomorrow, so the day
 * numbers on both sides are shown before saving. A destination with no
 * cohort row BLOCKS the move — without a start date the student's content
 * cannot resolve at all and they would sit on an empty screen indefinitely.
 */
export function MoveSectionModal({
  isOpen, onClose, student, sections, schoolId, academicYear, onMoved,
}) {
  const [target, setTarget] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTarget('');
    setError('');
  }, [isOpen]);

  const current = useMemo(
    () => (sections ?? []).find(
      (s) => String(s.class_name) === String(student?.class_name)
        && String(s.section) === String(student?.section)
    ) ?? null,
    [sections, student]
  );

  const options = useMemo(
    () => (sections ?? []).filter(
      (s) => s.class_name && s.section
        && !(String(s.class_name) === String(student?.class_name)
             && String(s.section) === String(student?.section))
    ),
    [sections, student]
  );

  const destination = useMemo(
    () => options.find((s) => `${s.class_name}|${s.section}` === target) ?? null,
    [options, target]
  );

  if (!isOpen || !student) return null;

  const currentDay = programmeDayFor(current?.cohort);
  const destDay = programmeDayFor(destination?.cohort);
  const destBlocked = !!destination && !destination.cohort?.programme_start_date;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!destination) { setError('Choose a section to move to.'); return; }
    if (destBlocked) {
      setError(
        `Grade ${destination.class_name}-${destination.section} has no programme start date. ` +
        'Set one before moving students into it.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await moveStudentSection({
        userId: student.user_id,
        schoolId,
        className: destination.class_name,
        section: destination.section,
        academicYear: destination.cohort?.academic_year || academicYear,
        rollNumber: student.roll_number,
      });
      onMoved?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not move this student.');
    } finally {
      setSubmitting(false);
    }
  };

  const dayLabel = (day) => {
    if (day === null) return 'no start date';
    if (day < 1) return `starts in ${1 - day} day${1 - day === 1 ? '' : 's'}`;
    return `day ${day}`;
  };

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <ArrowLeftRight className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Move Section</h2>
                <p className="text-[10.5px] text-gray-500 truncate">
                  {student.full_name || 'This student'} · currently {student.class_name}-{student.section}
                </p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-4" noValidate>
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}

            <label htmlFor="ms-target" className="text-[9px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">
              Move to
            </label>
            <div className="relative mb-4">
              <select
                id="ms-target"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-[12.5px] text-gray-800 appearance-none pr-8 cursor-pointer focus:outline-none focus:border-[#2980b9] transition-colors bg-gray-50/60"
              >
                <option value="">Select a section</option>
                {options.map((s) => (
                  <option key={s.key ?? `${s.class_name}|${s.section}`} value={`${s.class_name}|${s.section}`}>
                    Grade {s.class_name} — {s.section}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            </div>

            {options.length === 0 && (
              <p className="text-[11px] text-gray-500 mb-4 leading-relaxed">
                There is no other section in this school to move to.
              </p>
            )}

            {/* The consequence, stated in days rather than dates. */}
            {destination && !destBlocked && (
              <div className="mb-4 rounded-lg border border-[#aed6f1] bg-[#e8f4fc] px-3.5 py-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <CalendarClock className="w-3.5 h-3.5 text-[#1a5276]" />
                  <p className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider">
                    Content changes
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] text-[#1a5276]/80">
                    {student.class_name}-{student.section}
                  </span>
                  <span className="text-[11.5px] font-bold text-[#1a5276]">{dayLabel(currentDay)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-[11px] text-[#1a5276]/80">
                    {destination.class_name}-{destination.section}
                  </span>
                  <span className="text-[11.5px] font-bold text-[#1a5276]">{dayLabel(destDay)}</span>
                </div>
                <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
                  {currentDay !== null && destDay !== null && currentDay !== destDay
                    ? `Moving ${student.full_name || 'this student'} will change what they see tomorrow — ` +
                      `from day ${currentDay} to day ${destDay} of the programme.`
                    : 'Both sections are on the same day of the programme, so the content will not jump.'}
                </p>
                <p className="text-[10px] text-[#1a5276]/70 leading-relaxed mt-1.5">
                  Starts {formatDate(current?.cohort?.programme_start_date)} →{' '}
                  {formatDate(destination.cohort?.programme_start_date)}
                </p>
              </div>
            )}

            {destBlocked && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#f5b7b1] bg-[#fdedec] px-3.5 py-3">
                <AlertTriangle className="w-4 h-4 text-[#b03a2e] shrink-0 mt-px" />
                <div>
                  <p className="text-[11.5px] font-bold text-[#922b21] leading-tight mb-0.5">
                    Grade {destination.class_name}-{destination.section} has no programme start date
                  </p>
                  <p className="text-[10.5px] text-[#922b21]/85 leading-snug">
                    Set one before moving students into it — without it their daily
                    content cannot be resolved at all.
                  </p>
                </div>
              </div>
            )}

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
                disabled={submitting || !destination || destBlocked}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-[#1a5276] hover:bg-[#154360] py-2.5 text-[12.5px] font-bold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                {submitting ? 'Moving…' : 'Move student'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
