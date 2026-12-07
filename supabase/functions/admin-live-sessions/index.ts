import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://matiullahsarwan0.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function getSecretKey(): string | null {
  const direct = Deno.env.get("SERVICE_ROLE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (direct) return direct;
  try {
    const bundle = Deno.env.get("SUPABASE_SECRET_KEYS");
    return bundle ? JSON.parse(bundle).default ?? null : null;
  } catch { return null; }
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Login required" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const secret = getSecretKey();
  if (!url || !secret) return json({ error: "Server configuration is incomplete" }, 500);

  const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(authHeader.slice(7));
  if (authError || !authData.user) return json({ error: "Invalid or expired session" }, 401);
  const { data: roleRow, error: roleError } = await admin.from("user_roles")
    .select("role").eq("user_id", authData.user.id).maybeSingle();
  if (roleError) return json({ error: "Could not verify account role" }, 500);
  if (String(roleRow?.role ?? "").trim().toLowerCase() !== "admin") {
    return json({ error: "Admin access required" }, 403);
  }

  const cutoff = new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString();
  const { data: sessions, error: sessionError } = await admin.from("exam_sessions")
    .select("id,student_id,exam_id,livekit_room,started_at")
    .is("submitted_at", null).not("livekit_room", "is", null)
    .gte("started_at", cutoff).order("started_at", { ascending: false });
  if (sessionError) return json({ error: "Could not load active exam sessions: " + sessionError.message }, 500);
  if (!sessions?.length) return json({ sessions: [] });

  const studentIds = [...new Set(sessions.map(s => s.student_id))];
  const examIds = [...new Set(sessions.map(s => s.exam_id))];
  const [{ data: profiles, error: profileError }, { data: exams, error: examError }] = await Promise.all([
    admin.from("profiles").select("id,full_name,student_code").in("id", studentIds),
    admin.from("exams").select("id,title").in("id", examIds),
  ]);
  if (profileError || examError) return json({ error: "Could not load student or exam names" }, 500);
  const profileMap = new Map((profiles ?? []).map(p => [p.id, p]));
  const examMap = new Map((exams ?? []).map(e => [e.id, e]));
  return json({
    sessions: sessions.map(s => ({
      id: s.id, student_id: s.student_id, exam_id: s.exam_id,
      room_name: s.livekit_room, started_at: s.started_at,
      student_name: profileMap.get(s.student_id)?.full_name ?? "Student",
      student_code: profileMap.get(s.student_id)?.student_code ?? "",
      exam_title: examMap.get(s.exam_id)?.title ?? "Exam",
    })),
  });
});
