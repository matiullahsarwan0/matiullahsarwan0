// Supabase Edge Function: admin-create-student
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return Response.json({ error: "ورود ته اړتیا ده." }, { status: 401, headers: cors });
  const url = Deno.env.get("SUPABASE_URL"); const anonKey = Deno.env.get("SUPABASE_ANON_KEY"); const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) return Response.json({ error: "د سرور تنظیمات نیمګړې دي." }, { status: 500, headers: cors });
  const token = authHeader.slice(7);
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: "Bearer " + token } } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return Response.json({ error: "ناسمه ناسته؛ بیا ننوځئ." }, { status: 401, headers: cors });
  const adminClient = createClient(url, serviceKey);
  const { data: roleRow, error: roleError } = await adminClient.from("user_roles").select("role").eq("user_id", userData.user.id).maybeSingle();
  if (roleError || roleRow?.role !== "admin") return Response.json({ error: "یوازې مدیر شاګرد جوړولی شي." }, { status: 403, headers: cors });
  let body; try { body = await req.json(); } catch { return Response.json({ error: "ناسم معلومات." }, { status: 400, headers: cors }); }
  const full_name = String(body.full_name || "").trim(); const email = String(body.email || "").trim().toLowerCase(); const password = String(body.password || "");
  if (!full_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) return Response.json({ error: "نوم، سم ایمیل او لږ تر لږه ۸ توري پاسورډ اړین دي." }, { status: 400, headers: cors });
  const { data, error } = await adminClient.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } });
  if (error) return Response.json({ error: error.message }, { status: 400, headers: cors });
  return Response.json({ success: true, user_id: data.user.id }, { headers: cors });
});
