// contracts/scripts/revoke.cjs
const { ethers } = require("hardhat");

function getArg(flag, envKey) {
  const eq = process.argv.find(a => a.startsWith(flag + "="));
  if (eq) return eq.split("=")[1];
  const i = process.argv.indexOf(flag);
  if (i > -1) return process.argv[i + 1];
  return process.env[envKey];
}

function isBytes32(hex) {
  return /^0x[0-9a-fA-F]{64}$/.test(hex || "");
}

async function main() {
  const contractAddr = getArg("--contract", "CONTRACT");
  const certId       = getArg("--certid", "CERTID");
  const reason       = getArg("--reason", "REASON") || "revoked";

  if (!contractAddr || !ethers.isAddress(contractAddr)) {
    throw new Error("ต้องระบุ --contract เป็นที่อยู่สัญญา (0x...)");
  }
  if (!isBytes32(certId)) {
    throw new Error("ต้องระบุ --certid เป็น bytes32 (0x ตามด้วย 64 เฮกซ)");
  }

  const code = await ethers.provider.getCode(contractAddr);
  if (code === "0x") throw new Error(`ที่อยู่ ${contractAddr} ไม่มีโค้ดบนเครือข่ายนี้`);

  const c = await ethers.getContractAt("CertificateRegistry", contractAddr);
  console.log("Revoking certId:", certId, "on contract:", contractAddr, "reason:", reason);

  const tx = await c.revoke(certId, reason);
  const rec = await tx.wait();
  console.log("✅ revoke success. Tx:", rec.hash);
}

main().catch((e) => { console.error(e); process.exit(1); });
