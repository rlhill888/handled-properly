import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { type ContactRowData } from "./ContactRow";

export const CONTACTS_PAGE_SIZE = 40;

const CONTACT_SELECT =
  "id, name, email, phone, metadata, clients(id), event_staff(id), event_vendors(event_id), contact_categories(category_id), event_attendance(events(id,name))";

type ContactSelectRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  metadata: unknown;
  clients: { id: string } | null;
  event_staff: { id: string } | null;
  event_vendors: { event_id: string }[];
  contact_categories: { category_id: string }[];
  event_attendance: { events: { id: string; name: string } | null }[];
};

function toRowData(row: ContactSelectRow): ContactRowData {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    metadata: (row.metadata as Record<string, unknown> | null) ?? null,
    isClient: row.clients !== null,
    isStaff: row.event_staff !== null,
    isVendor: row.event_vendors.length > 0,
    categoryIds: row.contact_categories.map((cc) => cc.category_id),
    attendingEventNames: row.event_attendance
      .map((ea) => ea.events?.name)
      .filter((name): name is string => Boolean(name)),
  };
}

// Strips characters that are syntactically meaningful to PostgREST's or=
// filter grammar (comma separates conditions, parens group them) so a
// search string can't reshape the filter it's dropped into.
function safeSearchTerm(q: string) {
  return q.replace(/[,()]/g, "");
}

export async function fetchContactsPage(
  supabase: SupabaseClient<Database>,
  params: { category?: string; q?: string; page: number; pageSize?: number }
): Promise<{ rows: ContactRowData[]; totalCount: number } | { error: string }> {
  const pageSize = params.pageSize ?? CONTACTS_PAGE_SIZE;
  const page = Math.max(1, params.page);
  const offset = (page - 1) * pageSize;
  const q = (params.q ?? "").trim();
  const safeQ = safeSearchTerm(q);

  if (params.category) {
    // A category's membership can run into the tens of thousands of
    // contacts (e.g. "Attendee"), so the *join table* is paginated first
    // to get just this page's contact ids -- passing every matching id
    // through a single .in() blew past PostgREST's request-line length
    // limit and came back "Bad Request". Ordering/searching happens here
    // via the inner-joined `contacts` embed; the full contact rows
    // (including *all* of each contact's categories, not just the one
    // being filtered on) are fetched in a second, small, id-bounded query.
    let membershipQuery = supabase
      .from("contact_categories")
      .select("contact_id, contacts!inner(name, email, name_starts_with_letter)", { count: "exact" })
      .eq("category_id", params.category)
      .order("name_starts_with_letter", { referencedTable: "contacts", ascending: false })
      .order("name", { referencedTable: "contacts", ascending: true })
      .order("contact_id", { ascending: true });

    if (safeQ) {
      membershipQuery = membershipQuery.or(`name.ilike.%${safeQ}%,email.ilike.%${safeQ}%`, {
        referencedTable: "contacts",
      });
    }

    const {
      data: membership,
      error: membershipError,
      count,
    } = await membershipQuery.range(offset, offset + pageSize - 1);
    if (membershipError) return { error: membershipError.message };

    const pageIds = (membership ?? []).map((m) => m.contact_id);
    if (pageIds.length === 0) return { rows: [], totalCount: count ?? 0 };

    const { data, error: detailError } = await supabase.from("contacts").select(CONTACT_SELECT).in("id", pageIds);
    if (detailError) return { error: detailError.message };

    const byId = new Map((data ?? []).map((row) => [row.id, row as unknown as ContactSelectRow]));
    const rows = pageIds
      .map((id) => byId.get(id))
      .filter((row): row is ContactSelectRow => Boolean(row))
      .map(toRowData);
    return { rows, totalCount: count ?? 0 };
  }

  let query = supabase
    .from("contacts")
    .select(CONTACT_SELECT, { count: "exact" })
    // Names that don't start with a letter (bulk-import fallback names built
    // from an email's local part often start with a digit; a few source
    // rows are pure symbols) sort after every normal name instead of being
    // scattered through the list by raw collation order.
    .order("name_starts_with_letter", { ascending: false })
    .order("name", { ascending: true })
    .order("id", { ascending: true })
    .range(offset, offset + pageSize - 1);

  if (safeQ) {
    query = query.or(`name.ilike.%${safeQ}%,email.ilike.%${safeQ}%`);
  }

  const { data, error, count } = await query;
  if (error) return { error: error.message };

  return { rows: (data ?? []).map((row) => toRowData(row as unknown as ContactSelectRow)), totalCount: count ?? 0 };
}
