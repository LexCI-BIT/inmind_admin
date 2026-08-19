import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import {
  Users, GraduationCap, School, Layers, ShieldCheck,
  AlertCircle, CalendarClock, ArrowRight,
} from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysUntil(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return Math.ceil((d - new Date()) / 86400000);
}

const STATUS_TONE = {
  active: 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]',
  onboarding: 'bg-[#fef5e7] text-[#b9770e] border-[#f8c471]',
  suspended: 'bg-[#fdedec] text-[#b03a2e] border-[#f5b7b1]',
};

function StatCard({ label, value, sub, Icon }) {
  return (
    <div className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">{label}</p>
          <h3 className="text-[28px] font-bold text-[#1a5276] leading-none mb-2">{value}</h3>
          <p className="text-[10px] text-gray-500 truncate">{sub}</p>
        </div>
        <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
          <Icon className="w-5 h-5 text-[#1a5276]" />
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 border-b border-gray-100 last:border-0">
      <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
      <span className="text-[11.5px] font-bold text-gray-800 text-right truncate">{value || '—'}</span>
    </div>
  );
}

export function SchoolDashboard() {
  const navigate = useNavigate();
  const { profile, activeSchoolId, isSuperadmin, schools } = useAuth();
  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    if (!activeSchoolId) {
      setSchool(null);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    supabase
      .from('v_schools_overview')
      .select('*')
      .eq('school_id', activeSchoolId)
      .single()
      .then(({ data, error: err }) => {
        if (!alive) return;
        // RLS, not this filter, is what stops an admin reading another school —
        // a wrong id returns no row rather than someone else's data.
        if (err) setError('Could not load this school.');
        else { setSchool(data); setError(''); }
        setLoading(false);
      });

    return () => { alive = false; };
  }, [activeSchoolId]);

  // Use the whole name, not the last word: full_name carries titles like
  // "Dr. Verma", and the surname alone reads oddly.
  const displayName = profile?.full_name?.trim()
    || profile?.email?.split('@')[0]
    || 'there';

  const seats = school?.seats_licensed ?? 0;
  const used = school?.active_students ?? 0;
  const seatPct = seats > 0 ? Math.min(100, Math.round((used / seats) * 100)) : null;
  const renewalIn = daysUntil(school?.renewal_date);
  const statusKey = String(school?.status || '').toLowerCase();

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto">
      <Header title={school?.name || 'School Dashboard'} subtitle={dateStr} />

      <div className="px-4 pt-5 pb-10">
        {/* Greeting */}
        <div className="mb-6">
          <h2 className="text-[18px] font-bold text-gray-900">
            {greeting()}, {displayName} 👋
          </h2>
          <p className="text-[12px] text-gray-500 mt-0.5">
            {isSuperadmin
              ? `Platform view · ${schools.length} school${schools.length === 1 ? '' : 's'} on InMind.`
              : 'Account and roster overview for your school.'}
          </p>
        </div>

        {loading && (
          <div className="bg-white rounded-[16px] p-8 shadow-sm border border-gray-100/50 grid place-items-center">
            <div className="size-7 rounded-full border-[3px] border-[#1a5276]/20 border-t-[#1a5276] animate-spin" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-start gap-2 rounded-[16px] border border-red-200 bg-red-50 px-4 py-3">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-px" />
            <p className="text-[12px] font-medium text-red-700 leading-snug">{error}</p>
          </div>
        )}

        {!loading && !error && !school && (
          <div className="rounded-[16px] border border-gray-200 bg-white px-4 py-6 text-center">
            <p className="text-[13px] font-bold text-gray-800 mb-1">No school linked</p>
            <p className="text-[11.5px] text-gray-500 leading-relaxed">
              This account is not attached to a school yet. Contact your InMind
              representative.
            </p>
          </div>
        )}

        {!loading && !error && school && (
          <>
            {/* School identity */}
            <div className="bg-gradient-to-br from-[#1a5276] via-[#2980b9] to-[#1a5276] rounded-[16px] p-5 shadow-lg mb-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2" />
              <div className="relative z-10">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-bold text-white leading-tight">{school.name}</h3>
                    <p className="text-[11px] text-blue-100 mt-1">
                      {[school.city, school.state].filter(Boolean).join(', ') || '—'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-white/20 border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white tracking-wide">
                    {school.code}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[school.board, school.school_type, school.academic_year].filter(Boolean).map((tag) => (
                    <span key={tag} className="rounded-full bg-white/15 border border-white/10 px-2.5 py-1 text-[10px] font-semibold text-white">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Status + stage */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 bg-white rounded-[16px] p-3.5 shadow-sm border border-gray-100/50">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Status</p>
                <span className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-bold capitalize ${STATUS_TONE[statusKey] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                  {school.status || '—'}
                </span>
              </div>
              <div className="flex-1 bg-white rounded-[16px] p-3.5 shadow-sm border border-gray-100/50">
                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-2">Stage</p>
                <p className="text-[13px] font-bold text-[#1a5276] leading-none pt-1">
                  {school.implementation_stage || '—'}
                </p>
              </div>
            </div>

            {/* Live counts */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <StatCard label="Students" value={school.active_students ?? 0} sub="Active enrolments" Icon={Users} />
              <StatCard label="Teachers" value={school.active_teachers ?? 0} sub="Active staff" Icon={GraduationCap} />
              <StatCard label="Sections" value={school.class_sections ?? 0} sub="Class sections" Icon={Layers} />
              <StatCard label="Admins" value={school.admin_count ?? 0} sub="Console accounts" Icon={ShieldCheck} />
            </div>

            {/* Seat utilisation — replaces the invented enrolment chart. This is
                the one ratio the schema can actually support today. */}
            <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
              <div className="flex items-baseline justify-between mb-1">
                <h3 className="text-[14px] font-bold text-gray-900">Seat Utilisation</h3>
                <p className="text-[12px] font-bold text-[#1a5276]">
                  {used} / {seats || '—'}
                </p>
              </div>
              <p className="text-[10px] text-gray-400 mb-4">
                Active students against the licensed seat count
              </p>
              {seatPct === null ? (
                <p className="text-[11px] text-gray-400">No seat licence recorded.</p>
              ) : (
                <>
                  <div className="h-[7px] bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${seatPct >= 100 ? 'bg-[#e74c3c]' : 'bg-gradient-to-r from-[#1a5276] to-[#2980b9]'}`}
                      style={{ width: `${Math.max(seatPct, 2)}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-gray-500 mt-2">
                    {seatPct}% used · {Math.max(seats - used, 0)} seats remaining
                  </p>
                </>
              )}
            </div>

            {/* Licence */}
            <div className="bg-white rounded-[16px] p-5 shadow-sm border border-gray-100/50 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <CalendarClock className="w-4 h-4 text-[#1a5276]" />
                <h3 className="text-[14px] font-bold text-gray-900">Licence</h3>
              </div>
              <DetailRow label="Plan" value={school.plan} />
              <DetailRow label="Contract start" value={formatDate(school.contract_start_date)} />
              <DetailRow
                label="Renewal"
                value={
                  renewalIn === null
                    ? '—'
                    : `${formatDate(school.renewal_date)}${renewalIn >= 0 ? ` · in ${renewalIn} days` : ' · overdue'}`
                }
              />
              <DetailRow label="Activated" value={formatDate(school.activated_at)} />
            </div>

            {/* Navigation shortcuts. These go to existing screens — nothing on
                this page creates records yet (that arrives with the importer). */}
            <div>
              <h3 className="text-[14px] font-bold text-gray-900 mb-0.5">Manage</h3>
              <p className="text-[10px] text-gray-400 mb-4">Jump to the roster screens</p>

              <div className="flex flex-col gap-3">
                {[
                  { label: 'Teachers & Classes', sub: 'Faculty and section assignments', to: '/teachers', Icon: Users },
                  { label: 'Class Dashboard', sub: 'Grades, sections and students', to: '/classes', Icon: School },
                ].map(({ label, sub, to, Icon }) => (
                  <button
                    key={to}
                    onClick={() => navigate(to)}
                    className="bg-white rounded-[16px] p-4 shadow-sm border border-gray-100/50 flex items-center gap-4 hover:border-[#2980b9]/30 transition-colors text-left"
                  >
                    <div className="size-10 rounded-xl bg-[#e8f4fc] grid place-items-center shrink-0">
                      <Icon className="w-5 h-5 text-[#1a5276]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-gray-900">{label}</p>
                      <p className="text-[10px] text-gray-500 truncate">{sub}</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
