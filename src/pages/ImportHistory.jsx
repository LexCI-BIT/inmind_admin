import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard, Breadcrumb, formatDate } from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import { fetchBatches, expireStaleBatches } from '../lib/importApi';
import { History, ChevronRight, Info } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

const TONE = {
  committed: 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]',
  previewed: 'bg-[#fef5e7] text-[#b9770e] border-[#f8c471]',
  validating: 'bg-gray-100 text-gray-600 border-gray-200',
  failed: 'bg-[#fdedec] text-[#b03a2e] border-[#f5b7b1]',
  cancelled: 'bg-gray-100 text-gray-400 border-gray-200',
};

/**
 * Import history — a reading surface, never a starting point.
 *
 * Imports begin where their context is: inside a section, inside a grade, or
 * on the teachers screen. This page exists to answer "what was imported,
 * into what, and did it work".
 */
export function ImportHistory() {
  const navigate = useNavigate();
  const { activeSchoolId } = useAuth();
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (!activeSchoolId) { setLoading(false); return; }
    setLoading(true);
    // Sweep first so the list never shows a stale 'previewed' batch as though
    // it were still committable. The database guard is the real one; this just
    // makes the screen agree with it.
    expireStaleBatches()
      .catch(() => {})
      .then(() => fetchBatches(activeSchoolId, 50))
      .then((b) => { setBatches(b); setError(''); })
      .catch((e) => setError(e?.message || 'Could not load import history.'))
      .finally(() => setLoading(false));
  }, [activeSchoolId]);

  useEffect(load, [load]);

  const target = (b) => {
    if (b.kind === 'teachers') return '/teachers';
    if (b.class_name && b.section) {
      return `/classes/${encodeURIComponent(b.class_name)}/${encodeURIComponent(b.section)}`;
    }
    if (b.class_name) return `/classes/${encodeURIComponent(b.class_name)}`;
    return '/classes';
  };

  const scopeLabel = (b) => {
    if (b.kind === 'teachers') return 'Teachers';
    if (b.class_name && b.section) return `Grade ${b.class_name} · Section ${b.section}`;
    if (b.class_name) return `Grade ${b.class_name} · whole grade`;
    return 'Unscoped';
  };

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Recent Imports" subtitle={dateStr} />

      <div className="px-4 pt-4">
        <Breadcrumb
          items={[{ label: 'Records', onClick: () => navigate('/dashboard') }, { label: 'Recent Imports' }]}
        />

        <div className="flex items-center gap-2 mb-1">
          <History className="w-5 h-5 text-[#1a5276]" />
          <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Recent Imports</h2>
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed mb-4">
          Every import and what it was imported into. Latest 50.
        </p>

        <div className="mb-4 flex items-start gap-2 rounded-[14px] bg-[#e8f4fc] px-3.5 py-2.5">
          <Info className="w-3.5 h-3.5 text-[#1a5276] shrink-0 mt-0.5" />
          <p className="text-[10.5px] text-[#1a5276] leading-relaxed">
            Imports start from the place they belong to — open a section and use
            <span className="font-bold"> Add students</span>, a grade for a whole-grade
            file, or the Teachers screen for staff.
          </p>
        </div>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && batches.length === 0 && (
          <EmptyCard
            title="No imports yet"
            body="Once you import students or teachers, every batch is listed here."
          />
        )}

        {!loading && !error && batches.length > 0 && (
          <div className="rounded-[16px] overflow-hidden border border-gray-200">
            {batches.map((b, i) => (
              <button
                key={b.id}
                onClick={() => navigate(target(b))}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 active:bg-gray-100 transition ${
                  i % 2 === 0 ? 'bg-white' : 'bg-[#f7f8fa]'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <p className="text-[12.5px] font-bold text-gray-900 truncate">
                      {b.filename || `Batch ${b.id}`}
                    </p>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-bold capitalize ${TONE[b.status] || TONE.validating}`}>
                      {b.status}
                    </span>
                  </div>
                  <p className="text-[10.5px] font-semibold text-[#1a5276] mt-0.5">{scopeLabel(b)}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    {b.total_rows} row{b.total_rows === 1 ? '' : 's'}
                    {b.status === 'committed' ? ` · ${b.valid_rows} created` : ''}
                    {b.error_rows > 0 ? ` · ${b.error_rows} failed` : ''}
                    {' · '}{formatDate(b.committed_at || b.created_at)}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
