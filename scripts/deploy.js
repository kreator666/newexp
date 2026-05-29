const { ethers, network } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Network:", network.name, "ChainId:", network.config.chainId);

  // 1. Deploy IdentityRegistry
  const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
  const identity = await IdentityRegistry.deploy("EIP8004Agent", "AGENT");
  await identity.waitForDeployment();
  const identityAddress = await identity.getAddress();
  console.log("IdentityRegistry deployed to:", identityAddress);

  // 2. Deploy ReputationRegistry
  const ReputationRegistry = await ethers.getContractFactory("ReputationRegistry");
  const reputation = await ReputationRegistry.deploy();
  await reputation.waitForDeployment();
  const reputationAddress = await reputation.getAddress();
  console.log("ReputationRegistry deployed to:", reputationAddress);

  // 3. Initialize ReputationRegistry
  await (await reputation.initialize(identityAddress)).wait();
  console.log("ReputationRegistry initialized with IdentityRegistry");

  // 4. Deploy ValidationRegistry
  const ValidationRegistry = await ethers.getContractFactory("ValidationRegistry");
  const validation = await ValidationRegistry.deploy();
  await validation.waitForDeployment();
  const validationAddress = await validation.getAddress();
  console.log("ValidationRegistry deployed to:", validationAddress);

  // 5. Initialize ValidationRegistry
  await (await validation.initialize(identityAddress)).wait();
  console.log("ValidationRegistry initialized with IdentityRegistry");

  console.log("\n=== Deployment Summary ===");
  console.log("Network:          ", network.name);
  console.log("Deployer:         ", deployer.address);
  console.log("IdentityRegistry: ", identityAddress);
  console.log("ReputationRegistry:", reputationAddress);
  console.log("ValidationRegistry:", validationAddress);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
