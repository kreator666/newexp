import { useState } from 'react'
import { useAccount, useWriteContract, useReadContract } from 'wagmi'
import { CONTRACTS } from '../abi/contractAddresses'
import { ReputationRegistryAbi, IdentityRegistryAbi } from '../abi'

interface Props {
  agentId: bigint
}

export default function FeedbackForm({ agentId }: Props) {
  const { address, isConnected } = useAccount()
  const [value, setValue] = useState('')
  const [decimals, setDecimals] = useState('0')
  const [tag1, setTag1] = useState('starred')
  const [tag2, setTag2] = useState('')
  const [endpoint, setEndpoint] = useState('')

  const { data: summary } = useReadContract({
    address: CONTRACTS.sepolia.ReputationRegistry,
    abi: ReputationRegistryAbi,
    functionName: 'getSummary',
    args: [agentId, address ? [address] : ['0x0000000000000000000000000000000000000000'], tag1, tag2],
    chainId: 11155111,
  })

  const { writeContract: giveFeedback, isPending } = useWriteContract()

  const handleSubmit = () => {
    if (!value || !isConnected) return
    giveFeedback({
      address: CONTRACTS.sepolia.ReputationRegistry,
      abi: ReputationRegistryAbi,
      functionName: 'giveFeedback',
      args: [
        agentId,
        BigInt(value),
        Number(decimals),
        tag1,
        tag2,
        endpoint,
        '',
        '0x0000000000000000000000000000000000000000000000000000000000000000',
      ],
    })
  }

  const [count, sumValue, sumDecimals] = (summary || [0n, 0, 0]) as [bigint, number, number]

  return (
    <div style={{
      padding: '1.5rem',
      borderRadius: 12,
      border: '1px solid #222',
      background: '#0f0f1a',
    }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#60a5fa' }}>Feedback</h2>

      {count > 0n && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.75rem',
          borderRadius: 8,
          background: '#111',
          fontSize: '0.875rem',
        }}>
          <span style={{ color: '#888' }}>Summary: </span>
          <strong>{count.toString()}</strong> feedback(s), avg value:{' '}
          <strong>{sumValue}</strong> (decimals: {sumDecimals})
        </div>
      )}

      <div style={{ display: 'grid', gap: '0.75rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <input
            type="number"
            placeholder="Value (e.g. 87)"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            style={{
              padding: '0.75rem',
              borderRadius: 8,
              border: '1px solid #333',
              background: '#111',
              color: '#e0e0e8',
            }}
          />
          <input
            type="number"
            placeholder="Decimals (0-18)"
            value={decimals}
            onChange={(e) => setDecimals(e.target.value)}
            style={{
              padding: '0.75rem',
              borderRadius: 8,
              border: '1px solid #333',
              background: '#111',
              color: '#e0e0e8',
            }}
          />
        </div>
        <input
          type="text"
          placeholder="Tag1 (e.g. starred)"
          value={tag1}
          onChange={(e) => setTag1(e.target.value)}
          style={{
            padding: '0.75rem',
            borderRadius: 8,
            border: '1px solid #333',
            background: '#111',
            color: '#e0e0e8',
          }}
        />
        <input
          type="text"
          placeholder="Tag2 (optional)"
          value={tag2}
          onChange={(e) => setTag2(e.target.value)}
          style={{
            padding: '0.75rem',
            borderRadius: 8,
            border: '1px solid #333',
            background: '#111',
            color: '#e0e0e8',
          }}
        />
        <input
          type="text"
          placeholder="Endpoint URI (optional)"
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
          style={{
            padding: '0.75rem',
            borderRadius: 8,
            border: '1px solid #333',
            background: '#111',
            color: '#e0e0e8',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={!isConnected || isPending || !value}
          style={{
            padding: '0.75rem',
            borderRadius: 8,
            border: 'none',
            background: isConnected ? '#60a5fa' : '#333',
            color: isConnected ? '#0a0a0f' : '#888',
            fontWeight: 600,
          }}
        >
          {isPending ? 'Submitting...' : 'Give Feedback'}
        </button>
      </div>
    </div>
  )
}
