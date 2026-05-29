import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import AgentPage from './pages/AgentPage'
import ConnectButton from './components/ConnectButton'

function App() {
  return (
    <BrowserRouter>
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem 2rem',
        borderBottom: '1px solid #222',
        background: '#0f0f1a',
      }}>
        <h1 style={{ fontSize: '1.25rem', color: '#60a5fa' }}>
          <a href="/">EIP-8004 Trustless Agents</a>
        </h1>
        <ConnectButton />
      </header>
      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/agent/:agentId" element={<AgentPage />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}

export default App
