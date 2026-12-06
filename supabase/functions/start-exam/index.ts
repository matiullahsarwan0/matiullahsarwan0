import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function getKey(name: string, bundleName: string): string | null {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  try {
    const bundle = Deno.env.get(bundleName);
    if (bundle) return JSON.parse(bundle).default ?? null;
  } catch {}
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "لومړی حساب ته ننوځئ." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = getKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
  const secretKey = getKey("SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !secretKey) return json({ error: "د سرور API تنظیمات نیمګړي دي." }, 500);

  const token = authHeader.slice(7);
  const userClient = createClient(url, publishableKey, {
    auth: { persistSession: false },
    global: { headers: { Authorization: "Bearer " + token } },
  });

  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "د ننوتلو ناسته ختمه شوې؛ بیا ننوځئ." }, 401);

  // Read the role with the same authenticated user context used by the frontend.
  // RLS allows each user to read their own user_roles row.
  const { data: roleRow, error: roleError } = await userClient
    .from("user_roles").select("role").eq("user_id", authData.user.id).maybeSingle();

  if (roleError) return json({ error: "د شاګرد د حساب رول ونه لوستل شو: " + roleError.message }, 500);
  if (String(roleRow?.role ?? "").trim().toLowerCase() !== "student") {
    return json({ error: "یوازې شاګرد امتحان پیلولی شي." }, 403);
  }

  const admin = createClient(url, secretKey, { auth: { persistSession: false } });

  let body: { exam_id?: string };
  try { body = await req.json(); } catch { return json({ error: "د غوښتنې معلومات ناسم دي." }, 400); }
  const examId = String(body.exam_id ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(examId)) {
    return json({ error: "د امتحان پېژندنه ناسمه ده." }, 400);
  }

  const { data: exam, error: examError } = await admin
    .from("exams").select("id,duration_minutes,scheduled_at").eq("id", examId).maybeSingle();
  if (examError) return json({ error: "د امتحان معلومات ونه لوستل شول." }, 500);
  if (!exam) return json({ error: "امتحان ونه موندل شو." }, 404);
  if (exam.scheduled_at && Date.now() < new Date(exam.scheduled_at).getTime()) return json({ error: "د امتحان ټاکلی وخت لا نه دی رسېدلی." }, 403);

  const { data: previous, error: previousError } = await admin
    .from("exam_sessions").select("id").eq("exam_id", examId)
    .eq("student_id", authData.user.id).maybeSingle();
  if (previousError) return json({ error: "د امتحان پخوانی حالت ونه لوستل شو." }, 500);
  if (previous) return json({ error: "تاسو دا امتحان مخکې پیل کړی یا ورکړی دی؛ بیا یې نشئ پیلولی." }, 409);

  const startedAt = new Date().toISOString();
  const { error: insertError } = await admin.from("exam_sessions").insert({
    exam_id: examId, student_id: authData.user.id, started_at: startedAt,
  });
  if (insertError) {
    if (insertError.code === "23505") return json({ error: "تاسو دا امتحان مخکې پیل کړی یا ورکړی دی؛ بیا یې نشئ پیلولی." }, 409);
    return json({ error: "د امتحان پیل ثبت نه شو: " + insertError.message }, 500);
  }

  return json({ success: true, started_at: startedAt, duration_minutes: exam.duration_minutes || 30 });
});
