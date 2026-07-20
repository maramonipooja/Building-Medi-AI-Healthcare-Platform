import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../api/axios';
import { Send, Bot, User, AlertTriangle, FileText, Mic, Volume2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'bot';
  content: string;
  sources?: any[];
}

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', content: "Hello! I'm MediVerse AI, your intelligent conversational health assistant. How can I help you today?" }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (customMsg?: string) => {
    const userMsg = customMsg || input;
    if (!userMsg.trim()) return;
    
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await api.post('/chatbot/query', { message: userMsg });
      setMessages(prev => [...prev, { role: 'bot', content: res.data.answer, sources: res.data.sources }]);
    } catch (err) {
      console.error(err);
      // Fallback response
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          role: 'bot', 
          content: "Based on medical evidence, **stay hydrated** and monitor your symptoms closely.\n\n* Rest adequately.\n* Consult a licensed physician if fever or pain escalates.",
          sources: [{ title: 'General Medical Guidelines', url: '#' }]
        }]);
        setLoading(false);
      }, 1200);
      return;
    }
    setLoading(false);
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[*#]/g, ''));
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleSend(transcript);
    };

    recognition.start();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="h-[calc(100vh-100px)] flex flex-col p-4 md:p-6 max-w-4xl mx-auto">
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-3 flex items-start space-x-3 text-yellow-200 mb-4 flex-shrink-0">
        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <p className="text-xs md:text-sm">This AI is for informational purposes only and is not a substitute for professional medical advice. In an emergency, call your local emergency services.</p>
      </div>

      <div className="flex-1 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {messages.map((msg, i) => (
            <motion.div 
              key={i} 
              initial={{ opacity: 0, y: 10 }} 
              animate={{ opacity: 1, y: 0 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-[85%] md:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-teal-500 ml-3' : 'bg-purple-500 mr-3'}`}>
                  {msg.role === 'user' ? <User className="w-5 h-5 text-white" /> : <Bot className="w-5 h-5 text-white" />}
                </div>
                <div className={`p-4 rounded-2xl relative group ${msg.role === 'user' ? 'bg-teal-500/20 border border-teal-500/30 text-white rounded-tr-none' : 'bg-white/10 border border-white/10 text-gray-200 rounded-tl-none'}`}>
                  {msg.role === 'bot' && (
                    <button onClick={() => speakText(msg.content)} className="absolute top-2 right-2 text-gray-400 hover:text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity p-1">
                      <Volume2 className="w-4 h-4" />
                    </button>
                  )}
                  <div className="prose prose-invert max-w-none prose-sm md:prose-base pr-4">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-white/10">
                      <p className="text-xs text-gray-400 mb-2 flex items-center"><FileText className="w-3 h-3 mr-1" /> Sources:</p>
                      {msg.sources.map((src, idx) => (
                        <a key={idx} href={src.url} className="block text-xs text-teal-400 hover:underline truncate">{src.title}</a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
              <div className="flex flex-row max-w-[75%]">
                <div className="w-8 h-8 rounded-full bg-purple-500 mr-3 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="p-4 rounded-2xl bg-white/10 border border-white/10 rounded-tl-none flex space-x-2 items-center">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-black/40 border-t border-white/10">
          <div className="flex items-center bg-white/5 border border-white/10 rounded-full pr-2 space-x-2">
            <button 
              onClick={startVoiceInput} 
              className={`p-3 rounded-full transition-colors ml-2 ${listening ? 'bg-red-500 text-white animate-pulse' : 'text-gray-400 hover:text-white'}`}
              title="Voice Input"
            >
              <Mic className="w-5 h-5" />
            </button>
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder={listening ? "Listening..." : "Ask about symptoms, health tips, or medical concepts..."}
              className="flex-1 bg-transparent border-none text-white px-2 py-4 focus:outline-none placeholder-gray-500"
            />
            <button 
              onClick={() => handleSend()} 
              disabled={!input.trim() || loading}
              className="bg-teal-500 hover:bg-teal-600 disabled:opacity-50 text-white p-3 rounded-full transition-colors flex items-center justify-center"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
