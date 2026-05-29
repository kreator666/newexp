const { run, network } = require("hardhat");

// ============================================================
// Sepolia deployed contract addresses
// ============================================================

const CONTRACTS = {
  IdentityRegistry: {
    address: "0x8c9c7c8D69026368C2d794DF713FCA42d3C837c7",
    constructorArguments: ["EIP8004Agent", "AGENT"],
  },
  ReputationRegistry: {
    address: "0x85d4b31AE6E8F54621019C8EDc1361E2AaA1874c",
    constructorArguments: [],
  },
  ValidationRegistry: {
    address: "0xf332cd36B0eE91E0BAC65fBb5fBf65b2F6945253",
    constructorArguments: [],
  },
};

async function main() {
  console.log("Network:", network.name);

  for (const [name, { address, constructorArguments }] of Object.entries(CONTRACTS)) {
    if (!address || address === "0x0000000000000000000000000000000000000000") {
      console.log(`\n⚠️  Skipping ${name}: address not set`);
      continue;
    }

    console.log(`\n🔍 Verifying ${name} at ${address} ...`);
    try {
      await run("verify:verify", {
        address,
        constructorArguments,
      });
      console.log(`✅ ${name} verified successfully`);
    } catch (err) {
      if (err.message.toLowerCase().includes("already verified")) {
        console.log(`ℹ️  ${name} is already verified`);
      } else {
        console.error(`❌ ${name} verification failed:`, err.message);
      }
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
