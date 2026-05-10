const { useState, useRef, useEffect } = React;

// Simple Icon component using inline SVGs for the ones we need
const Icon = ({ name, size = 24, color = "currentColor", className = "" }) => {
  const icons = {
    Globe: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>,
    Mic: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg>,
    ShieldCheck: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>,
    Zap: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>,
    Send: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>,
    Paperclip: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>,
    X: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>,
    Bot: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="11" width="18" height="10" rx="2"></rect><circle cx="12" cy="5" r="2"></circle><path d="M12 7v4"></path><line x1="8" y1="16" x2="8" y2="16"></line><line x1="16" y1="16" x2="16" y2="16"></line></svg>,
    AlertTriangle: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>,
    CheckCircle: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>,
    Info: <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
  };
  return icons[name] || null;
};

const API_URL = 'http://localhost:8000/api/complaints';

function Chatbot() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hello! I am GovAssist AI. Please describe your issue, upload a photo, or use the voice input to get started.',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  
  const fileInputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async () => {
    if (!inputText.trim() && !selectedFile) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: inputText,
      image: previewUrl,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    const fileToSend = selectedFile;
    const textToSend = inputText;
    removeFile();
    setIsTyping(true);

    try {
      const formData = new FormData();
      formData.append('description', textToSend || 'Image submission without text');
      if (fileToSend) {
        formData.append('image', fileToSend);
      }

      const response = await axios.post(API_URL, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const { analysis, complaint_id } = response.data;
      
      let botResponseText = `Thanks for submitting your issue! I have filed ticket #${complaint_id}.\n\n`;
      
      if (analysis.is_fake) {
        botResponseText += "⚠️ Note: Our AI flagged this submission as potentially inauthentic or unclear. Please ensure the image and text match.";
      } else {
        botResponseText += `**Department:** ${analysis.department}\n`;
        botResponseText += `**Priority:** ${analysis.priority}\n`;
        botResponseText += `**Reasoning:** ${analysis.reasoning}`;
      }

      const botMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: botResponseText,
        analysis: analysis,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      
      setMessages(prev => [...prev, botMessage]);

    } catch (error) {
      console.error("Error submitting complaint:", error);
      const errorMessage = {
        id: Date.now() + 1,
        sender: 'bot',
        text: 'Sorry, there was an error processing your request. Please try again later. Is the backend running on port 8000?',
        isError: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
      setTimeout(() => setInputText((prev) => prev + (prev ? ' ' : '') + "There is a massive pothole on MG Road."), 500);
    } else {
      setIsRecording(true);
    }
  };

  const renderPriorityBadge = (priority) => {
    const p = priority?.toLowerCase();
    if (p === 'critical' || p === 'high') return <span className="priority-badge high"><Icon name="AlertTriangle" size={14}/> {priority}</span>;
    if (p === 'medium') return <span className="priority-badge medium"><Icon name="Info" size={14}/> {priority}</span>;
    return <span className="priority-badge low"><Icon name="CheckCircle" size={14}/> {priority}</span>;
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-info">
          <div className="avatar bot-avatar">
             <Icon name="Bot" size={24} color="white" />
          </div>
          <div>
            <h2>GovAssist AI</h2>
            <p className="status-online">Online & Ready to Help</p>
          </div>
        </div>
      </div>

      <div className="messages-area">
        {messages.map((msg) => (
          <div key={msg.id} className={`message-wrapper ${msg.sender === 'user' ? 'user' : 'bot'}`}>
            {msg.sender === 'bot' && (
              <div className="avatar small-avatar bot-avatar">
                 <Icon name="Bot" size={16} color="white" />
              </div>
            )}
            <div className={`message-bubble ${msg.sender} ${msg.isError ? 'error' : ''}`}>
              {msg.image && (
                <div className="message-image-container">
                  <img src={msg.image} alt="Upload preview" className="message-image" />
                </div>
              )}
              {msg.text && <div className="message-text">{msg.text.split('\n').map((line, i) => <div key={i}>{line}</div>)}</div>}
              
              {msg.analysis && !msg.analysis.is_fake && (
                <div className="analysis-card">
                  {renderPriorityBadge(msg.analysis.priority)}
                  <span className="dept-badge">{msg.analysis.department}</span>
                </div>
              )}
              <div className="message-time">{msg.time}</div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="message-wrapper bot">
            <div className="avatar small-avatar bot-avatar">
               <Icon name="Bot" size={16} color="white" />
            </div>
            <div className="message-bubble bot typing-indicator">
              <span></span><span></span><span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {previewUrl && (
        <div className="upload-preview-bar">
          <div className="preview-image-wrapper">
             <img src={previewUrl} alt="Preview" />
             <button onClick={removeFile} className="remove-btn"><Icon name="X" size={14} /></button>
          </div>
        </div>
      )}

      <div className="input-area">
        <input 
          type="file" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          accept="image/*"
          onChange={handleFileSelect}
        />
        <button className="icon-btn" onClick={() => fileInputRef.current.click()} title="Attach Image">
          <Icon name="Paperclip" size={20} />
        </button>
        <button className={`icon-btn mic-btn ${isRecording ? 'recording' : ''}`} onClick={toggleRecording} title="Voice Input">
          <Icon name="Mic" size={20} />
        </button>
        <input 
          type="text" 
          className="chat-input" 
          placeholder="Describe your issue..." 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className={`send-btn ${(inputText.trim() || selectedFile) ? 'active' : ''}`} onClick={handleSend}>
          <Icon name="Send" size={20} />
        </button>
      </div>
    </div>
  );
}

function App() {
  return (
    <div className="app-container">
      <div className="hero-section">
        <div className="hero-content">
          <div className="brand-badge">
            <Icon name="ShieldCheck" size={18} />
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
                <Icon name="Globe" size={20} />
              </div>
              <div className="feature-text">
                <h3>Multilingual Support</h3>
                <p>Type in Hindi, English, Hinglish, or any regional language. Our AI understands it all.</p>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon-wrapper mic">
                <Icon name="Mic" size={20} />
              </div>
              <div className="feature-text">
                <h3>Voice & Image Input</h3>
                <p>Record a voice note or attach photos of the issue for better clarity.</p>
              </div>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon-wrapper zap">
                <Icon name="Zap" size={20} />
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
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
