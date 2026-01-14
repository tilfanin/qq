
import React from 'react';
import { ArrowLeft, ChevronRight, PanelRightClose, PanelRightOpen } from 'lucide-react';

interface Props {
  currentIndex: number;
  total: number;
  score: number;
  topic: string;
  isAssistantVisible: boolean;
  onToggleAssistant: () => void;
  onBack: () => void;
}

const QuizHeader: React.FC<Props> = ({ currentIndex, total, score, topic, isAssistantVisible, onToggleAssistant, onBack }) => {
  const progress = ((currentIndex + 1) / total) * 100;

  return (
    <header className="h-14 border-b border-[#1d1d20] px-6 flex items-center justify-between glass-panel sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <button 
          onClick={onBack} 
          className="text-zinc-500 hover:text-white transition-colors p-1"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 text-[12px] text-zinc-500 font-medium">
          <span className="opacity-50">Library</span>
          <ChevronRight className="w-3 h-3 opacity-30" />
          <span className="text-zinc-200 capitalize">{topic}</span>
        </div>
      </div>

      <div className="flex items-center gap-6">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <div className="w-24 h-1 bg-[#18181b] rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#5e6ad2] rounded-full transition-all duration-500" 
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-zinc-500">{currentIndex + 1} / {total}</span>
          </div>
          <div className="h-4 w-[1px] bg-[#1d1d20]" />
          <div className="text-[11px] font-mono text-zinc-500">
            <span className="text-[#5e6ad2]">Score:</span> {score}
          </div>
        </div>

        <div className="h-6 w-[1px] bg-[#1d1d20] hidden lg:block" />

        <button
          onClick={onToggleAssistant}
          className={`p-2 rounded-md transition-colors hidden lg:flex items-center gap-2 ${
            isAssistantVisible ? 'text-white bg-[#1d1d20]' : 'text-zinc-500 hover:text-white'
          }`}
          title={isAssistantVisible ? "Hide Assistant" : "Show Assistant"}
        >
          {isAssistantVisible ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRightOpen className="w-4 h-4" />
          )}
          <span className="text-[11px] font-medium hidden xl:inline">Assistant</span>
        </button>
      </div>
    </header>
  );
};

export default QuizHeader;
