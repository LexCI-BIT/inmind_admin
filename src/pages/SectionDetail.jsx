import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { FilterStudentsModal } from '../components/modals/FilterStudentsModal';
import {
  LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate,
  StatusPill, CredentialPill, LoginId,
} from '../components/ui';
import { useRoster } from '../lib/useRoster';
import { credentialState, byText } from '../lib/queries';
import {
  Users, CalendarClock, Filter, Search, UserCircle2, AlertTriangle,
  KeyRound, CheckCircle2, Clock4, UserCheck,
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

/** One of the four tiles inside the hero card. */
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

function StatCard({ label, value, of, caption, tone, Icon }) {
  const tones = {
    blue: { text: 'text-[#1a5276]', chip: 'bg-[#1a5276]', bar: 'bg-[#1a5276]' },
    green: { text: 'text-[#1e8449]', chip: 'bg-[#27ae60]', bar: 'bg-[#27ae60]' },
    amber: { text: 'text-[#b9770e]', chip: 'bg-[#f39c12]', bar: 'bg-[#f39c12]' },
    grey: { text: 'text-gray-500', chip: 'bg-gray-400', bar: 'bg-gray-400' },
  }[tone] ?? { text: 'text-[#1a5276]', chip: 'bg-[#1a5276]', bar: 'bg-[#1a5276]' };

  const pct = of > 0 ? Math.round((value / of) * 100) : 0;

  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
      <div className="flex items-start justify-between mb-2">
        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
        <div className={`size-7 rounded-lg grid place-items-center shrink-0 ${tones.chip}`}>
          <Icon className="w-3.5 h-3.5 text-white" />
        </div>
      </div>
      <div className="flex items-baseline gap-1">
        <h3 className={`text-[28px] font-bold leading-none ${tones.text}`}>{value}</h3>
        {of !== undefined && <span className="text-[11px] font-bold text-gray-400">of {of}</span>}
      </div>
      <p className="text-[9px] text-gray-400 mt-1.5">{caption}</p>
      {of > 0 && (
        <div className="h-[3px] bg-gray-100 rounded-full mt-2 overflow-hidden">
          <div className={`h-full rounded-full ${tones.bar}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

export function SectionDetail() {
  const { gradeId, sectionId } = useParams();
  const navigate = useNavigate();
  const { loading, error, data } = useRoster();

  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [search, setSearch] = useState('');

  const section = (data?.sections ?? []).find(
    (s) => String(s.class_name ?? '') === String(gradeId) && String(s.section ?? '') === String(sectionId)
  );
  const credentials = data?.credentials;

  const rows = useMemo(() => {
    if (!section) return [];
    return section.students.map((s) => ({
      ...s,
      credential: credentialState(credentials?.get(s.user_id)),
    }));
  }, [section, credentials]);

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

  const activeCount = rows.filter((r) => r.status === 'Active').length;
  const otherCount = rows.length - activeCount;
  const redeemed = rows.filter((r) => r.credential.key === 'redeemed').length;
  const pending = rows.length - redeemed;
  const redeemedPct = rows.length > 0 ? Math.round((redeemed / rows.length) * 100) : 0;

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
                <HeroTile
                  label="Class Teacher"
                  value={primaryTeacher?.full_name || (primaryTeacher ? 'Unnamed' : 'Not assigned')}
                  Icon={UserCircle2}
                />
                <HeroTile label="Students" value={rows.length} Icon={Users} />
                <HeroTile
                  label="Programme Start"
                  value={section.cohort ? formatDate(section.cohort.programme_start_date) : 'Not set'}
                  Icon={CalendarClock}
                />
                <HeroTile
                  label="Programme Day"
                  value={day === null ? '—' : day < 1 ? `Starts in ${1 - day}d` : `Day ${day}`}
                  Icon={Clock4}
                />
              </div>

              {/* Onboarding progress — the one section-wide percentage this
                  schema can actually support. */}
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[9px] font-medium text-blue-100 flex items-center gap-1.5">
                    <KeyRound className="w-3 h-3" /> Login codes redeemed
                  </p>
                  <p className="text-[12px] font-bold text-white">{redeemedPct}%</p>
                </div>
                <div className="h-[4px] bg-black/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all" style={{ width: `${redeemedPct}%` }} />
                </div>
              </div>
            </div>

            {section.cohort ? null : (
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

            {/* Stat grid */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <StatCard label="Active" value={activeCount} of={rows.length} caption="Enrolment status" tone="green" Icon={UserCheck} />
              <StatCard label="Not active" value={otherCount} of={rows.length} caption="Inactive or transferred" tone="grey" Icon={Users} />
              <StatCard label="Redeemed" value={redeemed} of={rows.length} caption="Signed in at least once" tone="blue" Icon={CheckCircle2} />
              <StatCard label="Pending" value={pending} of={rows.length} caption="Code unused or not issued" tone="amber" Icon={Clock4} />
            </div>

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

            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-[14px] font-bold text-gray-900">Student List</h3>
              <p className="text-[10px] text-gray-500 font-medium">
                Showing {visible.length} of {rows.length}
              </p>
            </div>

            {rows.length === 0 ? (
              <EmptyCard
                title="No students in this section"
                body="Add them with the bulk importer — the section already exists, so the import will match it."
              />
            ) : visible.length === 0 ? (
              <EmptyCard title="No students match" body="Try clearing the search box or resetting the filters." />
            ) : (
              <div className="rounded-[16px] overflow-hidden border border-gray-200">
                {visible.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() =>
                      navigate(`/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}/student/${s.id}`)
                    }
                    className={`w-full text-left px-4 py-3 flex items-center gap-3 active:bg-gray-100 transition ${
                      i % 2 === 0 ? 'bg-white' : 'bg-[#f7f8fa]'
                    }`}
                  >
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
                        {s.admission_number ? ` · Adm ${s.admission_number}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusPill status={s.status} small />
                      <CredentialPill state={s.credential} small />
                    </div>
                  </button>
                ))}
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
    </div>
  );
}
