import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// A stand-in for the database: one batch, its rows, and the codes handed out.
const db = vi.hoisted(() => ({}));

vi.mock('../src/lib/supabase', () => {
  const query = (table) => {
    const result = () => {
      if (db.offline) return { data: null, error: new Error('offline') };
      if (table === 'import_batches') return { data: { id: 7, status: db.status }, error: null };
      if (table === 'import_rows') return { data: structuredClone(db.rows), error: null };
      return { data: db.people, error: null };
    };
    const q = { then: (ok, no) => Promise.resolve(result()).then(ok, no) };
    for (const m of ['select', 'eq', 'in', 'order', 'range', 'single', 'insert', 'update']) q[m] = () => q;
    return q;
  };
  return {
    SUPABASE_URL: 'http://test',
    supabase: {
      from: (table) => query(table),
      auth: { getSession: async () => ({ data: { session: { access_token: 't' } } }) },
      rpc: async (_name, { p_user_id }) => {
        db.reissued.push(p_user_id);
        return db.reissueFails ? { error: new Error('no') } : { data: `NEW-${p_user_id}`, error: null };
      },
    },
  };
});

const { commitBatch, createStudentManually } = await import('../src/lib/importApi');

const row = (n, made = false) => ({
  row_number: n, raw: { first_name: 'P', last_name: String(n) }, errors: [], created_user_id: made ? `u${n}` : null,
});
const made = (n) => ({ row_number: n, name: `P ${n}`, login_id: `L${n}`, credential_code: `CODE-${n}` });
const reply = (status, body) => ({ ok: status < 400, status, json: async () => body });
const dropped = () => { throw new TypeError('Failed to fetch'); };

/** Runs a commit to its end, skipping the waits between checks. */
async function commit(total) {
  const outcome = commitBatch({ batchId: 7, kind: 'students', total })
    .then((value) => ({ value }), (error) => ({ error }));
  await vi.advanceTimersByTimeAsync(300000);
  return outcome;
}
const codes = (value) => value.created.map((c) => c.credential_code);

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(db, {
    offline: false, reissueFails: false, status: 'previewed', rows: [], reissued: [],
    people: [1, 2, 3].map((n) => ({ user_id: `u${n}`, login_id: `L${n}` })),
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('commitBatch', () => {
  it('passes a normal answer through without touching any code', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply(200, { created: [made(1)], failed: [] })));
    const { value } = await commit(1);
    expect(codes(value)).toEqual(['CODE-1']);
    expect(db.reissued).toEqual([]);
  });

  it('gets new codes when the accounts were made but the answer was lost', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      Object.assign(db, { status: 'committed', rows: [row(1, true), row(2, true)] });
      dropped();
    }));
    const { value } = await commit(2);
    expect(codes(value)).toEqual(['NEW-u1', 'NEW-u2']);
    expect(value.failed_count).toBe(0);
  });

  it('finishes the rest when the server stopped part way, reissuing only the lost ones', async () => {
    const fetch = vi.fn()
      .mockImplementationOnce(async () => { db.rows = [row(1, true), row(2), row(3)]; return reply(504, {}); })
      .mockImplementationOnce(async () => {
        Object.assign(db, { status: 'committed', rows: [row(1, true), row(2, true), row(3, true)] });
        return reply(200, { created: [made(2), made(3)], failed: [] });
      });
    vi.stubGlobal('fetch', fetch);
    const { value } = await commit(3);
    expect(codes(value)).toEqual(['NEW-u1', 'CODE-2', 'CODE-3']);
    expect(db.reissued).toEqual(['u1']);
  });

  it('says nothing was created when nothing was, and does not keep trying', async () => {
    db.rows = [row(1)];
    const fetch = vi.fn(async () => dropped());
    vi.stubGlobal('fetch', fetch);
    const { error } = await commit(1);
    expect(error.message).toContain('no account was created');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('says it is unsure while offline, then recovers when asked again', async () => {
    db.offline = true;
    vi.stubGlobal('fetch', vi.fn(async () => dropped()));
    expect((await commit(1)).error.unsure).toBe(true);

    Object.assign(db, { offline: false, status: 'committed', rows: [row(1, true)] });
    vi.stubGlobal('fetch', vi.fn(async () => reply(409, { error: "Batch is 'committed'." })));
    expect(codes((await commit(1)).value)).toEqual(['NEW-u1']);
  });

  it('lists an account whose new code could not be fetched, with a warning', async () => {
    Object.assign(db, { reissueFails: true, status: 'committed', rows: [row(1, true)] });
    vi.stubGlobal('fetch', vi.fn(async () => dropped()));
    const { value } = await commit(1);
    expect(codes(value)).toEqual([null]);
    expect(value.created[0].warnings.join()).toContain('Reissue');
  });

  it('shows a clear refusal from the server as it is', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply(403, { error: 'Admin access required' })));
    expect((await commit(1)).error.message).toBe('Admin access required');
  });
});

it('creates nobody when the duplicate check cannot run', async () => {
  db.offline = true;
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  await expect(createStudentManually({ schoolId: 1, createdBy: 'a', row: {}, context: {} }))
    .rejects.toThrow('Could not check if this admission number is already used');
  expect(fetch).not.toHaveBeenCalled();
});
