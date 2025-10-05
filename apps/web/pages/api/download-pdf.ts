import type { NextApiRequest, NextApiResponse } from 'next'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const cid = String(req.query.cid || '');
  if (!cid) return res.status(400).send('cid required');

  const gw = (process.env.NEXT_PUBLIC_IPFS_GATEWAY || 'https://w3s.link/ipfs/').replace(/\/$/, '');
  const url = `${gw}/${cid}`;

  const r = await fetch(url);
  if (!r.ok) return res.status(502).send(`gateway error: ${r.status}`);

  res.setHeader('Content-Type', r.headers.get('content-type') || 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="certificate.pdf"');

  const buf = Buffer.from(await r.arrayBuffer());
  res.send(buf);
}
