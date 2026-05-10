import React, { useState, useRef } from 'react';
import axios from 'axios';
import { Send, Image as ImageIcon, Paperclip, X, User, Bot, AlertTriangle, CheckCircle, Info, Mic } from 'lucide-react';

const API_URL = 'http://localhost:8000/api/complaints';

export default function Chatbot() {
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

  // Keep scroll at bottom on new message
  React.useEffect(() => {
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
        text: 'Sorry, there was an error processing your request. Please try again later.',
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
      // Simulate voice input processing
      setTimeout(() => setInputText((prev) => prev + (prev ? ' ' : '') + "There is a massive pothole on MG Road."), 500);
    } else {
      setIsRecording(true);
    }
  };

  const renderPriorityBadge = (priority) => {
    const p = priority?.toLowerCase();
    if (p === 'critical' || p === 'high') return <span className="priority-badge high"><AlertTriangle size={14}/> {priority}</span>;
    if (p === 'medium') return <span className="priority-badge medium"><Info size={14}/> {priority}</span>;
    return <span className="priority-badge low"><CheckCircle size={14}/> {priority}</span>;
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-info">
          <div className="avatar bot-avatar">
             <Bot size={24} color="white" />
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
                 <Bot size={16} color="white" />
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
               <Bot size={16} color="white" />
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
             <button onClick={removeFile} className="remove-btn"><X size={14} /></button>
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
          <Paperclip size={20} />
        </button>
        <button className={`icon-btn mic-btn ${isRecording ? 'recording' : ''}`} onClick={toggleRecording} title="Voice Input">
          <Mic size={20} />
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
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}
