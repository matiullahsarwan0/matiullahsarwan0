// Supabase Edge Function: admin-create-student
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "https://sarwanacademy.github.io", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };

function getKey(name: string, bundleName: string): string | null {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  try { const bundle = Deno.env.get(bundleName); if (bundle) return JSON.parse(bundle).default ?? null; } catch {}
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return Response.json({ error: "لومړی حساب ته ننوځئ." }, { status: 401, headers: cors });

  const url = Deno.env.get("SUPABASE_URL");
  const secretKey = getKey("SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !secretKey) return Response.json({ error: "د سرور تنظیمات نیمګړي دي؛ SERVICE_ROLE_KEY وګورئ." }, { status: 500, headers: cors });

  const token = authHeader.slice(7);
  const adminClient = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await adminClient.auth.getUser(token);
  if (userError || !userData.user) return Response.json({ error: "ناسمه یا ختمه شوې ناسته؛ بیا ننوځئ." }, { status: 401, headers: cors });
  const { data: roleRow, error: roleError } = await adminClient.from("user_roles").select("role").eq("user_id", userData.user.id).maybeSingle();
  if (roleError || roleRow?.role !== "admin") return Response.json({ error: "یوازې مدیر شاګرد جوړولی شي." }, { status: 403, headers: cors });

  let body: { student_code?: string; full_name?: string; father_name?: string; email?: string; password?: string };
  try { body = await req.json(); } catch { return Response.json({ error: "ناسم معلومات." }, { status: 400, headers: cors }); }
  const student_code = String(body.student_code || "").trim();
  const full_name = String(body.full_name || "").trim();
  const father_name = String(body.father_name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!student_code || !full_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) return Response.json({ error: "د شاګرد ID، نوم، د پلار نوم، سم ایمیل او لږ تر لږه ۸ توري پاسورډ اړین دي." }, { status: 400, headers: cors });
  const { data: duplicate, error: duplicateError } = await adminClient.from("profiles").select("id").eq("student_code", student_code).maybeSingle();
  if (duplicateError) return Response.json({ error: "د شاګرد ID د تکرار کتنه ناکامه شوه: " + duplicateError.message }, { status: 500, headers: cors });
  if (duplicate) return Response.json({ error: "دا د شاګرد ID مخکې کارول شوی؛ بل ID ولیکئ." }, { status: 409, headers: cors });

  const { data, error } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
  if (error) return Response.json({ error: error.message }, { status: 400, headers: cors });
  const { error: profileError } = await adminClient.from("profiles").update({ student_code, father_name }).eq("id", data.user.id);
  if (profileError) {
    await adminClient.auth.admin.deleteUser(data.user.id);
    if (profileError.code === "23505") return Response.json({ error: "دا د شاګرد ID مخکې کارول شوی؛ بل ID ولیکئ." }, { status: 409, headers: cors });
    return Response.json({ error: "شاګرد جوړ نه شو؛ د ID ثبت ناکام شو: " + profileError.message }, { status: 500, headers: cors });
  }
  return Response.json({ success: true, user_id: data.user.id, student_code }, { headers: cors });
});
