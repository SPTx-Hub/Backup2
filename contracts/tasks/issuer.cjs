// contracts/tasks/issuer.cjs
task("issuer:add", "Add issuer role")
  .addParam("contract", "Contract address")
  .addParam("issuer", "Issuer address")
  .setAction(async ({ contract, issuer }, hre) => {
    const { ethers } = hre;
    if ((await ethers.provider.getCode(contract)) === "0x") {
      throw new Error(`Address ${contract} has no code on this network`);
    }
    const c = await ethers.getContractAt("CertificateRegistry", contract);
    const tx = await c.addIssuer(issuer);
    const rec = await tx.wait();
    console.log("✅ addIssuer tx:", rec.hash);
    console.log("isIssuer?", await c.isIssuer(issuer));
  });

task("cert:revoke", "Revoke a certificate")
  .addParam("contract", "Contract address")
  .addParam("certid", "bytes32 certId (0x + 64 hex)")
  .addOptionalParam("reason", "Revoke reason", "revoked")
  .setAction(async ({ contract, certid, reason }, hre) => {
    const { ethers } = hre;
    if ((await ethers.provider.getCode(contract)) === "0x") {
      throw new Error(`Address ${contract} has no code on this network`);
    }
    if (!/^0x[0-9a-fA-F]{64}$/.test(certid)) {
      throw new Error("certid must be bytes32 (0x + 64 hex)");
    }
    const c = await ethers.getContractAt("CertificateRegistry", contract);
    const tx = await c.revoke(certid, reason);
    const rec = await tx.wait();
    console.log("✅ revoke tx:", rec.hash);
  });
