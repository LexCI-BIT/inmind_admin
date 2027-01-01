import { supabase } from './supabase';
import { requestError } from './announcements';

export const SUBJECT_MAX = 160;
export const DETAILS_MAX = 4000;

// The values must match the check constraints on support_tickets.
export const CATEGORIES = [
  { value: 'general', label: 'General question' },
  { value: 'access', label: 'Login or access' },
  { value: 'import', label: 'Importing students or teachers' },
  { value: 'billing', label: 'Billing' },
  { value: 'bug', label: 'Something is not working' },
  { value: 'content', label: 'Lessons and content' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export const STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const labelOf = (list, value) => list.find((o) => o.value === value)?.label ?? value;

/** Newest first. The total lets the screen say how many more there are. */
export async function fetchTickets(schoolId, limit) {
  const { data, error, count } = await supabase
    .from('support_tickets')
    .select('id, ref, subject, body, category, priority, status, created_at, resolved_at', { count: 'exact' })
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw requestError(error);
  return { tickets: data ?? [], total: count ?? 0 };
}

/** Returns the new ticket's number. */
export async function raiseTicket({ schoolId, subject, body, category, priority }) {
  const { data, error } = await supabase.rpc('raise_ticket', {
    p_school: schoolId, p_subject: subject, p_body: body, p_category: category, p_priority: priority,
  });
  if (error) throw requestError(error);
  return data;
}
