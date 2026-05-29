# EIP-8004 Subgraph

## Setup

```bash
cd subgraph
npm install
```

## Configure

Edit `subgraph.yaml` and replace:
- `0x0000000000000000000000000000000000000000` with deployed contract addresses
- `startBlock` with deployment block numbers

## Build & Deploy

```bash
# Generate code from schema + ABI
npm run codegen

# Build wasm
npm run build

# Deploy to Subgraph Studio (requires auth token)
npm run deploy
```

## Local Development

```bash
# Start local graph node (requires docker-compose)
docker-compose up

# Create, deploy locally
npm run create-local
npm run deploy-local
```
