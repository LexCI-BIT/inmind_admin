import { supabase } from './supabase';

/** School announcements: shown in the InMind app, and as a pop-up where a person turned those on. */

export const TITLE_MAX = 120;
export const BODY_MAX = 500;
/** The most rows school_announcements_page will return. */
export const LIST_MAX = 200;

export const AUDIENCES = [
  { value: 'all', label: 'All' },
  { value: 'parents', label: 'Parents' },
  { value: 'students', label: 'Students' },
  { value: 'staff', label: 'Staff' },
];

export const audienceLabel = (value) => AUDIENCES.find((a) => a.value === value)?.label ?? value;

/** Postgres counts an emoji as one character; String.length counts two. */
export const textLength = (text) => [...text].length;

const INDIA = 'Asia/Kolkata';

export function formatIndia(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: INDIA, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

export const indiaDateLine = () => new Date().toLocaleDateString('en-GB', {
  timeZone: INDIA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});

/** A moment as the { date, time } that date and time inputs hold, in India time. */
export function toIndiaInputs(value = new Date()) {
  const [date, time] = new Date(value).toLocaleString('sv-SE', { timeZone: INDIA }).split(' ');
  return { date, time: time.slice(0, 5) };
}

/** Read as India time whatever the computer's own clock is set to. */
export const fromIndiaInputs = (date, time) => new Date(`${date}T${time}:00+05:30`);

/**
 * An answer from the database carries a code. Without one, the reply was lost
 * and nobody can say from here whether the change was saved.
 */
export function requestError(error) {
  const err = new Error(error.code ? error.message : 'Could not reach the server.');
  err.replyLost = !error.code;
  return err;
}

const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1) + (/[.!?]$/.test(text) ? '' : '.');
export const errorText = (err) => sentence(err?.message || 'Something went wrong');

export async function fetchAnnouncements(schoolId, limit) {
  const { data, error } = await supabase.rpc('school_announcements_page', { p_school: schoolId, p_limit: limit });
  if (error) throw requestError(error);
  return data;
}

/** action: draft | schedule | send. The same key never sends twice. */
export async function saveAnnouncement({ schoolId, key, title, body, audience, action, sendAt = null }) {
  const { data, error } = await supabase.rpc('save_announcement', {
    p_school: schoolId, p_key: key, p_title: title, p_body: body, p_audience: audience,
    p_action: action, p_send_at: sendAt,
  });
  if (error) throw requestError(error);
  return data;
}

export async function deleteAnnouncement(id) {
  const { error } = await supabase.rpc('delete_announcement', { p_id: id });
  if (error) throw requestError(error);
}
