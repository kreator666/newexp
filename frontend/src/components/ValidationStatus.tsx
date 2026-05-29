import { useReadContract } from 'wagmi'
import { CONTRACTS } from '../abi/contractAddresses'
import { ValidationRegistryAbi } from '../abi'

interface Props {
  agentId: bigint
}

export default function ValidationStatus({ agentId }: Props) {
  const { data: requestHashes } = useReadContract({
    address: CONTRACTS.sepolia.ValidationRegistry,
    abi: ValidationRegistryAbi,
    functionName: 'getAgentValidations',
    args: [agentId],
    chainId: 11155111,
  })

  const { data: summary } = useReadContract({
    address: CONTRACTS.sepolia.ValidationRegistry,
    abi: ValidationRegistryAbi,
    functionName: 'getSummary',
    args: [agentId, [], ''],
    chainId: 11155111,
  })

  const hashes = (requestHashes || []) as `0x${string}`[]
  const [count, avgResponse] = (summary || [0n, 0]) as [bigint, number]

  return (
    <div style={{
      padding: '1.5rem',
      borderRadius: 12,
      border: '1px solid #222',
      background: '#0f0f1a',
    }}>
      <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem', color: '#60a5fa' }}>Validation</h2>

      <div style={{
        marginBottom: '1rem',
        padding: '0.75rem',
        borderRadius: 8,
        background: '#111',
        fontSize: '0.875rem',
      }}>
        <span style={{ color: '#888' }}>Total validations: </span>
        <strong>{count.toString()}</strong>
        {count > 0n && (
          <span>
            {' '}— Average response: <strong>{avgResponse}/100</strong>
          </span>
        )}
      </div>

      {hashes.length > 0 ? (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {hashes.map((hash) => (
            <ValidationItem key={hash} hash={hash} />
          ))}
        </div>
      ) : (
        <p style={{ color: '#888', fontSize: '0.875rem' }}>No validation requests yet.</p>
      )}
    </div>
  )
}

function ValidationItem({ hash }: { hash: `0x${string}` }) {
  const { data: status } = useReadContract({
    address: CONTRACTS.sepolia.ValidationRegistry,
    abi: ValidationRegistryAbi,
    functionName: 'getValidationStatus',
    args: [hash],
    chainId: 11155111,
  })

  const [validator, agentId, response, responseHash, tag, lastUpdate] = (status || []) as any[]
  const isPending = response === 255

  return (
    <div style={{
      padding: '0.75rem',
      borderRadius: 8,
      background: '#111',
      fontSize: '0.875rem',
      display: 'grid',
      gap: '0.25rem',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ color: '#888' }}>Hash</span>
        <span style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{hash.slice(0, 20)}...</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ color: '#888' }}>Validator</span>
        <span style={{ fontFamily: 'monospace' }}>{validator ? (validator as string).slice(0, 14) + '...' : '...'}</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span style={{ color: '#888' }}>Response</span>
        <span style={{
          color: isPending ? '#fbbf24' : (response >= 50 ? '#34d399' : '#f87171'),
          fontWeight: 600,
        }}>
          {isPending ? 'Pending' : `${response}/100`}
        </span>
      </div>
      {tag && (
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: '#888' }}>Tag</span>
          <span>{tag}</span>
        </div>
      )}
    </div>
  )
}
