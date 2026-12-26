import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { FilterStudentsModal } from '../components/modals/FilterStudentsModal';
import { AddStudentsModal } from '../components/modals/AddStudentsModal';
import { AddStudentModal } from '../components/modals/AddStudentModal';
import { ClassTeacherControl } from '../components/ClassTeacherControl';
import {
  LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate,
  StatusPill, CredentialPill, LoginId,
} from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { useAuth } from '../lib/AuthContext';
import { credentialState, byText, sectionKey } from '../lib/queries';
import { ReissuePanel } from '../components/ReissuePanel';
import {
  Users, CalendarClock, Filter, Search, AlertTriangle,
  KeyRound, DoorOpen, Armchair, Activity, Zap, TrendingDown, Plus,
} from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const DEFAULT_FILTERS = { status: 'All', credential: 'All', sortBy: 'name' };

function programmeDay(startDate) {
  if (!startDate) return null;
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  const today = new Date(new Date().toDateString());
  return Math.floor((today - start) / 86400000) + 1;
}

function HeroTile({ label, value, Icon }) {
  return (
    <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center gap-2">
      <div className="min-w-0">
        <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-[12px] font-bold text-white truncate">{value}</p>
      </div>
      <Icon className="w-4 h-4 text-blue-200 shrink-0" />
    </div>
  );
}

