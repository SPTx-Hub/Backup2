// contracts/hardhat.config.cjs
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });  // ✅ โหลดจาก root
require("@nomicfoundation/hardhat-toolbox");
require("./tasks/issuer.cjs");


const { RPC_URL, PRIVATE_KEY } = process.env;

module.exports = {
  solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 } } },
  networks: {
    amoy: {
      url: RPC_URL || "https://rpc-amoy.polygon.technology", // ✅ ใส่ default กันพลาด
      accounts: PRIVATE_KEY ? [PRIVATE_KEY] : []
    }
  }
};
