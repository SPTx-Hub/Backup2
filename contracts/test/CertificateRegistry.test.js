import { expect } from "chai";
import { ethers } from "hardhat";

describe("CertificateRegistry", function () {
  it("issue and revoke flow", async function () {
    const [owner, issuer, stranger] = await ethers.getSigners();
    const Contract = await ethers.getContractFactory("CertificateRegistry");
    const contract = await Contract.deploy(owner.address);

    await contract.connect(owner).addIssuer(issuer.address);

    const certId = ethers.id("demo-cert-1");
    const fileHash = ethers.keccak256(ethers.toUtf8Bytes("file-content"));
    const cid = "bafybeigdyr...";
    await expect(contract.connect(issuer).issue(certId, fileHash, cid))
      .to.emit(contract, "Issued");

    const res = await contract.get(certId);
    expect(res.issuer).to.equal(issuer.address);

    await expect(contract.connect(stranger).revoke(certId, "nope"))
      .to.be.revertedWith("NO_PERMISSION");

    await expect(contract.connect(owner).revoke(certId, "fraud"))
      .to.emit(contract, "Revoked");
  });
});