function StatCard({ label, value, unit, caption, tone, Icon, pct }) {
  const tones = {
    blue: { text: 'text-[#1a5276]', chip: 'bg-[#1a5276]', bar: 'bg-[#1a5276]' },
    green: { text: 'text-[#1e8449]', chip: 'bg-[#27ae60]', bar: 'bg-[#27ae60]' },
    amber: { text: 'text-[#b9770e]', chip: 'bg-[#f39c12]', bar: 'bg-[#f39c12]' },
    red: { text: 'text-[#b03a2e]', chip: 'bg-[#e74c3c]', bar: 'bg-[#e74c3c]' },
  }[tone] ?? { text: 'text-[#1a5276]', chip: 'bg-[#1a5276]', bar: 'bg-[#1a5276]' };

  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
      <div className="flex items-start justify-between mb-2">
        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
        <div className={`size-7 rounded-lg grid place-items-center shrink-0 ${tones.chip}`}>
          <Icon className="w-3.5 h-3.5 text-white" />
        </div>
      </div>
      <div className="flex items-baseline gap-0.5">
        <h3 className={`text-[28px] font-bold leading-none ${tones.text}`}>{value}</h3>
        {unit && <span className={`text-[14px] font-bold ${tones.text}`}>{unit}</span>}
      </div>
      <p className="text-[9px] text-gray-400 mt-1.5">{caption}</p>
      {pct !== undefined && pct !== null && (
        <div className="h-[3px] bg-gray-100 rounded-full mt-2 overflow-hidden">
          <div className={`h-full rounded-full ${tones.bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
      )}
    </div>
  );
}

/** Participation colour: how often the student opened the app, nothing more. */
function attendanceTone(pct) {
  if (pct === null || pct === undefined) return 'text-gray-400';
  if (pct >= 80) return 'text-[#1e8449]';
  if (pct >= 40) return 'text-[#b9770e]';
  return 'text-[#b03a2e]';
}

export function SectionDetail() {
  const { gradeId, sectionId } = useParams();
  const navigate = useNavigate();
  const { loading, error, data, reload } = useRoster();
  const { activeSchoolId, activeSchool, profile } = useAuth();

  const [filterOpen, setFilterOpen] = useState(false);
  const [addChooserOpen, setAddChooserOpen] = useState(false);
  // Selection mode rather than checkboxes inside the row: each row is a
  // <button> that navigates, and nesting a checkbox inside one is invalid and
  // unclickable. Toggling the mode changes what a row tap means instead.
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [reissueOpen, setReissueOpen] = useState(false);

  const toggleOne = (id) => setSelected((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');

  const section = (data?.sections ?? []).find(
    (s) => String(s.class_name ?? '') === String(gradeId) && String(s.section ?? '') === String(sectionId)
  );
  const credentials = data?.credentials;
  const attendance = data?.attendance;

  const rows = useMemo(() => {
    if (!section) return [];
    return section.students.map((s) => ({
      ...s,
      credential: credentialState(credentials?.get(s.user_id)),
      attendance: attendance?.byStudent.get(s.user_id) ?? null,
    }));
  }, [section, credentials, attendance]);

  const sectionAttendance = attendance?.bySection.get(sectionKey(gradeId, sectionId)) ?? null;

  const statuses = useMemo(() => [...new Set(rows.map((r) => r.status).filter(Boolean))], [rows]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (filters.status !== 'All' && r.status !== filters.status) return false;
      if (filters.credential !== 'All' && r.credential.key !== filters.credential) return false;
      if (!term) return true;
      return [r.full_name, r.login_id, r.roll_number, r.admission_number, r.email]
        .filter(Boolean).some((v) => String(v).toLowerCase().includes(term));
    });
    const cmp = {
      name: byText((r) => r.full_name),
      roll: byText((r) => r.roll_number),
      login: byText((r) => r.login_id),
    }[filters.sortBy];
    return [...filtered].sort(cmp);
  }, [rows, filters, search]);

  const filtersActive =
    filters.status !== 'All' || filters.credential !== 'All' || filters.sortBy !== 'name';

  const primaryTeacher = section?.teachers.find((t) => t.is_primary) ?? section?.teachers[0] ?? null;
  const day = programmeDay(section?.cohort?.programme_start_date);
  const capacity = section?.cohort?.capacity ?? null;
  const emptySeats = capacity === null ? null : Math.max(0, capacity - rows.length);

  const redeemed = rows.filter((r) => r.credential.key === 'redeemed').length;
  const pending = rows.length - redeemed;

  const avgAttendance = sectionAttendance?.avg_attendance_pct ?? null;

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Class Dashboard" subtitle={dateStr} />

      <div className="px-4 pt-4">
        <Breadcrumb
          items={[
            { label: 'Class Dashboard', onClick: () => navigate('/classes') },
            { label: `Grade ${gradeId}`, onClick: () => navigate(`/classes/${encodeURIComponent(gradeId)}`) },
            { label: `Section ${sectionId}` },
          ]}
        />

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && !section && (
          <EmptyCard title="Section not found" body={`No section ${sectionId} exists in Grade ${gradeId}.`} />
        )}

        {!loading && !error && section && (
          <>
            {/* Hero */}
            <div className="bg-gradient-to-br from-[#1a5276] via-[#2980b9] to-[#1a5276] rounded-[16px] p-5 shadow-lg mb-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />

              <div className="flex justify-between items-start mb-5 relative z-10">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-[42px] rounded-xl bg-white/20 grid place-items-center text-white text-[18px] font-bold shadow-sm shrink-0">
                    {gradeId}{sectionId}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-bold text-white leading-tight">
                      Grade {gradeId} — Section {sectionId}
                    </h2>
                    <p className="text-[10px] text-blue-100 mt-0.5">
                      {section.cohort?.academic_year ? `AY ${section.cohort.academic_year}` : 'Academic year not set'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5 relative z-10">
                <ClassTeacherControl
                  variant="hero"
                  schoolId={activeSchoolId}
                  className={section.class_name}
                  section={section.section}
                  teacher={primaryTeacher}
                  academicYear={section.cohort?.academic_year || activeSchool?.academic_year}
                  onChanged={reload}
                />
                <HeroTile label="Room" value={section.cohort?.room || 'Not set'} Icon={DoorOpen} />
                <HeroTile label="Students" value={rows.length} Icon={Users} />
                <HeroTile
                  label="Empty Seats"
                  value={emptySeats === null ? 'No capacity set' : emptySeats}
                  Icon={Armchair}
                />
              </div>

              {/* Overall attendance = share of school days the class opened the
                  app, averaged. Participation only — never what anyone said. */}
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[9px] font-medium text-blue-100 flex items-center gap-1.5">
                    <Activity className="w-3 h-3" /> Overall attendance
                    <span className="text-blue-200/70">· last 30 days</span>
                  </p>
                  <p className="text-[12px] font-bold text-white">
                    {avgAttendance === null ? '—' : `${avgAttendance}%`}
                  </p>
                </div>
                <div className="h-[4px] bg-black/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all"
                    style={{ width: `${avgAttendance ?? 0}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Programme start */}
            {section.cohort ? (
              <div className="rounded-[16px] border border-[#aed6f1] bg-[#e8f4fc] p-4 mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <CalendarClock className="w-4 h-4 text-[#1a5276]" />
                    <p className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider">Programme start</p>
                  </div>
                  <p className="text-[16px] font-bold text-[#1a5276] leading-none">
                    {formatDate(section.cohort.programme_start_date)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[9px] font-bold text-[#1a5276]/70 uppercase tracking-wider mb-0.5">Now on</p>
                  <p className="text-[16px] font-bold text-[#1a5276] leading-none">
                    {day === null ? '—' : day < 1 ? `In ${1 - day}d` : `Day ${day}`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[16px] border border-[#f8c471] bg-[#fef5e7] p-4 mb-4 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#b9770e] shrink-0 mt-px" />
                <div>
                  <p className="text-[12px] font-bold text-[#8a6116] leading-tight mb-0.5">No programme start date</p>
                  <p className="text-[10.5px] text-[#8a6116]/80 leading-snug">
                    This section has no cohort row, so daily content cannot be resolved for it.
                  </p>
                </div>
              </div>
            )}

            {/* Participation grid — all four from v_section_attendance */}
            {sectionAttendance ? (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <StatCard
                  label="Attendance" value={avgAttendance ?? '—'} unit={avgAttendance === null ? '' : '%'}
                  caption="Class average, 30 days" tone="blue" Icon={Activity} pct={avgAttendance}
                />
                <StatCard
                  label="Active today" value={sectionAttendance.active_today}
                  caption={`of ${sectionAttendance.students} students`} tone="green" Icon={Zap}
                  pct={sectionAttendance.students ? (sectionAttendance.active_today / sectionAttendance.students) * 100 : 0}
                />
                <StatCard
                  label="Regular" value={sectionAttendance.regular}
                  caption="80% or more of days" tone="green" Icon={Users}
                  pct={sectionAttendance.students ? (sectionAttendance.regular / sectionAttendance.students) * 100 : 0}
                />
                <StatCard
                  label="Rarely active" value={sectionAttendance.rarely_active}
                  caption="Under 40% of days" tone="red" Icon={TrendingDown}
                  pct={sectionAttendance.students ? (sectionAttendance.rarely_active / sectionAttendance.students) * 100 : 0}
                />
              </div>
            ) : (
              <div className="rounded-[16px] border border-gray-200 bg-white p-4 mb-4 text-center">
                <p className="text-[11.5px] text-gray-500">
                  No participation data for this section yet.
                </p>
              </div>
            )}

            {/* Credential progress */}
            {rows.length > 0 && (
              <div className="rounded-[16px] border border-gray-200 bg-white p-4 mb-4 flex items-center gap-3">
                <div className="size-9 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                  <KeyRound className="w-4 h-4 text-[#1a5276]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-gray-900 leading-tight">
                    {pending === 0
                      ? 'All students have redeemed their code'
                      : `${pending} of ${rows.length} yet to sign in`}
                  </p>
                  <p className="text-[10.5px] text-gray-500 leading-snug mt-0.5">
                    {redeemed} redeemed · codes are stored hashed
                  </p>
                </div>
              </div>
            )}

            {/* Search + filter */}
            <div className="flex gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, roll or login ID"
                  aria-label="Search students"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-700 placeholder:text-gray-400 focus:outline-none focus:border-[#2980b9] transition-colors"
                />
              </div>
              <button
                onClick={() => setFilterOpen(true)}
                className={`shrink-0 flex items-center gap-1.5 rounded-xl border px-3.5 text-[12px] font-bold transition-colors ${
                  filtersActive
                    ? 'bg-[#1a5276] text-white border-[#1a5276]'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-[#2980b9]/40'
                }`}
              >
                <Filter className="w-3.5 h-3.5" /> Filter
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="min-w-0">
                <h3 className="text-[14px] font-bold text-gray-900 leading-tight">Student List</h3>
                <p className="text-[10px] text-gray-500 font-medium mt-0.5">
                  {rows.length} student{rows.length === 1 ? '' : 's'} enrolled in this section
                  {visible.length !== rows.length ? ` · showing ${visible.length}` : ''}
                </p>
              </div>
              <button
                onClick={() => setAddChooserOpen(true)}
                aria-label="Add students"
                title="Add students"
                className="shrink-0 size-9 rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] grid place-items-center text-white transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" strokeWidth={3} />
              </button>
            </div>

            {/* Bulk reissue. A teacher hands out thirty slips and five go
                missing, so the selection produces ONE printable sheet rather
                than making the admin repeat a per-row action thirty times. */}
            {rows.length > 0 && (
              <div className="mb-3 flex items-center gap-2 flex-wrap">
                {!selectMode ? (
                  <button
                    onClick={() => { setSelectMode(true); setSelected(new Set()); }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-[12px] font-bold text-gray-700 hover:bg-gray-50"
                  >
                    <KeyRound className="w-3.5 h-3.5" /> Reissue login codes
                  </button>
                ) : (
                  <>
                    <span className="text-[12px] font-bold text-gray-700">
                      {selected.size} selected
                    </span>
                    <button
                      onClick={() => setSelected(new Set(visible.map((v) => v.user_id)))}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-[12px] font-bold text-gray-700 hover:bg-gray-50"
                    >
                      Select all {visible.length}
                    </button>
                    <button
                      onClick={() => setReissueOpen(true)}
                      disabled={selected.size === 0}
                      className="rounded-xl bg-[#0e3a56] hover:bg-[#1a5276] px-3 py-2 text-[12px] font-bold text-white disabled:opacity-40"
                    >
                      Reissue {selected.size || ''}
                    </button>
                    <button
                      onClick={() => { setSelectMode(false); setSelected(new Set()); }}
                      className="rounded-xl px-3 py-2 text-[12px] font-bold text-gray-500 hover:text-gray-800"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            )}

            {rows.length === 0 ? (
              <div className="rounded-[16px] border border-dashed border-gray-300 bg-white px-4 py-8 text-center">
                <Users className="w-6 h-6 text-gray-300 mx-auto mb-2" />
                <p className="text-[13px] font-bold text-gray-800 mb-1">No students yet</p>
                <p className="text-[11.5px] text-gray-500 leading-relaxed max-w-[280px] mx-auto mb-4">
                  Add them from a spreadsheet or one at a time — either way they land
                  straight into {gradeId}-{sectionId}.
                </p>
                <button
                  onClick={() => setAddChooserOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a5276] hover:bg-[#154360] px-4 py-2.5 text-[12.5px] font-bold text-white transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={3} /> Add students
                </button>
              </div>
            ) : visible.length === 0 ? (
              <EmptyCard title="No students match" body="Try clearing the search box or resetting the filters." />
            ) : (
              <div className="rounded-[16px] overflow-hidden border border-gray-200">
                {visible.map((s, i) => {
                  const pct = s.attendance?.attendance_pct ?? null;
                  return (
                    <button
                      key={s.id}
                      onClick={() =>
                        selectMode
                          ? toggleOne(s.user_id)
                          : navigate(`/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}/student/${s.id}`)
                      }
                      aria-pressed={selectMode ? selected.has(s.user_id) : undefined}
                      className={`w-full text-left px-4 py-3 flex items-center gap-3 active:bg-gray-100 transition ${
                        selectMode && selected.has(s.user_id)
                          ? 'bg-[#eaf2f8]'
                          : i % 2 === 0 ? 'bg-white' : 'bg-[#f7f8fa]'
                      }`}
                    >
                      {selectMode && (
                        <span className={`shrink-0 size-[18px] rounded-[5px] border-2 grid place-items-center ${
                          selected.has(s.user_id)
                            ? 'bg-[#1a5276] border-[#1a5276]'
                            : 'border-gray-300 bg-white'
                        }`}>
                          {selected.has(s.user_id) && (
                            <svg viewBox="0 0 24 24" className="w-3 h-3 text-white" fill="none"
                                 stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          )}
                        </span>
                      )}
                      <div className="size-9 rounded-full bg-[#e8f4fc] grid place-items-center shrink-0 text-[12px] font-bold text-[#1a5276]">
                        {(s.full_name || s.login_id || '?').trim().charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-gray-900 leading-tight truncate">
                          {s.full_name || <span className="text-gray-400 italic font-medium">Name not set</span>}
                        </p>
                        <div className="mt-0.5"><LoginId value={s.login_id} /></div>
                        <p className="text-[10px] text-gray-400 mt-0.5">
                          Roll {s.roll_number || '—'}
                          {s.attendance?.last_seen ? ` · last seen ${formatDate(s.attendance.last_seen)}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="text-right">
                          <p className="text-[8px] font-bold text-gray-400 uppercase tracking-wider">Attendance</p>
                          <p className={`text-[13px] font-bold leading-none ${attendanceTone(pct)}`}>
                            {pct === null ? '—' : `${pct}%`}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <StatusPill status={s.status} small />
                          <CredentialPill state={s.credential} small />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <FilterStudentsModal
        isOpen={filterOpen}
        onClose={() => setFilterOpen(false)}
        onApply={setFilters}
        config={filters}
        statuses={statuses}
      />

      <AddStudentsModal
        isOpen={addChooserOpen}
        onClose={() => setAddChooserOpen(false)}
        schoolCode={activeSchool?.code}
        grade={gradeId}
        section={sectionId}
        uploadTo={`/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}/import`}
        onAddManually={() => setAddStudentOpen(true)}
      />

      {reissueOpen && (
        <ReissuePanel
          people={rows
            .filter((r) => selected.has(r.user_id))
            .map((r) => ({
              user_id: r.user_id,
              name: r.full_name || r.login_id,
              login_id: r.login_id,
              role: 'student',
              group: `Grade ${gradeId} · Section ${sectionId}`,
            }))}
          schoolName={activeSchool?.name}
          schoolCode={activeSchool?.code}
          onDone={() => { setSelectMode(false); setSelected(new Set()); }}
          onClose={() => setReissueOpen(false)}
        />
      )}

      <AddStudentModal
        isOpen={addStudentOpen}
        onClose={() => setAddStudentOpen(false)}
        schoolId={activeSchoolId}
        school={activeSchool}
        sections={data?.sections ?? []}
        profileId={profile?.id}
        defaultGrade={gradeId}
        defaultSection={sectionId}
        onCreated={reload}
      />
    </div>
  );
}
