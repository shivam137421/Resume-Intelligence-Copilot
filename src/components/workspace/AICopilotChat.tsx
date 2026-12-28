import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, ChevronRight, RefreshCw } from 'lucide-react';
import { useResume } from '../../context/ResumeContext';
import { apiClient, CopilotChatClientResponse } from '../../services/apiClient';
import { ChatMessage, ResumeData, AIDiffPatch } from '../../types/resume';
import { deepCloneResume } from '../../utils/defaultResume';

/**
 * Local client-side fallback for direct Copilot commands if backend API is unreachable
 */
const runOfflineCopilotFallback = (userMessage: string, currentResume: ResumeData): CopilotChatClientResponse => {
  const msgLower = userMessage.toLowerCase();
  if (msgLower.includes('add') && msgLower.includes('skill')) {
    const toSkillsMatch = userMessage.match(/add\s+(.+?)\s+to\s+(?:my\s+)?skills?/i);
    const skillToAdd = (toSkillsMatch?.[1] || 'Docker').trim();
    const updatedResume = deepCloneResume(currentResume);
    if (updatedResume.skills.length > 0) {
      if (!updatedResume.skills[0].skills.some((s) => s.toLowerCase() === skillToAdd.toLowerCase())) {
        updatedResume.skills[0].skills.push(skillToAdd);
      }
    } else {
      updatedResume.skills.push({
        id: `sk-${Date.now()}`,
        category: 'Technical Skills',
        skills: [skillToAdd],
        enabled: true
      });
    }
    const patch: AIDiffPatch = {
      id: `patch-${Date.now()}`,
      explanation: `Added "${skillToAdd}" to Skills (offline copilot).`,
      section: 'Skills',
      type: 'addition',
      newValue: skillToAdd,
      applied: true
    };
    return {
      message: `Added **${skillToAdd}** to your Skills section.`,
      updatedResume,
      diffPatches: [patch]
    };
  }

  return {
    message: `Backend server offline — ask to "Add Python to my skills" for local editing or start the API server with \`npm run dev\`.`
  };
};

export const AICopilotChat: React.FC = () => {
  const { resume, setResume, activeJd, setDiffPatches } = useResume();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'assistant',
      text: 'Hello! I am your AI Resume Copilot. Ask me to add technical skills, shorten your summary, or tailor bullets for your target JD.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suggestedActions: [
        { label: 'Add Docker to skills', action: 'add_docker' },
        { label: 'Shorten summary', action: 'shorten_summary' },
        { label: 'Optimize bullets for JD', action: 'optimize_jd' }
      ]
    }
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      let response: CopilotChatClientResponse;
      try {
        response = await apiClient.sendCopilotMessage(text, resume, activeJd?.rawText);
      } catch {
        response = runOfflineCopilotFallback(text, resume);
      }

      if (response.updatedResume) {
        setResume(response.updatedResume);
      }
      if (response.diffPatches && response.diffPatches.length > 0) {
        setDiffPatches((prev) => [...prev, ...(response.diffPatches || [])]);
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: response.message || response.reply || 'Updated your workspace.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedActions: response.suggestedActions
      };

      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      id="ai-copilot-chat-panel"
      className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl text-slate-100 w-full overflow-hidden shadow-xl"
    >
      {/* Copilot Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 shadow-md shadow-brand-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">AI Resume Copilot</h2>
            <p className="text-[11px] text-slate-400">Context-aware workspace assistant</p>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">
          Active
        </span>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs max-h-[520px] custom-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
            <div className="flex items-center space-x-1.5 text-[10px] text-slate-500 mb-1">
              {msg.sender === 'user' ? (
                <>
                  <span>You</span>
                  <User className="w-3 h-3 text-brand-400" />
                </>
              ) : (
                <>
                  <Bot className="w-3 h-3 text-indigo-400" />
                  <span>Copilot</span>
                </>
              )}
              <span>• {msg.timestamp}</span>
            </div>

            <div
              className={`max-w-[90%] p-3 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-brand-600 text-white rounded-tr-none'
                  : 'bg-slate-800/90 text-slate-200 border border-slate-700/80 rounded-tl-none'
              }`}
            >
              {msg.text}
            </div>

            {msg.suggestedActions && msg.suggestedActions.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                {msg.suggestedActions.map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(chip.label)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-brand-300 transition-all hover:border-brand-500/40 flex items-center space-x-1"
                  >
                    <span>{chip.label}</span>
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-slate-400 text-xs py-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-400" />
            <span>AI Copilot is processing...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Command Bar */}
      <div className="px-3 py-2 bg-slate-900 border-t border-slate-800/80 flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => handleSend('Add Docker to my skills')}
          className="px-2 py-1 text-[11px] rounded bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap"
        >
          + Add Docker
        </button>
        <button
          type="button"
          onClick={() => handleSend('Shorten summary')}
          className="px-2 py-1 text-[11px] rounded bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap"
        >
          Shorten Summary
        </button>
        <button
          type="button"
          onClick={() => handleSend('Optimize experience bullet points')}
          className="px-2 py-1 text-[11px] rounded bg-slate-800 hover:bg-slate-700 text-slate-300 whitespace-nowrap"
        >
          Optimize Bullets
        </button>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center space-x-2"
      >
        <input
          type="text"
          id="copilot-chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='e.g. "Add Python to my skills"'
          disabled={loading}
          className="flex-1 px-3 py-2 text-xs bg-slate-800 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-brand-500 placeholder-slate-500"
        />
        <button
          type="submit"
          id="copilot-chat-send-btn"
          disabled={!input.trim() || loading}
          className="p-2 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-xl transition-all shadow-md shadow-brand-600/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
