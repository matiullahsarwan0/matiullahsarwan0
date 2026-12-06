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
  } catch { /* invalid bundle handled below */ }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "لومړی حساب ته ننوځئ." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = getKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
  const secretKey = getKey("SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS")
    ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !publishableKey || !secretKey) {
    return json({ error: "د سرور API تنظیمات نیمګړي دي؛ د Supabase Secrets تنظیمات وګورئ." }, 500);
  }

  const token = authHeader.slice(7);
  const userClient = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: "Bearer " + token } },
  });
  const { data: authData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "د ننوتلو ناسته ختمه شوې؛ بیا ننوځئ." }, 401);

  const admin = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: roleRow, error: roleError } = await admin
    .from("user_roles").select("role").eq("user_id", authData.user.id).maybeSingle();
  if (roleError || roleRow?.role !== "student") return json({ error: "یوازې زده‌کوونکی امتحان سپارلی شي." }, 403);

  let body: { exam_id?: string; answers?: Record<string, unknown> };
  try { body = await req.json(); } catch { return json({ error: "د غوښتنې معلومات ناسم دي." }, 400); }
  const examId = String(body.exam_id ?? "");
  const answers = body.answers;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(examId)
      || !answers || typeof answers !== "object" || Array.isArray(answers)) {
    return json({ error: "د امتحان یا ځوابونو معلومات ناسم دي." }, 400);
  }

  // Reject a second attempt. The unique database index below is the final race-safe protection.
  const { data: previousAttempt, error: previousError } = await admin
    .from("attempts").select("id").eq("exam_id", examId)
    .eq("student_id", authData.user.id).maybeSingle();
  if (previousError) return json({ error: "د پخواني امتحان حالت ونه لوستل شو." }, 500);
  if (previousAttempt) return json({ error: "تاسو دا امتحان مخکې ورکړی دی؛ بیا یې نشئ ورکولی." }, 409);

  const { data: session, error: sessionError } = await admin
    .from("exam_sessions").select("started_at,submitted_at")
    .eq("exam_id", examId).eq("student_id", authData.user.id).maybeSingle();
  if (sessionError) return json({ error: "د امتحان د پیل معلومات ونه لوستل شول." }, 500);
  if (!session) return json({ error: "امتحان د سیستم له لارې نه دی پیل شوی؛ بېرته امتحانونو ته لاړ شئ." }, 409);
  if (session.submitted_at) return json({ error: "دا امتحان مخکې سپارل شوی دی." }, 409);

  const { data: exam, error: examError } = await admin
    .from("exams").select("duration_minutes").eq("id", examId).maybeSingle();
  if (examError || !exam) return json({ error: "د امتحان موده ونه لوستل شوه." }, 500);
  const startedAtMs = new Date(session.started_at).getTime();
  const deadlineMs = startedAtMs + (Number(exam.duration_minutes) || 30) * 60_000;
  if (!Number.isFinite(startedAtMs) || Date.now() > deadlineMs + 30_000) {
    return json({ error: "د امتحان وخت پای ته رسېدلی؛ ځوابونه نور نه منل کېږي." }, 409);
  }

  const { data: questions, error: qError } = await admin
    .from("questions").select("id").eq("exam_id", examId);
  if (qError) return json({ error: "د امتحان پوښتنې ونه لوستل شوې." }, 500);
  if (!questions?.length) return json({ error: "په دې امتحان کې پوښتنې نشته." }, 404);

  const ids = questions.map(q => q.id);
  const submittedIds = Object.keys(answers);
  if (submittedIds.some(id => !ids.includes(id))) {
    return json({ error: "په ځوابونو کې د بل امتحان پوښتنه شامله ده." }, 400);
  }

  const { data: keys, error: keyError } = await admin
    .from("question_answers").select("question_id,correct_index").in("question_id", ids);
  if (keyError || !keys || keys.length !== questions.length) {
    return json({ error: "د ځوابونو د سمون معلومات نیمګړي دي؛ له مدیر سره اړیکه ونیسئ." }, 500);
  }

  let score = 0;
  for (const key of keys) {
    const submitted = answers[key.question_id];
    if (Number.isInteger(submitted) && submitted === key.correct_index) score++;
  }

  const { error: saveError } = await admin.from("attempts").insert({
    exam_id: examId,
    student_id: authData.user.id,
    score,
    total: questions.length,
    answers,
  });
  if (saveError) {
    if (saveError.code === "23505") {
      return json({ error: "تاسو دا امتحان مخکې ورکړی دی؛ بیا یې نشئ ورکولی." }, 409);
    }
    return json({ error: "نمرې خوندي نه شوې: " + saveError.message }, 500);
  }

  const { error: sessionUpdateError } = await admin.from("exam_sessions")
    .update({ submitted_at: new Date().toISOString() })
    .eq("exam_id", examId).eq("student_id", authData.user.id);
  if (sessionUpdateError) return json({ error: "نمرې ثبت شوې، خو د امتحان حالت تازه نه شو؛ له مدیر سره اړیکه ونیسئ." }, 500);

  return json({ success: true, score, total: questions.length });
});
