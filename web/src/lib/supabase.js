import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "")
  .trim()
  .replace(/\/rest\/v1\/?$/i, "")
  .replace(/\/$/, "");
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? "" : "http://localhost:3001")
).replace(/\/$/, "");

export const isSupabaseDirectConfigured =
  Boolean(supabaseUrl && supabaseAnonKey) &&
  !supabaseUrl.includes("your-project.supabase.co") &&
  !supabaseAnonKey.startsWith("eyJxxxx");

export const supabase = isSupabaseDirectConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Fetches all bounties from Supabase (or falls back to Oracle /api/bounties).
 */
export async function fetchAllBounties() {
  if (supabase) {
    const { data, error } = await supabase
      .from("bounties")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && Array.isArray(data)) {
      return data;
    }
  }

  const res = await fetch(`${API_BASE_URL}/api/bounties`);
  if (!res.ok) {
    throw new Error(`Failed to fetch bounties (${res.status})`);
  }
  const json = await res.json();
  return json.bounties || [];
}

/**
 * Persists a newly created bounty to Supabase and mirrors to Oracle API.
 */
export async function insertBountyRecord(bountyRecord) {
  let saved = null;

  if (supabase) {
    const { data, error } = await supabase
      .from("bounties")
      .insert([bountyRecord])
      .select()
      .single();
    if (!error && data) {
      saved = data;
    }
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/bounties`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bountyRecord),
    });
    if (res.ok) {
      const json = await res.json();
      if (!saved) saved = json.bounty;
    }
  } catch {
    // Non-fatal if server sync fails when direct Supabase succeeded
  }

  return saved || bountyRecord;
}

/**
 * Marks a bounty as CANCELLED in Supabase and mirrors to Oracle API.
 */
export async function markBountyCancelledInDb(bountyId, cancelTxSignature) {
  if (supabase) {
    await supabase
      .from("bounties")
      .update({
        status: "CANCELLED",
        settle_tx_signature: cancelTxSignature,
        settled_at: new Date().toISOString(),
      })
      .eq("bounty_id", bountyId);
  }

  try {
    await fetch(
      `${API_BASE_URL}/api/bounties/${encodeURIComponent(bountyId)}/cancel`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settle_tx_signature: cancelTxSignature }),
      }
    );
  } catch {
    // Non-fatal
  }
}
