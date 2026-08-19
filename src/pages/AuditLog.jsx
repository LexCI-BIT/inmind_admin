import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LoadingCard, ErrorCard, EmptyCard, Breadcrumb } from '../components/ui';
import { useAuth } from '../lib/AuthContext';
import { supabase } from '../lib/supabase';
import { ScrollText, Filter } from 'lucide-react';

const dateStr = new Date().toLocaleDateString('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

function formatWhen(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const ACTION_TONE = (action) => {
  if (action.includes('failed') || action.includes('delete')) return 'bg-[#fdedec] text-[#b03a2e] border-[#f5b7b1]';
  if (action.includes('committed') || action.includes('created')) return 'bg-[#eafaf1] text-[#1e8449] border-[#a9dfbf]';
  return 'bg-[#e8f4fc] text-[#1a5276] border-[#aed6f1]';
};

export function AuditLog() {
  const navigate = useNavigate();
  const { activeSchoolId } = useAuth();
  const [entries, setEntries] = useState([]);
  const [actors, setActors] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [action, setAction] = useState('All');

  useEffect(() => {
    let alive = true;
    if (!activeSchoolId) { setLoading(false); return undefined; }

    setLoading(true);
    (async () => {
      try {
        // RLS already limits an admin to their own school; the explicit filter
        // makes the superadmin's view follow the school switcher too.
        const { data, error: err } = await supabase
          .from('admin_audit_log')
          .select('id, actor_id, actor_role, action, target_type, target_id, detail, created_at')
          .eq('school_id', activeSchoolId)
          .order('created_at', { ascending: false })
          .limit(200);

        if (err) throw err;
        if (!alive) return;
        setEntries(data ?? []);

        // Actor names are a nicety: profiles_select does not let a superadmin
        // read other users, so fall back to the role when the lookup is empty.
        const ids = [...new Set((data ?? []).map((e) => e.actor_id).filter(Boolean))];
        if (ids.length) {
          const { data: users } = await supabase
            .from('users').select('id, full_name, email').in('id', ids);
          if (alive) setActors(new Map((users ?? []).map((u) => [u.id, u])));
        }
        if (alive) setError('');
      } catch (err) {
        if (alive) setError(err?.message || 'Could not load the audit log.');
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [activeSchoolId]);

  const actions = useMemo(
    () => ['All', ...new Set(entries.map((e) => e.action))],
    [entries]
  );

  const visible = useMemo(
    () => (action === 'All' ? entries : entries.filter((e) => e.action === action)),
    [entries, action]
  );

  return (
    <div className="min-h-[100dvh] bg-[#f0f4f8] max-w-[440px] mx-auto relative pb-10">
      <Header title="Audit Log" subtitle={dateStr} />

      <div className="px-4 pt-4">
        <Breadcrumb
          items={[{ label: 'Operations', onClick: () => navigate('/dashboard') }, { label: 'Audit Log' }]}
        />

        <div className="flex items-center gap-2 mb-1">
          <ScrollText className="w-5 h-5 text-[#1a5276]" />
          <h2 className="text-[20px] font-bold text-[#1a2b3c] leading-tight">Audit Log</h2>
        </div>
        <p className="text-[11px] text-gray-500 leading-relaxed mb-5">
          Administrative actions recorded for this school. Most recent first, latest 200.
        </p>

        {loading && <LoadingCard />}
        {!loading && error && <ErrorCard message={error} />}

        {!loading && !error && entries.length === 0 && (
          <EmptyCard
            title="Nothing recorded yet"
            body="Entries appear here once imports and other administrative actions run."
          />
        )}

        {!loading && !error && entries.length > 0 && (
          <>
            {actions.length > 2 && (
              <div className="mb-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <Filter className="w-3.5 h-3.5 text-gray-400" />
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Action</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {actions.map((a) => (
                    <button
                      key={a}
                      onClick={() => setAction(a)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold transition-colors ${
                        action === a
                          ? 'bg-[#1a5276] text-white border-[#1a5276]'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-[#2980b9]/40'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-[16px] overflow-hidden border border-gray-200 mb-2">
              {visible.map((e, i) => {
                const actor = actors.get(e.actor_id);
                return (
                  <div key={e.id} className={`px-4 py-3 border-b border-gray-100 last:border-0 ${i % 2 === 0 ? 'bg-white' : 'bg-[#f7f8fa]'}`}>
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-bold ${ACTION_TONE(e.action)}`}>
                        {e.action}
                      </span>
                      <span className="text-[9.5px] text-gray-400 shrink-0 mt-0.5">{formatWhen(e.created_at)}</span>
                    </div>
                    <p className="text-[11.5px] font-semibold text-gray-800">
                      {actor?.full_name || actor?.email || (e.actor_role ? `A ${e.actor_role}` : 'Unknown actor')}
                    </p>
                    {e.target_type && (
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        {e.target_type}
                        {e.target_id ? ` #${e.target_id}` : ''}
                      </p>
                    )}
                    {e.detail && Object.keys(e.detail).length > 0 && (
                      <p className="text-[10px] text-gray-400 font-mono mt-1 break-all">
                        {Object.entries(e.detail).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-[10px] text-gray-500 font-medium">
              Showing {visible.length} of {entries.length} entr{entries.length === 1 ? 'y' : 'ies'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
