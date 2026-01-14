
import React, { useState, useEffect, useRef } from 'react';
import { Question, ImageSize } from '../types';
import { GeminiService } from '../services/geminiService';
import { Sparkles, Wand2, Send, Loader2, MessageSquare, Terminal, ArrowRight } from 'lucide-react';
import { marked } from 'marked';

interface Props {
  question: Question;
  onVisualize: (url: string) => void;
}

// Memoized chat list to prevent LaTeX flickering while typing in input
const MemoizedChatHistory = React.memo(({ history, isLoading, scrollRef }: { 
  history: {role: 'user' | 'ai', text: string}[], 
  isLoading: boolean, 
  scrollRef: React.RefObject<HTMLDivElement | null> 
}) => {
  useEffect(() => {
    if ((window as any).MathJax && scrollRef.current) {
      setTimeout(() => {
        (window as any).MathJax.typesetPromise?.([scrollRef.current]).catch(() => {});
      }, 100);
    }
  }, [history]);

  const renderContent = (text: string) => {
    const html = marked.parse(text) as string;
    return { __html: html };
  };

  return (
    <div 
      ref={scrollRef} 
      className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar min-h-0 relative"
    >
      {history.map((msg, i) => (
        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-1`}>
          <div className={`max-w-[95%] text-[13px] leading-relaxed mathjax-container tex2jax_process ${
            msg.role === 'user' 
              ? 'bg-[#18181b] text-zinc-100 px-3 py-2 rounded-lg border border-[#27272a]' 
              : 'text-zinc-400 assistant-markdown'
          }`}>
            {msg.role === 'user' ? (
              msg.text
            ) : (
              <div dangerouslySetInnerHTML={renderContent(msg.text)} />
            )}
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex justify-start items-center gap-2 animate-pulse">
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-700" />
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 delay-75" />
          <div className="w-1.5 h-1.5 rounded-full bg-zinc-700 delay-150" />
        </div>
      )}
    </div>
  );
});

const AIAgent: React.FC<Props> = ({ question, onVisualize }) => {
  const [loading, setLoading] = useState(false);
  const [visualLoading, setVisualLoading] = useState(false);
  const [visualStep, setVisualStep] = useState<string>('');
  const [userQuery, setUserQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setChatHistory([]);
    setVisualStep('');
  }, [question]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, loading]);

  const addMessage = (role: 'user' | 'ai', text: string) => {
    setChatHistory(prev => [...prev, { role, text }]);
  };

  const handleAction = async (action: 'explain' | 'chat', presetText?: string) => {
    const q = action === 'chat' ? (presetText || userQuery) : undefined;
    if (action === 'chat' && !q?.trim()) return;
    
    setLoading(true);
    if (q) addMessage('user', q);
    setUserQuery('');
    
    try {
      const text = await GeminiService.explainQuestion(question.task, question.solution, q);
      addMessage('ai', text || 'Mentor offline. Try again.');
    } catch (error) {
      addMessage('ai', 'Error connecting to technical mentor.');
    } finally {
      setLoading(false);
    }
  };

  const generateVisual = async () => {
    setVisualLoading(true);
    setVisualStep('Drafting Specification...');
    try {
      const url = await GeminiService.generateVisualization(question.title + ": " + question.task, '1K');
      if (url) {
        setVisualStep('Plotting Schematic...');
        onVisualize(url);
      }
    } finally { 
      setVisualLoading(false); 
      setVisualStep('');
    }
  };

  const PRESETS = [
    "Explain it to me",
    "Explain like I'm 5",
    "Explain in simple terms",
    "Step-by-step walkthrough"
  ];

  return (
    <div className="flex flex-col h-full bg-[#0c0c0e] overflow-hidden">
      <div className="flex-none h-14 border-b border-[#1d1d20] flex items-center justify-between px-6">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-[12px] font-medium text-zinc-400 tracking-tight">Assistant</span>
        </div>
        <div className="w-1.5 h-1.5 rounded-full bg-[#5e6ad2]" />
      </div>

      <div className="flex-1 relative overflow-hidden flex flex-col">
        {chatHistory.length === 0 && !loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center z-10 animate-in fade-in zoom-in-95">
            <Terminal className="w-8 h-8 text-zinc-800 mb-6" />
            <div className="grid grid-cols-1 gap-2 w-full max-w-[240px]">
              {PRESETS.map((p, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleAction(p === "Explain it to me" ? 'explain' : 'chat', p)}
                  className="text-[11px] font-medium px-4 py-2.5 bg-[#121214] hover:bg-[#1d1d20] hover:border-zinc-700 text-zinc-400 hover:text-white rounded border border-[#1d1d20] transition-all text-left flex items-center justify-between group"
                >
                  {p}
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
            </div>
          </div>
        )}
        
        <MemoizedChatHistory history={chatHistory} isLoading={loading} scrollRef={scrollRef} />
      </div>

      <div className="flex-none p-6 border-t border-[#1d1d20] bg-[#09090b]">
        <button
          onClick={generateVisual}
          disabled={visualLoading}
          className="w-full flex items-center justify-center gap-2 py-2 mb-4 bg-[#121214] hover:bg-[#1d1d20] text-[11px] font-medium text-zinc-400 rounded border border-[#1d1d20] disabled:opacity-50 transition-all"
        >
          {visualLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="animate-pulse">{visualStep || 'Drafting...'}</span>
            </div>
          ) : (
            <>
              <Wand2 className="w-3 h-3 text-zinc-600" />
              Generate Schematic
            </>
          )}
        </button>

        <form onSubmit={(e) => { e.preventDefault(); handleAction('chat'); }} className="relative">
          <input
            type="text"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            placeholder="Ask a question..."
            className="w-full bg-[#121214] border border-[#1d1d20] rounded-md pl-3 pr-10 py-2.5 text-[12px] text-zinc-100 focus:outline-none focus:border-zinc-700 transition-colors"
          />
          <button
            type="submit"
            disabled={loading || !userQuery.trim()}
            className="absolute right-2 top-2 p-1 text-zinc-600 hover:text-white disabled:opacity-30 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AIAgent;
