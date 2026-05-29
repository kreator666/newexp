import { useAccount, useConnect, useDisconnect } from 'wagmi'

export default function ConnectButton() {
  const { address, isConnected } = useAccount()
  const { connect, connectors } = useConnect()
  const { disconnect } = useDisconnect()

  if (isConnected) {
    return (
      <button
        onClick={() => disconnect()}
        style={{
          padding: '0.5rem 1rem',
          borderRadius: 8,
          border: '1px solid #60a5fa',
          background: 'transparent',
          color: '#60a5fa',
          fontSize: '0.875rem',
        }}
      >
        {address?.slice(0, 6)}...{address?.slice(-4)}
      </button>
    )
  }

  return (
    <button
      onClick={() => connect({ connector: connectors[0] })}
      style={{
        padding: '0.5rem 1rem',
        borderRadius: 8,
        border: 'none',
        background: '#60a5fa',
        color: '#0a0a0f',
        fontWeight: 600,
        fontSize: '0.875rem',
      }}
    >
      Connect Wallet
    </button>
  )
}
