import { useEffect, useState } from 'react';
import {
  X, Check, UserCircle2, UserPlus, Pencil, Trash2, AlertCircle, Info, Users,
} from 'lucide-react';
import {
  fetchClassTeacherCandidates, setSectionClassTeacher, removeSectionClassTeacher,
} from '../lib/sections';

/**
 * Assigns the CLASS teacher for a section — the single pastoral role, not a
 * timetable entry. Subject assignments (is_primary = false, many sections)
 * are edited on the teacher form and are deliberately not duplicated here,
 * which is why every label says "class teacher" rather than "teacher".
 *
 * Rendered in two places from one component: the section card in a grade
 * list (`variant="card"`) and the section detail hero (`variant="hero"`).
 */
function Picker({ isOpen, onClose, schoolId, className, section, current, academicYear, onDone }) {
  const [candidates, setCandidates] = useState([]);
  const [totalActive, setTotalActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmRemove(false);
    setLoading(true);
    fetchClassTeacherCandidates(schoolId, academicYear)
      .then(({ candidates: c, totalActive: n }) => { setCandidates(c); setTotalActive(n); })
      .catch((e) => setError(e?.message || 'Could not load teachers.'))
      .finally(() => setLoading(false));
  }, [isOpen, schoolId, academicYear]);

  if (!isOpen) return null;

  const here = `${className}-${section}`;
  // Eligible: holds no class, or already holds THIS one (the incumbent).
  const eligible = candidates.filter((c) => !c.holds || c.holds === here);
  const blocked = candidates.filter((c) => c.holds && c.holds !== here);

  const assign = async (teacherId) => {
    setBusy(true);
    setError('');
    try {
      await setSectionClassTeacher({ schoolId, className, section, teacherId, academicYear });
      onDone?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not assign this teacher.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await removeSectionClassTeacher({ schoolId, className, section, academicYear });
      onDone?.();
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not remove the class teacher.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-[#0e3a56]/70 z-40" onClick={onClose} />
      <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6 pointer-events-none">
        <div className="w-full max-w-[360px] max-h-full overflow-y-auto rounded-[14px] bg-white shadow-2xl pointer-events-auto">

          <div className="sticky top-0 bg-white flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-gray-100 z-10">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-9 rounded-[10px] bg-[#1a5276] grid place-items-center shrink-0">
                <UserCircle2 className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold text-gray-900 leading-tight">Class teacher</h2>
                <p className="text-[10.5px] text-gray-500">Grade {className} — Section {section}</p>
              </div>
            </div>
            <button onClick={onClose} aria-label="Close" className="size-7 rounded-lg bg-gray-50 hover:bg-gray-100 grid place-items-center shrink-0 transition-colors">
              <X className="w-3.5 h-3.5 text-gray-500" />
            </button>
          </div>

          <div className="px-5 py-4">
            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
                <p className="text-[11.5px] font-medium text-red-700 leading-snug">{error}</p>
              </div>
            )}

            {loading && <p className="text-[11.5px] text-gray-400 py-4 text-center">Loading teachers…</p>}

            {!loading && (
              <>
                {current && (
                  <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-3">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Currently</p>
                    <p className="text-[12.5px] font-bold text-gray-900 mb-2.5">
                      {current.full_name || 'Unnamed teacher'}
                    </p>
                    {confirmRemove ? (
                      <div className="rounded-lg border border-[#f5b7b1] bg-[#fdedec] px-3 py-2.5">
                        <p className="text-[11px] font-bold text-[#922b21] leading-snug mb-2">
                          {here} will have no class teacher.
                        </p>
                        <p className="text-[10px] text-[#922b21]/85 leading-snug mb-2.5">
                          Their subject assignments are not affected.
                        </p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirmRemove(false)}
                            className="flex-1 rounded-lg border border-gray-200 bg-white py-2 text-[11.5px] font-bold text-gray-600"
                          >
                            Keep
                          </button>
                          <button
                            onClick={remove}
                            disabled={busy}
                            className="flex-1 rounded-lg bg-[#b03a2e] hover:bg-[#922b21] py-2 text-[11.5px] font-bold text-white disabled:opacity-60"
                          >
                            {busy ? 'Removing…' : 'Remove'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmRemove(true)}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#b03a2e] hover:bg-[#fdedec] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    )}
                  </div>
                )}

                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                  {current ? 'Replace with' : 'Assign'}
                </p>

                {eligible.length === 0 ? (
                  <div className="rounded-lg border border-gray-200 bg-gray-50/60 px-3 py-4 text-center">
                    <Users className="w-5 h-5 text-gray-300 mx-auto mb-1.5" />
                    <p className="text-[11.5px] font-bold text-gray-700 mb-1">No teacher available</p>
                    <p className="text-[10.5px] text-gray-500 leading-relaxed">
                      {totalActive === 0
                        ? 'This school has no active teachers yet.'
                        : `All ${totalActive} active teacher${totalActive === 1 ? '' : 's'} already hold a class.`}
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-gray-200 overflow-hidden">
                    {eligible.map((c, i) => {
                      const isCurrent = current?.user_id === c.user_id;
                      return (
                        <button
                          key={c.user_id}
                          onClick={() => !isCurrent && assign(c.user_id)}
                          disabled={busy || isCurrent}
                          className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition ${
                            i > 0 ? 'border-t border-gray-100' : ''
                          } ${isCurrent ? 'bg-[#eafaf1] cursor-default' : 'bg-white hover:bg-[#e8f4fc]'}`}
                        >
                          <div className="size-8 rounded-full bg-[#e8f4fc] grid place-items-center shrink-0 text-[11px] font-bold text-[#1a5276]">
                            {c.name.trim().charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[12.5px] font-bold text-gray-900 truncate">{c.name}</p>
                            {c.email && <p className="text-[10px] text-gray-400 truncate">{c.email}</p>}
                          </div>
                          {isCurrent
                            ? <Check className="w-4 h-4 text-[#1e8449] shrink-0" strokeWidth={3} />
                            : <UserPlus className="w-4 h-4 text-gray-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Say why the list is short, rather than leaving a gap. */}
                {blocked.length > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#e8f4fc] px-3 py-2.5">
                    <Info className="w-3.5 h-3.5 text-[#1a5276] shrink-0 mt-0.5" />
                    <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
                      {blocked.length} of {totalActive} teacher{totalActive === 1 ? '' : 's'} already
                      hold a class ({blocked.map((b) => `${b.name.split(' ')[0]} · ${b.holds}`).join(', ')}).
                      A teacher can be class teacher of one section only.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function ClassTeacherControl({
  variant = 'card', schoolId, className, section, teacher, academicYear, onChanged,
}) {
  const [open, setOpen] = useState(false);
  const name = teacher?.full_name || (teacher ? 'Unnamed teacher' : null);

  const picker = (
    <Picker
      isOpen={open}
      onClose={() => setOpen(false)}
      schoolId={schoolId}
      className={className}
      section={section}
      current={teacher}
      academicYear={academicYear}
      onDone={onChanged}
    />
  );

  if (variant === 'hero') {
    return (
      <>
        <button
          onClick={() => setOpen(true)}
          className="bg-white/10 hover:bg-white/20 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center gap-2 text-left transition-colors w-full"
        >
          <div className="min-w-0">
            <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Class Teacher</p>
            <p className="text-[12px] font-bold text-white truncate">
              {name ?? 'Assign teacher'}
            </p>
          </div>
          {name
            ? <Pencil className="w-3.5 h-3.5 text-blue-200 shrink-0" />
            : <UserPlus className="w-4 h-4 text-blue-200 shrink-0" />}
        </button>
        {picker}
      </>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-3 mb-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-[36px] rounded-full bg-gray-100 grid place-items-center overflow-hidden border border-gray-200 shrink-0">
            <UserCircle2 className="w-5 h-5 text-gray-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[8px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Class Teacher</p>
            <p className={`text-[12px] font-bold leading-none mt-1 truncate ${name ? 'text-gray-900' : 'text-[#b9770e]'}`}>
              {name ?? 'Not assigned'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="shrink-0 flex items-center gap-1.5 text-[10px] font-bold text-[#1a5276] bg-[#f0f4f8] hover:bg-[#e8f4fc] px-3 py-1.5 rounded-lg transition-colors border border-gray-200/50"
        >
          {name ? <><Pencil className="w-3 h-3" /> Change</> : <><UserPlus className="w-3 h-3" /> Assign</>}
        </button>
      </div>
      {picker}
    </>
  );
}
