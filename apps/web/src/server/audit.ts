import { PrismaClient } from "@prisma/client";
import type { NextApiRequest } from "next";

const prisma = new PrismaClient();

export async function audit(req: NextApiRequest, data: { action: string; target?: string; meta?: any }) {
  const actorId = (req as any).userId ?? null;
  const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0] ?? req.socket.remoteAddress ?? "";
  await prisma.audit.create({
    data: {
      actorId,
      action: data.action,
      target: data.target ?? null,
      meta: data.meta ? JSON.stringify(data.meta) : null,
      ip
    }
  });
}
