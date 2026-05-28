const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EIP-8004 Registries", function () {
  let identity, reputation, validation;
  let owner, addr1, addr2, validator;

  beforeEach(async function () {
    [owner, addr1, addr2, validator] = await ethers.getSigners();

    const IdentityRegistry = await ethers.getContractFactory("IdentityRegistry");
    identity = await IdentityRegistry.deploy("EIP8004Agent", "AGENT");
    await identity.waitForDeployment();

    const ReputationRegistry = await ethers.getContractFactory("ReputationRegistry");
    reputation = await ReputationRegistry.deploy();
    await reputation.waitForDeployment();
    await reputation.initialize(await identity.getAddress());

    const ValidationRegistry = await ethers.getContractFactory("ValidationRegistry");
    validation = await ValidationRegistry.deploy();
    await validation.waitForDeployment();
    await validation.initialize(await identity.getAddress());
  });

  /*//////////////////////////////////////////////////////////////
                      IDENTITY REGISTRY
  //////////////////////////////////////////////////////////////*/

  describe("IdentityRegistry", function () {
    it("should register an agent with URI and metadata", async function () {
      const tx = await identity["register(string,(string,bytes)[])"]("ipfs://agent1", [
        { metadataKey: "category", metadataValue: ethers.toUtf8Bytes("ai") },
      ]);
      await tx.wait();

      expect(await identity.ownerOf(1)).to.equal(owner.address);
      expect(await identity.tokenURI(1)).to.equal("ipfs://agent1");
      expect(await identity.getMetadata(1, "category")).to.equal("0x6169");
      expect(await identity.getAgentWallet(1)).to.equal(owner.address);
    });

    it("should register an agent without URI", async function () {
      await identity["register()"]();
      expect(await identity.ownerOf(1)).to.equal(owner.address);
      expect(await identity.tokenURI(1)).to.equal("");
    });

    it("should update agent URI", async function () {
      await identity["register(string)"]("ipfs://old");
      await expect(identity.setAgentURI(1, "ipfs://new"))
        .to.emit(identity, "URIUpdated")
        .withArgs(1, "ipfs://new", owner.address);
      expect(await identity.tokenURI(1)).to.equal("ipfs://new");
    });

    it("should reject unauthorized URI update", async function () {
      await identity["register(string)"]("ipfs://old");
      await expect(identity.connect(addr1).setAgentURI(1, "ipfs://hack")).to.be.revertedWith(
        "Not authorized"
      );
    });

    it("should set agent wallet with valid EIP-712 signature", async function () {
      await identity["register(string)"]("ipfs://agent1");

      const domain = {
        name: "EIP8004Agent",
        version: "1",
        chainId: (await ethers.provider.getNetwork()).chainId,
        verifyingContract: await identity.getAddress(),
      };

      const types = {
        SetAgentWallet: [
          { name: "agentId", type: "uint256" },
          { name: "newWallet", type: "address" },
          { name: "deadline", type: "uint256" },
        ],
      };

      const deadline = Math.floor(Date.now() / 1000) + 3600;
      const signature = await addr1.signTypedData(domain, types, {
        agentId: 1,
        newWallet: addr1.address,
        deadline,
      });

      await expect(identity.setAgentWallet(1, addr1.address, deadline, signature))
        .to.emit(identity, "AgentWalletSet")
        .withArgs(1, addr1.address, owner.address);

      expect(await identity.getAgentWallet(1)).to.equal(addr1.address);
    });

    it("should clear agent wallet on transfer", async function () {
      await identity["register(string)"]("ipfs://agent1");
      await identity.transferFrom(owner.address, addr1.address, 1);
      expect(await identity.getAgentWallet(1)).to.equal(ethers.ZeroAddress);
      expect(await identity.ownerOf(1)).to.equal(addr1.address);
    });

    it("should allow unsetting agent wallet", async function () {
      await identity["register(string)"]("ipfs://agent1");
      await expect(identity.unsetAgentWallet(1))
        .to.emit(identity, "AgentWalletUnset")
        .withArgs(1, owner.address);
      expect(await identity.getAgentWallet(1)).to.equal(ethers.ZeroAddress);
    });

    it("should reject reserved metadata key", async function () {
      await identity["register(string)"]("ipfs://agent1");
      await expect(
        identity.setMetadata(1, "agentWallet", ethers.toUtf8Bytes("0x"))
      ).to.be.revertedWith("Reserved key");
    });
  });

  /*//////////////////////////////////////////////////////////////
                      REPUTATION REGISTRY
  //////////////////////////////////////////////////////////////*/

  describe("ReputationRegistry", function () {
    beforeEach(async function () {
      await identity["register(string)"]("ipfs://agent1");
    });

    it("should allow giving feedback", async function () {
      await expect(
        reputation
          .connect(addr1)
          .giveFeedback(1, 87, 0, "starred", "", "https://ep", "ipfs://fb", ethers.ZeroHash)
      )
        .to.emit(reputation, "NewFeedback")
        .withArgs(
          1,
          addr1.address,
          1n,
          87,
          0,
          "starred",
          "starred",
          "",
          "https://ep",
          "ipfs://fb",
          ethers.ZeroHash
        );

      const f = await reputation.readFeedback(1, addr1.address, 1);
      expect(f[0]).to.equal(87); // value
      expect(f[4]).to.equal(false); // isRevoked
    });

    it("should reject feedback from owner", async function () {
      await expect(
        reputation.giveFeedback(1, 50, 0, "starred", "", "", "", ethers.ZeroHash)
      ).to.be.revertedWith("Owner cannot feedback");
    });

    it("should revoke feedback", async function () {
      await reputation
        .connect(addr1)
        .giveFeedback(1, 87, 0, "starred", "", "", "", ethers.ZeroHash);
      await expect(reputation.connect(addr1).revokeFeedback(1, 1))
        .to.emit(reputation, "FeedbackRevoked")
        .withArgs(1, addr1.address, 1);
      const f = await reputation.readFeedback(1, addr1.address, 1);
      expect(f[4]).to.equal(true);
    });

    it("should append response", async function () {
      await reputation
        .connect(addr1)
        .giveFeedback(1, 87, 0, "starred", "", "", "", ethers.ZeroHash);
      await expect(
        reputation
          .connect(addr2)
          .appendResponse(1, addr1.address, 1, "ipfs://resp", ethers.ZeroHash)
      )
        .to.emit(reputation, "ResponseAppended")
        .withArgs(1, addr1.address, 1, addr2.address, "ipfs://resp", ethers.ZeroHash);
    });

    it("should compute summary correctly", async function () {
      await reputation
        .connect(addr1)
        .giveFeedback(1, 80, 0, "starred", "", "", "", ethers.ZeroHash);
      await reputation
        .connect(addr2)
        .giveFeedback(1, 90, 0, "starred", "", "", "", ethers.ZeroHash);

      const summary = await reputation.getSummary(1, [addr1.address, addr2.address], "starred", "");
      expect(summary[0]).to.equal(2n); // count
      expect(summary[1]).to.equal(170); // summaryValue
    });

    it("should read all feedback with filters", async function () {
      await reputation
        .connect(addr1)
        .giveFeedback(1, 80, 0, "starred", "", "", "", ethers.ZeroHash);
      await reputation
        .connect(addr2)
        .giveFeedback(1, 90, 0, "uptime", "", "", "", ethers.ZeroHash);

      const all = await reputation.readAllFeedback(1, [], "", "", true);
      expect(all[0].length).to.equal(2); // clients

      const filtered = await reputation.readAllFeedback(1, [], "starred", "", false);
      expect(filtered[0].length).to.equal(1); // one client
      expect(filtered[2][0]).to.equal(80); // value
    });
  });

  /*//////////////////////////////////////////////////////////////
                      VALIDATION REGISTRY
  //////////////////////////////////////////////////////////////*/

  describe("ValidationRegistry", function () {
    beforeEach(async function () {
      await identity["register(string)"]("ipfs://agent1");
    });

    it("should create validation request", async function () {
      const reqHash = ethers.keccak256(ethers.toUtf8Bytes("request1"));
      await expect(validation.validationRequest(validator.address, 1, "ipfs://req", reqHash))
        .to.emit(validation, "ValidationRequest")
        .withArgs(validator.address, 1, "ipfs://req", reqHash);

      const status = await validation.getValidationStatus(reqHash);
      expect(status[0]).to.equal(validator.address);
      expect(status[2]).to.equal(255); // uninitialized response
    });

    it("should reject duplicate request hash", async function () {
      const reqHash = ethers.keccak256(ethers.toUtf8Bytes("request1"));
      await validation.validationRequest(validator.address, 1, "ipfs://req", reqHash);
      await expect(
        validation.validationRequest(validator.address, 1, "ipfs://req2", reqHash)
      ).to.be.revertedWith("Request exists");
    });

    it("should allow validator to respond", async function () {
      const reqHash = ethers.keccak256(ethers.toUtf8Bytes("request1"));
      await validation.validationRequest(validator.address, 1, "ipfs://req", reqHash);

      await expect(
        validation
          .connect(validator)
          .validationResponse(reqHash, 100, "ipfs://proof", ethers.ZeroHash, "final")
      )
        .to.emit(validation, "ValidationResponse")
        .withArgs(validator.address, 1, reqHash, 100, "ipfs://proof", ethers.ZeroHash, "final");

      const status = await validation.getValidationStatus(reqHash);
      expect(status[2]).to.equal(100);
      expect(status[4]).to.equal("final");
    });

    it("should reject response from non-validator", async function () {
      const reqHash = ethers.keccak256(ethers.toUtf8Bytes("request1"));
      await validation.validationRequest(validator.address, 1, "ipfs://req", reqHash);
      await expect(
        validation.validationResponse(reqHash, 100, "", ethers.ZeroHash, "")
      ).to.be.revertedWith("Not validator");
    });

    it("should compute validation summary", async function () {
      const req1 = ethers.keccak256(ethers.toUtf8Bytes("r1"));
      const req2 = ethers.keccak256(ethers.toUtf8Bytes("r2"));
      await validation.validationRequest(validator.address, 1, "ipfs://r1", req1);
      await validation.validationRequest(validator.address, 1, "ipfs://r2", req2);
      await validation.connect(validator).validationResponse(req1, 80, "", ethers.ZeroHash, "");
      await validation.connect(validator).validationResponse(req2, 100, "", ethers.ZeroHash, "");

      const summary = await validation.getSummary(1, [], "");
      expect(summary[0]).to.equal(2n); // count
      expect(summary[1]).to.equal(90); // averageResponse
    });

    it("should list agent validations", async function () {
      const req1 = ethers.keccak256(ethers.toUtf8Bytes("r1"));
      await validation.validationRequest(validator.address, 1, "ipfs://r1", req1);
      const list = await validation.getAgentValidations(1);
      expect(list.length).to.equal(1);
      expect(list[0]).to.equal(req1);
    });
  });
});
