import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export type AuthUser = {
  id: string;
  email?: string;
};

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}

export function v1AuthRequired(): boolean {
  if (process.env.DEVREFRACT_API_AUTH === "off") return false;
  if (process.env.DEVREFRACT_API_AUTH === "on") return true;
  if (process.env.NODE_ENV === "test") return false;
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

export async function verifySupabaseAccessToken(
  token: string,
): Promise<AuthUser | null> {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey || !token) return null;
  const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      apikey: anonKey,
    },
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string; email?: string };
  if (!user.id) return null;
  return { id: user.id, email: user.email };
}

function bearerToken(req: FastifyRequest): string {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return "";
  return header.slice("Bearer ".length).trim();
}

export async function registerV1Auth(app: FastifyInstance): Promise<void> {
  app.addHook("onRequest", async (req: FastifyRequest, reply: FastifyReply) => {
    const path = req.url.split("?")[0] ?? "";
    if (!path.startsWith("/v1")) return;
    if (req.method === "OPTIONS") return;
    if (!v1AuthRequired()) return;

    const user = await verifySupabaseAccessToken(bearerToken(req));
    if (!user) {
      return reply.code(401).send({ error: "unauthorized" });
    }
    req.authUser = user;
  });
}
