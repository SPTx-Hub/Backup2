// contracts/scripts/addIssuer.cjs
const { ethers } = require("hardhat");

function getArg(flag, envKey) {
  const eq = process.argv.find(a => a.startsWith(flag + "="));
  if (eq) return eq.split("=")[1];
  const i = process.argv.indexOf(flag);
  if (i > -1) return process.argv[i + 1];
  return process.env[envKey];
}

async function main() {
  const contractAddr = getArg("--contract", "CONTRACT");
  const issuerAddr   = getArg("--issuer", "ISSUER");

  if (!contractAddr || !ethers.isAddress(contractAddr)) {
    throw new Error("ต้องระบุ --contract เป็นที่อยู่สัญญา (0x...)");
  }
  if (!issuerAddr || !ethers.isAddress(issuerAddr)) {
    throw new Error("ต้องระบุ --issuer เป็นที่อยู่กระเป๋า (0x...)");
  }

  const code = await ethers.provider.getCode(contractAddr);
  if (code === "0x") throw new Error(`ที่อยู่ ${contractAddr} ไม่มีโค้ดบนเครือข่ายนี้`);

  const c = await ethers.getContractAt("CertificateRegistry", contractAddr);
  console.log("Adding issuer:", issuerAddr, "on contract:", contractAddr);

  const tx = await c.addIssuer(issuerAddr);
  const rec = await tx.wait();
  console.log("✅ addIssuer success. Tx:", rec.hash);

  const ok = await c.isIssuer(issuerAddr);
  console.log("isIssuer?", ok);
}

main().catch((e) => { console.error(e); process.exit(1); });
