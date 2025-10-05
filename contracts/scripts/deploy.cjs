// contracts/scripts/deploy.cjs
const { ethers } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const Contract = await ethers.getContractFactory("CertificateRegistry");
  const contract = await Contract.deploy(deployer.address);
  await contract.waitForDeployment();

  console.log("CertificateRegistry deployed to:", await contract.getAddress());
}
main().catch((e) => { console.error(e); process.exit(1); });
