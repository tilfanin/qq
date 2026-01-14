
import React, { useState, useEffect, useRef } from 'react';
import { Question } from '../types';
import { Lightbulb, CheckCircle2, XCircle, ArrowRight, AlertCircle, ChevronRight } from 'lucide-react';

interface Props {
  question: Question;
  onAnswer: (correct: boolean) => void;
  visualizationUrl?: string;
}

// Static content that doesn't re-render when user types answer
const StaticQuestionContent = React.memo(({ question, visualizationUrl }: { question: Question, visualizationUrl?: string }) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if ((window as any).MathJax && contentRef.current) {
      setTimeout(() => {
        (window as any).MathJax.typesetPromise?.([contentRef.current])
          .catch((err: any) => console.debug('MathJax error:', err));
      }, 50);
    }
  }, [question, visualizationUrl]);

  return (
    <div ref={contentRef}>
      <div className="mb-10 flex items-center gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">{question.topic}</span>
        <span className="text-zinc-800">•</span>
        <span className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
          question.difficulty.toLowerCase() === 'hard' ? 'text-rose-500' : 'text-zinc-500'
        }`}>{question.difficulty}</span>
      </div>

      <h1 className="text-2xl font-medium text-white mb-8 tracking-tight">{question.title}</h1>

      <div className="prose prose-zinc prose-invert max-w-none mb-12">
        <div 
          className="text-[16px] text-zinc-300 leading-relaxed font-normal mathjax-container tex2jax_process selection:bg-[#5e6ad2]/40"
          dangerouslySetInnerHTML={{ __html: question.task }} 
        />
      </div>

      {visualizationUrl && (
        <div className="mb-12">
          <div className="rounded-xl overflow-hidden border border-[#1d1d20] bg-black animate-in zoom-in-95 duration-700 pointer-events-none">
            <img src={visualizationUrl} className="w-full opacity-90 select-none" alt="Technical Schematic" />
          </div>
          <div className="mt-3 flex items-center justify-center gap-1.5 opacity-40">
            <AlertCircle className="w-2.5 h-2.5 text-zinc-500" />
            <p className="text-[9px] font-medium text-zinc-500 uppercase tracking-[0.15em] select-none">
              AI-generated schematic: details may be inaccurate
            </p>
          </div>
        </div>
      )}
    </div>
  );
});

// Memoized hint to prevent LaTeX reset on typing in the answer box
const MemoizedHint = React.memo(({ hint, isVisible }: { hint: string, isVisible: boolean }) => {
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible && (window as any).MathJax && hintRef.current) {
      (window as any).MathJax.typesetPromise?.([hintRef.current]).catch(() => {});
    }
  }, [isVisible, hint]);

  if (!isVisible) return null;

  return (
    <div ref={hintRef} className="mt-4 p-5 bg-[#0c0c0e] border border-[#1d1d20] rounded-lg text-sm text-zinc-400 leading-relaxed mathjax-container tex2jax_process animate-in fade-in duration-300">
      <div dangerouslySetInnerHTML={{ __html: hint }} />
    </div>
  );
});

const QuestionView: React.FC<Props> = ({ question, onAnswer, visualizationUrl }) => {
  const [showHint, setShowHint] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  useEffect(() => {
    setShowHint(false);
    setUserInput('');
    setFeedback(null);
  }, [question]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userInput.trim() || feedback === 'correct') return;
    
    const isCorrect = userInput.trim().toLowerCase() === question.answer.trim().toLowerCase();
    
    if (isCorrect) {
      setFeedback('correct');
      setTimeout(() => onAnswer(true), 1200);
    } else {
      setFeedback('incorrect');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserInput(e.target.value);
    if (feedback === 'incorrect') {
      setFeedback(null);
    }
  };

  const handleSkip = () => {
    onAnswer(false);
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
      <StaticQuestionContent question={question} visualizationUrl={visualizationUrl} />

      <div className="pt-8 border-t border-[#1d1d20]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={userInput}
              autoFocus
              onChange={handleInputChange}
              placeholder="Enter answer..."
              disabled={feedback === 'correct'}
              className="flex-1 bg-[#121214] border border-[#1d1d20] rounded-md px-4 py-2.5 text-sm text-white focus:outline-none focus:border-zinc-500 disabled:opacity-50 transition-colors font-mono"
            />
            <button
              type="submit"
              disabled={!userInput.trim() || feedback === 'correct'}
              className="px-6 py-2.5 bg-white text-black hover:bg-zinc-200 disabled:opacity-50 rounded-md font-medium text-sm transition-all flex items-center gap-2"
            >
              Verify <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {feedback && (
            <div className={`p-4 rounded-md flex items-center justify-between animate-in fade-in slide-in-from-top-2 ${
              feedback === 'correct' ? 'bg-[#10b981]/10 text-[#10b981]' : 'bg-[#ef4444]/10 text-[#ef4444]'
            }`}>
              <div className="flex items-center gap-3">
                {feedback === 'correct' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                <span className="text-[12px] font-medium">
                  {feedback === 'correct' ? 'Correct' : 'Incorrect. Try again.'}
                </span>
              </div>
              
              {feedback === 'incorrect' && (
                <button 
                  type="button"
                  onClick={handleSkip}
                  className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors"
                >
                  Skip Question <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </form>

        <div className="flex items-center gap-4 mt-6">
          <button
            onClick={() => setShowHint(!showHint)}
            className="flex items-center gap-2 text-xs font-medium text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <Lightbulb className={`w-3.5 h-3.5 ${showHint ? 'text-[#5e6ad2] fill-[#5e6ad2]/20' : ''}`} />
            {showHint ? 'Hide Hint' : 'Show Hint'}
          </button>
          
          {/* Permanent skip option for difficult questions */}
          {!feedback && (
            <button
              onClick={handleSkip}
              className="text-xs font-medium text-zinc-700 hover:text-zinc-500 transition-colors"
            >
              Skip
            </button>
          )}
        </div>

        <MemoizedHint hint={question.hint} isVisible={showHint} />
      </div>
    </div>
  );
};

export default QuestionView;
