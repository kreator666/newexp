import { useParams } from 'react-router-dom'
import AgentDetail from '../components/AgentDetail'
import FeedbackForm from '../components/FeedbackForm'
import ValidationStatus from '../components/ValidationStatus'

export default function AgentPage() {
  const { agentId } = useParams<{ agentId: string }>()
  const id = BigInt(agentId || '0')

  if (id === 0n) {
    return <p style={{ color: '#888' }}>Invalid Agent ID</p>
  }

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <AgentDetail agentId={id} />
      <FeedbackForm agentId={id} />
      <ValidationStatus agentId={id} />
    </div>
  )
}
