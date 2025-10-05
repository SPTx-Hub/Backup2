#!/usr/bin/env node
import crypto from "crypto";
import yargs from "yargs";
import { hideBin } from "yargs/helpers";

/**
 * แปลง UUID (v4) ➜ bytes32 certId โดย keccak256(uuid without dashes)
 */
const argv = yargs(hideBin(process.argv))
  .usage("$0 <uuid>")
  .demandCommand(1)
  .argv;

const uuid = argv._[0].toString().toLowerCase().replace(/-/g, "");
const hex = Buffer.from(uuid, "hex");
const keccak = crypto.createHash("keccak256");
keccak.update(hex);
const certId = "0x" + keccak.digest("hex");
console.log(certId);
