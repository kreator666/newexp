import {
  BigInt,
  Bytes,
  Address,
  BigDecimal,
  ethereum,
} from "@graphprotocol/graph-ts";
import {
  Registered,
  URIUpdated,
  MetadataSet,
  AgentWalletSet,
  AgentWalletUnset,
  Transfer,
} from "../generated/IdentityRegistry/IdentityRegistry";
import {
  NewFeedback,
  FeedbackRevoked,
} from "../generated/ReputationRegistry/ReputationRegistry";
import {
  ValidationRequest,
  ValidationResponse,
} from "../generated/ValidationRegistry/ValidationRegistry";
import { Agent, MetadataEntry, Feedback, Validation } from "../generated/schema";

function getAgentId(agentId: BigInt): string {
  return agentId.toString();
}

function getOrCreateAgent(agentId: BigInt): Agent {
  let id = getAgentId(agentId);
  let agent = Agent.load(id);
  if (agent == null) {
    agent = new Agent(id);
    agent.agentId = agentId;
    agent.owner = Bytes.fromHexString("0x0000000000000000000000000000000000000000") as Bytes;
    agent.uri = "";
    agent.active = true;
    agent.createdAt = BigInt.zero();
    agent.updatedAt = BigInt.zero();
    agent.feedbackCount = BigInt.zero();
    agent.validationCount = BigInt.zero();
  }
  return agent as Agent;
}

// ===== IdentityRegistry =====

export function handleRegistered(event: Registered): void {
  let agent = getOrCreateAgent(event.params.agentId);
  agent.owner = event.params.owner as Bytes;
  agent.uri = event.params.agentURI;
  agent.createdAt = event.block.timestamp;
  agent.updatedAt = event.block.timestamp;
  agent.save();
}

export function handleURIUpdated(event: URIUpdated): void {
  let agent = getOrCreateAgent(event.params.agentId);
  agent.uri = event.params.newURI;
  agent.updatedAt = event.block.timestamp;
  agent.save();
}

export function handleMetadataSet(event: MetadataSet): void {
  let agent = getOrCreateAgent(event.params.agentId);
  let entryId = event.params.agentId.toString() + "-" + event.params.metadataKey;
  let entry = new MetadataEntry(entryId);
  entry.agent = agent.id;
  entry.key = event.params.metadataKey;
  entry.value = event.params.metadataValue;
  entry.timestamp = event.block.timestamp;
  entry.save();

  if (event.params.metadataKey == "agentWallet") {
    agent.wallet = event.params.metadataValue;
    agent.save();
  }
}

export function handleAgentWalletSet(event: AgentWalletSet): void {
  let agent = getOrCreateAgent(event.params.agentId);
  agent.wallet = event.params.wallet as Bytes;
  agent.updatedAt = event.block.timestamp;
  agent.save();
}

export function handleAgentWalletUnset(event: AgentWalletUnset): void {
  let agent = getOrCreateAgent(event.params.agentId);
  agent.wallet = null;
  agent.updatedAt = event.block.timestamp;
  agent.save();
}

export function handleTransfer(event: Transfer): void {
  let agent = getOrCreateAgent(event.params.tokenId);
  agent.owner = event.params.to as Bytes;
  agent.wallet = null;
  agent.updatedAt = event.block.timestamp;
  agent.save();
}

// ===== ReputationRegistry =====

export function handleNewFeedback(event: NewFeedback): void {
  let agent = getOrCreateAgent(event.params.agentId);
  let id = event.params.agentId.toString() + "-" + event.params.clientAddress.toHexString() + "-" + event.params.feedbackIndex.toString();
  let feedback = new Feedback(id);
  feedback.agent = agent.id;
  feedback.client = event.params.clientAddress as Bytes;
  feedback.index = event.params.feedbackIndex;
  feedback.value = event.params.value;
  feedback.valueDecimals = event.params.valueDecimals;
  feedback.tag1 = event.params.tag1;
  feedback.tag2 = event.params.tag2;
  feedback.revoked = false;
  feedback.endpoint = event.params.endpoint;
  feedback.feedbackURI = event.params.feedbackURI;
  feedback.feedbackHash = event.params.feedbackHash;
  feedback.timestamp = event.block.timestamp;
  feedback.save();

  agent.feedbackCount = agent.feedbackCount.plus(BigInt.fromI32(1));
  agent.save();
}

export function handleFeedbackRevoked(event: FeedbackRevoked): void {
  let id = event.params.agentId.toString() + "-" + event.params.clientAddress.toHexString() + "-" + event.params.feedbackIndex.toString();
  let feedback = Feedback.load(id);
  if (feedback != null) {
    feedback.revoked = true;
    feedback.save();
  }
}

export function handleResponseAppended(event: ResponseAppended): void {
  // Responses exist only as events; storage update is optional.
  // For indexing, we could store a Response entity if needed.
}

// ===== ValidationRegistry =====

export function handleValidationRequest(event: ValidationRequest): void {
  let agent = getOrCreateAgent(event.params.agentId);
  let id = event.params.requestHash.toHexString();
  let validation = new Validation(id);
  validation.requestHash = event.params.requestHash;
  validation.validator = event.params.validatorAddress as Bytes;
  validation.agent = agent.id;
  validation.response = null;
  validation.timestamp = event.block.timestamp;
  validation.save();

  agent.validationCount = agent.validationCount.plus(BigInt.fromI32(1));
  agent.save();
}

export function handleValidationResponse(event: ValidationResponse): void {
  let id = event.params.requestHash.toHexString();
  let validation = Validation.load(id);
  if (validation != null) {
    validation.response = event.params.response;
    validation.responseHash = event.params.responseHash;
    validation.tag = event.params.tag;
    validation.timestamp = event.block.timestamp;
    validation.save();
  }
}
