import type { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../utils/authOptions";

export async function requireAdmin(req: NextApiRequest, res: NextApiResponse) {
  const session = await getServerSession(req, res, authOptions);
  if (!session || (session as any).role !== "ADMIN") {
    res.status(403).json({ message: "Forbidden" });
    throw new Error("Forbidden");
  }
  (req as any).userEmail = session.user?.email;
}
