import React, { useState } from 'react';
import { HelpCircle, X, Send, Bot } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

interface FAQMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
}

const getOfflineFaqReply = (question: string): string => {
  const q = question.toLowerCase();
  if (q.includes('ats')) {
    return 'An ATS (Applicant Tracking System) scans resumes for standard section headings, clear chronological dates, and job-specific skills without heavy formatting tables.';
  }
  if (q.includes('score') || q.includes('breakdown')) {
    return 'Your ATS score weighs Keyword Match, Skill Coverage, Experience Relevance, Projects, Formatting, Readability, Metrics, and Missing Requirements.';
  }
  if (q.includes('verb') || q.includes('bullet')) {
    return 'Start every bullet with a strong action verb (Architected, Built, Optimized) and include quantified impact such as % latency or cost reductions.';
  }
  return 'Use single-column layouts, verify external links before export, and tailor technical skills for each job description.';
};

export const FloatingAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<FAQMessage[]>([
    {
      id: 'f1',
      sender: 'bot',
      text: 'Hi! I am your Career & ATS Help Advisor. Ask general questions about ATS rules, score weights, or formatting — I will never alter your resume.'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = async (questionText?: string) => {
    const q = (questionText ?? input).trim();
    if (!q || loading) return;

    const userMsg: FAQMessage = { id: `uf-${Date.now()}`, sender: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    if (!questionText) setInput('');
    setLoading(true);

    try {
      const res = await apiClient.askFloatingAssistant(q);
      const botMsg: FAQMessage = {
        id: `bf-${Date.now()}`,
        sender: 'bot',
        text: res.answer || getOfflineFaqReply(q)
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ef-${Date.now()}`,
          sender: 'bot',
          text: getOfflineFaqReply(q)
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-10 right-6 z-50">
      {!isOpen ? (
        <button
          type="button"
          id="floating-assistant-bubble"
          onClick={() => setIsOpen(true)}
          className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white rounded-full shadow-2xl shadow-brand-500/30 border border-brand-400/30 transition-all transform hover:scale-105"
        >
          <HelpCircle className="w-4 h-4 text-white" />
          <span className="text-xs font-bold">ATS & Career Help</span>
        </button>
      ) : (
        <div
          id="floating-assistant-panel"
          className="w-80 sm:w-96 h-96 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="p-3.5 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-white">Career & ATS FAQ Advisor</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white transition-colors"
              aria-label="Minimize Advisor"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Chat Body */}
          <div className="flex-1 p-3 overflow-y-auto space-y-2.5 text-xs custom-scrollbar">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2.5 rounded-xl leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-brand-600 text-white ml-auto max-w-[85%]'
                    : 'bg-slate-800 text-slate-200 border border-slate-700 max-w-[90%]'
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <div className="text-[11px] text-slate-400 italic">Thinking...</div>}
          </div>

          {/* Preset FAQ Chips */}
          <div className="px-2.5 py-2 bg-slate-950/60 border-t border-slate-800 flex space-x-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => void handleAsk('What is ATS?')}
              className="px-2 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-brand-300 rounded whitespace-nowrap"
            >
              What is ATS?
            </button>
            <button
              type="button"
              onClick={() => void handleAsk('Score breakdown?')}
              className="px-2 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-brand-300 rounded whitespace-nowrap"
            >
              Score breakdown?
            </button>
            <button
              type="button"
              onClick={() => void handleAsk('How to write strong bullet points?')}
              className="px-2 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-brand-300 rounded whitespace-nowrap"
            >
              Strong bullets?
            </button>
          </div>

          {/* Form Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAsk();
            }}
            className="p-2 border-t border-slate-800 bg-slate-900 flex items-center space-x-1.5"
          >
            <input
              type="text"
              id="floating-faq-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask an ATS or career question..."
              className="flex-1 px-2.5 py-1.5 text-xs bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-1.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-lg transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
