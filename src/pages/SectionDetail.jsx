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
import { Users, CalendarClock, Filter, Search, UserCircle2, AlertTriangle, KeyRound } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const DEFAULT_FILTERS = { status: 'All', credential: 'All', sortBy: 'name' };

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

  const statuses = useMemo(
    () => [...new Set(rows.map((r) => r.status).filter(Boolean))],
    [rows]
  );

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (filters.status !== 'All' && r.status !== filters.status) return false;
      if (filters.credential !== 'All' && r.credential.key !== filters.credential) return false;
      if (!term) return true;
      return [r.full_name, r.login_id, r.roll_number, r.admission_number, r.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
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
  const pendingCodes = rows.filter((r) => r.credential.key !== 'redeemed').length;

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
          <EmptyCard
            title="Section not found"
            body={`No section ${sectionId} exists in Grade ${gradeId} for this school.`}
          />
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
                      {section.cohort?.academic_year || 'Academic year not set'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 relative z-10">
                <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
                  <div className="min-w-0">
                    <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Class Teacher</p>
                    <p className="text-[12px] font-bold text-white truncate">
                      {primaryTeacher?.full_name || (primaryTeacher ? 'Unnamed' : 'Not assigned')}
                    </p>
                  </div>
                  <UserCircle2 className="w-4 h-4 text-blue-200 shrink-0" />
                </div>
                <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm flex justify-between items-center">
                  <div>
                    <p className="text-[8px] font-bold text-blue-200 uppercase tracking-wider mb-0.5">Students</p>
                    <p className="text-[12px] font-bold text-white">{rows.length}</p>
                  </div>
                  <Users className="w-4 h-4 text-blue-200" />
                </div>
              </div>
            </div>

            {/* Programme start date */}
            {section.cohort ? (
              <div className="rounded-[16px] border border-[#aed6f1] bg-[#e8f4fc] p-4 mb-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <CalendarClock className="w-4 h-4 text-[#1a5276]" />
                  <p className="text-[9px] font-bold text-[#1a5276] uppercase tracking-wider">Programme start</p>
                </div>
                <p className="text-[16px] font-bold text-[#1a5276] leading-none mb-1">
                  {formatDate(section.cohort.programme_start_date)}
                </p>
                <p className="text-[10.5px] text-[#1a5276]/70">
                  Decides which day&apos;s content this section is served.
                </p>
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

            {/* Credential summary */}
            {rows.length > 0 && (
              <div className="rounded-[16px] border border-gray-200 bg-white p-4 mb-4 flex items-center gap-3">
                <div className="size-9 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                  <KeyRound className="w-4 h-4 text-[#1a5276]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] font-bold text-gray-900 leading-tight">
                    {pendingCodes === 0
                      ? 'All students have redeemed their code'
                      : `${pendingCodes} of ${rows.length} yet to sign in`}
                  </p>
                  <p className="text-[10.5px] text-gray-500 leading-snug mt-0.5">
                    Codes are stored hashed — plaintext exists only on the import slip.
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
                <Filter className="w-3.5 h-3.5" />
                Filter
              </button>
            </div>

            <p className="text-[10px] text-gray-500 font-medium mb-3">
              Showing {visible.length} of {rows.length} student{rows.length === 1 ? '' : 's'}
            </p>

            {visible.length === 0 ? (
              <EmptyCard
                title="No students match"
                body="Try clearing the search box or resetting the filters."
              />
            ) : (
              <div className="rounded-[16px] overflow-hidden border border-gray-200">
                {visible.map((s, i) => (
                  <button
                    key={s.id}
                    onClick={() =>
                      navigate(
                        `/classes/${encodeURIComponent(gradeId)}/${encodeURIComponent(sectionId)}/student/${s.id}`
                      )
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
                      <div className="mt-0.5">
                        <LoginId value={s.login_id} />
                      </div>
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
