// contracts/scripts/issue-manual.cjs
const { ethers } = require("hardhat");

async function main(){
  const ADDR='0x0B6ad0255d9ea7dDF9f9a06cAb78f22AAbEa3035';
  const certId='0x21f7be3d10dbd061bbbf37f2a576f61b8b621a92cb09b616caa25fd74475b7a2';
  const fileHash='0x47dfee2706a02a92138d6ce5ed8c47c87f50b1dc8c0df26f8fb1556d84d3f085';
  const cid='QmdYSQjFBdnaf6yVPUcu7HKQ9RKFY3hZKKWS1ubUwqgrpk';

  const ABI=[
    'function issue(bytes32,bytes32,string)',
    'function isIssuer(address) view returns (bool)',
    'function isValid(bytes32,bytes32) view returns (bool)'
  ];

  const [signer]=await ethers.getSigners();
  const c=new ethers.Contract(ADDR,ABI,signer);

  try{ console.log('isIssuer =', await c.isIssuer(await signer.getAddress())); }catch{}
  try{ console.log('isValid  =', await c.isValid(certId,fileHash)); }catch{}

  await c.issue.staticCall(certId,fileHash,cid);

  const txReq=await c.issue.populateTransaction(certId,fileHash,cid);
  txReq.from=await signer.getAddress();
  const est=await ethers.provider.estimateGas(txReq);
  const gas=(est*120n)/100n;

  const tx=await c.issue(certId,fileHash,cid,{ gasLimit:gas });
  console.log('tx:', tx.hash);
  await tx.wait();
  console.log('✅ mined');
}

main().catch((e)=>{ console.error(e); process.exit(1); });
