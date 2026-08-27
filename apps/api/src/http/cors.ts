import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

const DEFAULT_ORIGINS = [
  "https://app.devrefract.com",
  "https://devrefract.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

export function allowedCorsOrigins(): Set<string> {
  const extra = (process.env.WEB_APP_BASE_URL ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return new Set([...DEFAULT_ORIGINS, ...extra]);
}

function applyCors(req: FastifyRequest, reply: FastifyReply): boolean {
  const origin = req.headers.origin;
  if (!origin || !allowedCorsOrigins().has(origin)) return false;
  reply.header("Access-Control-Allow-Origin", origin);
  reply.header("Vary", "Origin");
  reply.header("Access-Control-Allow-Credentials", "true");
  reply.header(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type",
  );
  reply.header("Access-Control-Allow-Methods", "GET,POST,PATCH,OPTIONS");
  return true;
}

export async function registerCors(app: FastifyInstance): Promise<void> {
  app.addHook("onRequest", async (req, reply) => {
    applyCors(req, reply);
    if (req.method === "OPTIONS") {
      return reply.code(204).send();
    }
  });
}
