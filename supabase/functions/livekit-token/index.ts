import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AccessToken } from "npm:livekit-server-sdk";

const corsHeaders = {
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
  } catch {
    return null;
  }
}

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Login required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = getSecretKey();
  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
  const livekitUrl = Deno.env.get("LIVEKIT_URL");
  if (!supabaseUrl || !serviceKey || !apiKey || !apiSecret || !livekitUrl) {
    return json({ error: "Server configuration is incomplete" }, 500);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const accessToken = authHeader.slice(7);
  const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
  if (authError || !authData.user) return json({ error: "Invalid or expired session" }, 401);

  const { data: roleRow, error: roleError } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (roleError) return json({ error: "Could not verify account role" }, 500);
  const role = String(roleRow?.role ?? "").trim().toLowerCase();
  if (role !== "student" && role !== "admin") return json({ error: "Access denied" }, 403);

  let body: { roomName?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  const roomName = String(body.roomName ?? "").trim();
  if (!roomName || roomName.length > 128) return json({ error: "Invalid room name" }, 400);

  // A room is valid only when it is attached to an exam session created by start-exam.
  const { data: sessions, error: sessionError } = await admin
    .from("exam_sessions")
    .select("id,student_id,submitted_at")
    .eq("livekit_room", roomName)
    .limit(100);
  if (sessionError) return json({ error: "Could not verify exam room" }, 500);
  if (!sessions?.length) return json({ error: "Exam room not found" }, 404);

  if (role === "student") {
    const ownActiveSession = sessions.some(
      (session) => session.student_id === authData.user.id && !session.submitted_at,
    );
    if (!ownActiveSession) return json({ error: "This room is not assigned to your active exam session" }, 403);
  }

  const token = new AccessToken(apiKey, apiSecret, {
    identity: authData.user.id,
    ttl: "10m",
  });
  token.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: role === "student",
    canSubscribe: true,
  });

  return json({ token: await token.toJwt(), serverUrl: livekitUrl });
});
