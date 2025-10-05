import type { NextApiRequest, NextApiResponse } from "next";
import { PrismaClient, InstStatus } from "@prisma/client";
import { requireAdmin } from "../../../../../server/authz";
import { audit } from "../../../../../server/audit";

const prisma = new PrismaClient();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();
  await requireAdmin(req, res);

  const { id } = req.query as { id: string };
  const inst = await prisma.institution.update({ where: { id }, data: { status: InstStatus.APPROVED } });
  await audit(req, { action: "APPROVE_INSTITUTION", target: id });
  res.json(inst);
}
