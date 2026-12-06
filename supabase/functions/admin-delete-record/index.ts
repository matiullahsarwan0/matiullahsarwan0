import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  const json = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: cors });

  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return json({ error: "لومړی حساب ته ننوځئ." }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey =
    Deno.env.get("SERVICE_ROLE_KEY") ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
    (() => {
      try {
        const bundle = Deno.env.get("SUPABASE_SECRET_KEYS");
        return bundle ? JSON.parse(bundle).default ?? null : null;
      } catch {
        return null;
      }
    })();

  if (!url || !serviceKey) {
    return json({ error: "د سرور تنظیمات نیمګړي دي؛ SERVICE_ROLE_KEY وګورئ." }, 500);
  }

  const token = authHeader.slice(7);
  // Use the service key only as the server-side API key, while getUser()
  // validates the caller's actual access token. The secret never reaches the browser.
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authData, error: authError } = await admin.auth.getUser(token);
  if (authError || !authData.user) {
    return json({ error: "د ننوتلو ټوکن ناسم یا ختم شوی دی؛ له حسابه ووځئ او بیا ننوځئ." }, 401);
  }

  if (authData.user.id !== "1a046495-cac7-4be3-accb-9b8bbf8413ed") {
    return json({ error: "یوازې اصلي مدیر د حذف اجازه لري." }, 403);
  }

  const { data: roleRow, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (roleError) return json({ error: "د مدیر رول ونه لوستل شو: " + roleError.message }, 500);
  if (String(roleRow?.role ?? "").trim().toLowerCase() !== "admin") {
    return json({ error: "یوازې اصلي مدیر د حذف اجازه لري." }, 403);
  }

  let body: { type?: string; id?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "ناسم معلومات." }, 400);
  }

  const type = String(body.type || "");
  const id = String(body.id || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return json({ error: "ID ناسم دی." }, 400);
  }

  if (type === "student") {
    if (id === authData.user.id) return json({ error: "خپل مدیر حساب نشئ حذفولی." }, 400);

    const { data: targetRole, error: targetRoleError } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", id)
      .maybeSingle();

    if (targetRoleError) return json({ error: targetRoleError.message }, 500);
    if (!targetRole || String(targetRole.role).trim().toLowerCase() !== "student") {
      return json({ error: "دا شاګرد حساب ونه موندل شو." }, 404);
    }

    for (const table of ["attempts", "exam_sessions"]) {
      const { error } = await admin.from(table).delete().eq("student_id", id);
      if (error && error.code !== "42P01") {
        return json({ error: "د شاګرد اړوند معلومات حذف نه شول: " + error.message }, 500);
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(id);
    if (deleteError) return json({ error: "د شاګرد حساب حذف نه شو: " + deleteError.message }, 500);
    return json({ success: true });
  }

  if (type === "exam") {
    for (const table of ["attempts", "exam_sessions"]) {
      const { error } = await admin.from(table).delete().eq("exam_id", id);
      if (error && error.code !== "42P01") {
        return json({ error: "د امتحان اړوند معلومات حذف نه شول: " + error.message }, 500);
      }
    }

    const { data: exam, error: readError } = await admin
      .from("exams")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (readError) return json({ error: readError.message }, 500);
    if (!exam) return json({ error: "امتحان ونه موندل شو." }, 404);

    const { error: deleteError } = await admin.from("exams").delete().eq("id", id);
    if (deleteError) return json({ error: "امتحان حذف نه شو: " + deleteError.message }, 500);
    return json({ success: true });
  }

  return json({ error: "د حذف ډول ناسم دی." }, 400);
});
