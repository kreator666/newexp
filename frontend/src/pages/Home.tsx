import { useState } from 'react'
import { useAccount, useWriteContract } from 'wagmi'
import { CONTRACTS } from '../abi/contractAddresses'
import { IdentityRegistryAbi } from '../abi'
import { Link } from 'react-router-dom'

export default function Home() {
  const { isConnected } = useAccount()
  const [agentIdInput, setAgentIdInput] = useState('')
  const [uri, setUri] = useState('')

  const { writeContract: register, isPending: registering } = useWriteContract()


  const handleRegister = () => {
    if (!uri) return
    register({
      address: CONTRACTS.sepolia.IdentityRegistry,
      abi: IdentityRegistryAbi,
      functionName: 'register',
      args: [uri],
    })
  }

  return (
    <div>
      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Register New Agent</h2>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="ipfs://... or https://..."
            value={uri}
            onChange={(e) => setUri(e.target.value)}
            style={{
              flex: 1,
              padding: '0.75rem',
              borderRadius: 8,
              border: '1px solid #333',
              background: '#111',
              color: '#e0e0e8',
            }}
          />
          <button
            onClick={handleRegister}
            disabled={!isConnected || registering || !uri}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: 8,
              border: 'none',
              background: isConnected ? '#60a5fa' : '#333',
              color: isConnected ? '#0a0a0f' : '#888',
              fontWeight: 600,
            }}
          >
            {registering ? 'Registering...' : 'Register'}
          </button>
        </div>
        <p style={{ marginTop: '0.5rem', color: '#888', fontSize: '0.875rem' }}>
          Enter an Agent ID or register a new one.
        </p>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Lookup Agent</h2>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="number"
            placeholder="Agent ID"
            value={agentIdInput}
            onChange={(e) => setAgentIdInput(e.target.value)}
            style={{
              flex: 1,
              padding: '0.75rem',
              borderRadius: 8,
              border: '1px solid #333',
              background: '#111',
              color: '#e0e0e8',
            }}
          />
          <Link
            to={`/agent/${agentIdInput}`}
            style={{
              padding: '0.75rem 1.5rem',
              borderRadius: 8,
              background: '#2563eb',
              color: '#fff',
              fontWeight: 600,
            }}
          >
            View
          </Link>
        </div>
      </section>

      <section>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Quick Links</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
          {[1, 2, 3].map((id) => (
            <Link
              key={id}
              to={`/agent/${id}`}
              style={{
                padding: '1rem',
                borderRadius: 12,
                border: '1px solid #222',
                background: '#0f0f1a',
                display: 'block',
              }}
            >
              <h3 style={{ color: '#60a5fa', marginBottom: '0.25rem' }}>Agent #{id}</h3>
              <p style={{ color: '#888', fontSize: '0.875rem' }}>Click to view details</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
