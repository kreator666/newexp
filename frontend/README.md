# EIP-8004 DApp Frontend

## Setup

```bash
cd frontend
npm install
```

## Configure

Edit `src/abi/contractAddresses.ts` and replace with your deployed contract addresses.

## Dev

```bash
npm run dev
```

Open http://localhost:5173

## Features

- **Connect Wallet**: MetaMask / Injected wallet
- **Register Agent**: Mint new agent NFT with URI
- **Agent Lookup**: View agent details by ID
- **Give Feedback**: Submit fixed-point ratings with tags
- **Validation Status**: View validation requests and responses
