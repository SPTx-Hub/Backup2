import type { NextApiRequest, NextApiResponse } from "next";
import { PrismaClient, InstStatus } from "@prisma/client";
import { requireAdmin } from "../../../../server/authz";
import { rateLimit } from "../../../../server/rateLimit";
import { audit } from "../../../../server/audit";

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ip = (req.headers["x-forwarded-for"] as string) ?? req.socket.remoteAddress ?? "";
  const rl = rateLimit(String(ip));
  if (!rl.ok) return res.status(429).json({ message: "Too Many Requests", retryAfter: rl.retryAfter });

  if (req.method === "GET") {
    await requireAdmin(req, res);
    const items = await prisma.institution.findMany({ orderBy: { createdAt: "desc" }, include: { owner: true } });
    return res.json(items);
  }

  if (req.method === "POST") {
    const { name, ownerEmail } = req.body as { name?: string; ownerEmail?: string };
    if (!name || !ownerEmail) return res.status(400).json({ message: "name, ownerEmail required" });

    const owner = await prisma.user.findUnique({ where: { email: ownerEmail } });
    if (!owner) return res.status(404).json({ message: "owner not found" });

    const inst = await prisma.institution.create({
      data: { name, ownerId: owner.id, status: InstStatus.PENDING }
    });

    await audit(req, { action: "INSTITUTION_CREATE", target: inst.id, meta: { name, ownerEmail } });
    return res.status(201).json(inst);
  }

  res.status(405).end();
}
