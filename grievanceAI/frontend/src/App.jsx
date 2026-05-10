import React from 'react'
import Chatbot from './components/Chatbot'
import { Globe, Mic, Image as ImageIcon, ShieldCheck, Zap } from 'lucide-react'

function App() {
  return (
    <div className="app-container">
      <div className="hero-section">
        <div className="hero-content">
          <div className="brand-badge">
            <ShieldCheck size={18} />
            <span>Official Government Portal</span>
          </div>
          <h1 className="hero-title">
            GovAssist AI<span className="accent-dot">.</span>
          </h1>
          <p className="hero-subtitle">
            Smart grievance registration system. We process, route, and resolve your issues efficiently.
          </p>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper globe">
                <Globe size={20} />
              </div>
              <div className="feature-text">
                <h3>Multilingual Support</h3>
                <p>Type in Hindi, English, Hinglish, or any regional language. Our AI understands it all.</p>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon-wrapper mic">
                <Mic size={20} />
              </div>
              <div className="feature-text">
                <h3>Voice & Image Input</h3>
                <p>Record a voice note or attach photos of the issue for better clarity.</p>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon-wrapper zap">
                <Zap size={20} />
              </div>
              <div className="feature-text">
                <h3>Smart Auto-Routing</h3>
                <p>Complaints are automatically categorized and sent to the right department.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="chatbot-section">
        <Chatbot />
      </div>
    </div>
  )
}

export default App
