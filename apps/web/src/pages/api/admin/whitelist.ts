import type { NextApiRequest, NextApiResponse } from "next";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "../../../server/authz";
import { rateLimit } from "../../../server/rateLimit";
import { audit } from "../../../server/audit";

const prisma = new PrismaClient();
const schema = z.object({
  institutionId: z.string(),
  wallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  active: z.boolean().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ip = (req.headers["x-forwarded-for"] as string) ?? req.socket.remoteAddress ?? "";
  const rl = rateLimit(String(ip));
  if (!rl.ok) return res.status(429).json({ message: "Too Many Requests", retryAfter: rl.retryAfter });

  if (req.method === "GET") {
    await requireAdmin(req, res);
    const list = await prisma.whitelist.findMany({ include: { institution: true } });
    return res.json(list);
  }

  if (req.method === "POST") {
    await requireAdmin(req, res);
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json(parsed.error.format());
    const { institutionId, wallet, active = true } = parsed.data;

    const wl = await prisma.whitelist.upsert({
      where: { wallet },
      update: { institutionId, active },
      create: { institutionId, wallet, active },
    });

    await audit(req, { action: "WHITELIST_UPSERT", target: wl.id, meta: { wallet, active, institutionId } });
    return res.json(wl);
  }

  res.status(405).end();
}
