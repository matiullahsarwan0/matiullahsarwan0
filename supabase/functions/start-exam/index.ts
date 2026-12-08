import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://sarwanacademy.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function getKey(name: string, bundleName: string): string | null {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  try { const bundle = Deno.env.get(bundleName); if (bundle) return JSON.parse(bundle).default ?? null; } catch {}
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "لومړی حساب ته ننوځئ." }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const secretKey = getKey("SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !secretKey) return json({ error: "د سرور تنظیمات نیمګړي دي؛ SERVICE_ROLE_KEY وګورئ." }, 500);
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await admin.auth.getUser(authHeader.slice(7));
  if (authError || !authData.user) return json({ error: "د ننوتلو ناسته ختمه شوې؛ بیا ننوځئ." }, 401);
  const { data: roleRow, error: roleError } = await admin.from("user_roles").select("role").eq("user_id", authData.user.id).maybeSingle();
  if (roleError) return json({ error: "د شاګرد د حساب رول ونه لوستل شو: " + roleError.message }, 500);
  if (String(roleRow?.role ?? "").trim().toLowerCase() !== "student") return json({ error: "یوازې شاګرد امتحان پیلولی شي." }, 403);
  let body: { exam_id?: string };
  try { body = await req.json(); } catch { return json({ error: "د غوښتنې معلومات ناسم دي." }, 400); }
  const examId = String(body.exam_id ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(examId)) return json({ error: "د امتحان پېژندنه ناسمه ده." }, 400);

  const { data: assignment, error: assignmentError } = await admin.from("exam_assignments").select("exam_id")
    .eq("exam_id", examId).eq("student_id", authData.user.id).maybeSingle();
  if (assignmentError) return json({ error: "د امتحان د شاګردانو ټاکنه ونه لوستل شوه: " + assignmentError.message }, 500);
  if (!assignment) return json({ error: "دا امتحان ستاسې لپاره نه دی ټاکل شوی." }, 403);

  const { data: exam, error: examError } = await admin.from("exams")
    .select("id,duration_minutes,scheduled_at").eq("id", examId).maybeSingle();
  if (examError) return json({ error: "د امتحان معلومات ونه لوستل شول: " + examError.message }, 500);
  if (!exam) return json({ error: "امتحان ونه موندل شو." }, 404);
  if (exam.scheduled_at && Date.now() < new Date(exam.scheduled_at).getTime()) return json({ error: "د امتحان ټاکلی وخت لا نه دی رسېدلی." }, 403);

  const { data: questions, error: questionsError } = await admin.from("questions")
    .select("id,question_text,options,marks").eq("exam_id", examId);
  if (questionsError) return json({ error: "د امتحان پوښتنې ونه لوستل شوې: " + questionsError.message }, 500);
  if (!questions?.length) return json({ error: "په دې امتحان کې پوښتنې نشته." }, 404);

  const { data: previous, error: previousError } = await admin.from("exam_sessions")
    .select("id,started_at,submitted_at,livekit_room").eq("exam_id", examId).eq("student_id", authData.user.id).maybeSingle();
  if (previousError) return json({ error: "د امتحان پخوانی حالت ونه لوستل شو: " + previousError.message }, 500);
  if (previous?.submitted_at) return json({ error: "تاسو دا امتحان مخکې سپارلی دی؛ بیا یې نشئ پیلولی." }, 409);
  const startedAt = previous?.started_at ?? new Date().toISOString();
  const sessionId = previous?.id ?? crypto.randomUUID();
  const roomName = previous?.livekit_room || ("sarwan-" + sessionId);
  if (!previous) {
    const { error: insertError } = await admin.from("exam_sessions").insert({
      id: sessionId, exam_id: examId, student_id: authData.user.id,
      started_at: startedAt, livekit_room: roomName, status: "active"
    });
    if (insertError) {
      if (insertError.code === "23505") return json({ error: "د امتحان ناسته مخکې ثبت شوې؛ پاڼه تازه کړئ او بیا هڅه وکړئ." }, 409);
      return json({ error: "د امتحان پیل ثبت نه شو: " + insertError.message }, 500);
    }
  } else if (!previous.livekit_room) {
    const { error: roomUpdateError } = await admin.from("exam_sessions")
      .update({ livekit_room: roomName, status: "active" }).eq("id", sessionId);
    if (roomUpdateError) return json({ error: "د ژوندۍ کمرې خونه جوړه نه شوه: " + roomUpdateError.message }, 500);
  }
  const remainingMs = new Date(startedAt).getTime() + (Number(exam.duration_minutes) || 30) * 60000 - Date.now();
  if (remainingMs <= 0) return json({ error: "د امتحان وخت پای ته رسېدلی دی." }, 409);
  return json({ success: true, started_at: startedAt, duration_minutes: exam.duration_minutes || 30, questions, resumed: !!previous, room_name: roomName });
});
