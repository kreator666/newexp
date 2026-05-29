import { useReadContract } from 'wagmi'
import { CONTRACTS } from '../abi/contractAddresses'
import { IdentityRegistryAbi } from '../abi'

interface Props {
  agentId: bigint
}

export default function AgentDetail({ agentId }: Props) {
  const { data: owner } = useReadContract({
    address: CONTRACTS.sepolia.IdentityRegistry,
    abi: IdentityRegistryAbi,
    functionName: 'ownerOf',
    args: [agentId],
    chainId: 11155111,
  })

  const { data: uri } = useReadContract({
    address: CONTRACTS.sepolia.IdentityRegistry,
    abi: IdentityRegistryAbi,
    functionName: 'tokenURI',
    args: [agentId],
    chainId: 11155111,
  })

  const { data: wallet } = useReadContract({
    address: CONTRACTS.sepolia.IdentityRegistry,
    abi: IdentityRegistryAbi,
    functionName: 'getAgentWallet',
    args: [agentId],
    chainId: 11155111,
  })

  return (
    <div style={{
      padding: '1.5rem',
      borderRadius: 12,
      border: '1px solid #222',
      background: '#0f0f1a',
    }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#60a5fa' }}>
        Agent #{agentId.toString()}
      </h2>
      <div style={{ display: 'grid', gap: '0.75rem', fontSize: '0.875rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#888' }}>Owner</span>
          <span style={{ fontFamily: 'monospace' }}>{owner ? (owner as string) : '...'}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#888' }}>Agent Wallet</span>
          <span style={{ fontFamily: 'monospace' }}>
            {wallet && (wallet as string) !== '0x0000000000000000000000000000000000000000'
              ? (wallet as string)
              : 'Not set'}
          </span>
        </div>
        <div>
          <span style={{ color: '#888' }}>URI</span>
          <p style={{
            marginTop: '0.25rem',
            padding: '0.5rem',
            borderRadius: 6,
            background: '#111',
            fontFamily: 'monospace',
            wordBreak: 'break-all',
          }}>
            {uri ? (uri as string) : 'No URI set'}
          </p>
        </div>
      </div>
    </div>
  )
}
