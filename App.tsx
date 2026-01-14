
import React, { useState, useEffect, useMemo } from 'react';
import { Question, QuizState } from './types';
import { parseQuestionsFromHtml } from './parser';
import QuestionView from './components/QuestionView';
import AIAgent from './components/AIAgent';
import QuizHeader from './components/QuizHeader';
import { LayoutGrid, Hash, ChevronRight } from 'lucide-react';

const App: React.FC = () => {
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [filteredQuestions, setFilteredQuestions] = useState<Question[]>([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [isLoading, setIsLoading] = useState(true);
  const [visualizations, setVisualizations] = useState<Record<string, string>>({});
  const [isAssistantVisible, setIsAssistantVisible] = useState(true);
  
  const [state, setState] = useState<QuizState>({
    currentQuestionIndex: 0,
    score: 0,
    userAnswers: {},
    isFinished: false,
    isStarted: false,
  });

  const [activeTopic, setActiveTopic] = useState<string>('All');

  useEffect(() => {
    const loadFiles = async () => {
      try {
        // Attempt to load up to 100 potential question files in parallel
        // This handles cases where indices are non-sequential (e.g. 2, 4, 7 exist but 1, 3 do not)
        const fileIndices = Array.from({ length: 100 }, (_, i) => i + 1);
        
        const fetchResults = await Promise.all(
          fileIndices.map(async (index) => {
            const path = `data/questions_${index}.html`;
            try {
              const response = await fetch(path);
              if (response.ok) {
                const html = await response.text();
                return { path, html };
              }
            } catch (err) {
              // Silently ignore individual fetch errors
            }
            return null;
          })
        );

        let aggregated: Question[] = [];
        fetchResults.forEach((result) => {
          if (result) {
            const parsed = parseQuestionsFromHtml(result.html, result.path);
            aggregated = [...aggregated, ...parsed];
          }
        });

        // Use a Map to ensure unique questions based on ID
        setAllQuestions(Array.from(new Map(aggregated.map(q => [q.id, q])).values()));
      } catch (error) {
        console.error("Failed to load question library:", error);
      } finally { 
        setTimeout(() => setIsLoading(false), 800); 
      }
    };
    loadFiles();
  }, []);

  const topics = useMemo(() => {
    const unique = Array.from(new Set(allQuestions.map(q => q.topic))).filter(Boolean);
    return ['All', ...unique].sort();
  }, [allQuestions]);

  const startQuiz = (topicFilter: string) => {
    let filtered = [...allQuestions];
    if (topicFilter !== 'All') {
      filtered = filtered.filter(q => q.topic.toLowerCase() === topicFilter.toLowerCase());
    }
    if (selectedDifficulty !== 'All') {
      filtered = filtered.filter(q => q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase());
    }
    if (filtered.length === 0) return;

    setFilteredQuestions(filtered.sort(() => Math.random() - 0.5));
    setActiveTopic(topicFilter);
    setState(prev => ({ ...prev, isStarted: true, currentQuestionIndex: 0, score: 0, isFinished: false }));
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-4 h-4 rounded-full bg-[#5e6ad2] animate-pulse" />
      </div>
    );
  }

  if (!state.isStarted) {
    return (
      <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col items-center">
        <header className="w-full max-w-5xl h-16 flex items-center justify-between px-8 border-b border-[#1d1d20]">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#5e6ad2]" />
            <span className="text-[14px] font-medium tracking-tight">QuantQuiz</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex bg-[#121214] p-1 rounded-md border border-[#1d1d20]">
              {['All', 'Easy', 'Medium', 'Hard'].map(d => (
                <button
                  key={d}
                  onClick={() => setSelectedDifficulty(d)}
                  className={`px-3 py-1 text-[11px] font-medium rounded transition-all ${
                    selectedDifficulty === d ? 'bg-[#1d1d20] text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </header>

        <main className="w-full max-w-5xl px-8 py-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {topics.map(topic => (
              <button
                key={topic}
                onClick={() => startQuiz(topic)}
                className="group p-5 bg-[#0c0c0e] border border-[#1d1d20] hover:border-zinc-700 rounded-lg text-left flex flex-col justify-between h-36 transition-all"
              >
                <div className="flex justify-between items-start">
                  <LayoutGrid className="w-4 h-4 text-zinc-600 group-hover:text-zinc-400" />
                  <span className="text-[10px] font-mono text-zinc-600">
                    {allQuestions.filter(q => topic === 'All' || q.topic === topic).length}
                  </span>
                </div>
                <div>
                  <h3 className="text-[14px] font-medium text-zinc-200 capitalize">{topic}</h3>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] text-zinc-600 uppercase tracking-widest font-semibold">Practice Set</span>
                    <ChevronRight className="w-3 h-3 text-zinc-800" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (state.isFinished) {
    return (
      <div className="h-screen bg-[#09090b] flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95">
        <h2 className="text-xl font-medium mb-1">Session Complete</h2>
        <p className="text-zinc-500 text-sm mb-8">Score: {state.score}/{filteredQuestions.length}</p>
        <div className="flex gap-2">
          <button onClick={() => startQuiz(activeTopic)} className="px-6 py-2 bg-white text-black rounded-md text-sm font-medium hover:bg-zinc-200">Restart</button>
          <button onClick={() => setState(p => ({...p, isStarted: false}))} className="px-6 py-2 bg-[#121214] border border-[#1d1d20] text-zinc-300 rounded-md text-sm font-medium hover:bg-[#1d1d20]">Menu</button>
        </div>
      </div>
    );
  }

  const currentQuestion = filteredQuestions[state.currentQuestionIndex];

  return (
    <div className="h-screen bg-[#09090b] flex flex-col overflow-hidden">
      <QuizHeader 
        currentIndex={state.currentQuestionIndex} 
        total={filteredQuestions.length} 
        score={state.score} 
        topic={activeTopic}
        isAssistantVisible={isAssistantVisible}
        onToggleAssistant={() => setIsAssistantVisible(!isAssistantVisible)}
        onBack={() => setState(p => ({...p, isStarted: false}))}
      />
      <main className={`flex-1 grid grid-cols-1 transition-all duration-300 ease-in-out overflow-hidden ${isAssistantVisible ? 'lg:grid-cols-[1fr_360px]' : 'lg:grid-cols-1'}`}>
        <section className="overflow-y-auto custom-scrollbar bg-[#09090b]">
          <div className="max-w-3xl mx-auto px-8 py-16 md:px-12">
            <QuestionView 
              question={currentQuestion} 
              onAnswer={(correct) => setState(prev => ({
                ...prev,
                score: correct ? prev.score + 1 : prev.score,
                currentQuestionIndex: Math.min(prev.currentQuestionIndex + 1, filteredQuestions.length - 1),
                isFinished: prev.currentQuestionIndex + 1 >= filteredQuestions.length
              }))}
              visualizationUrl={visualizations[currentQuestion?.id]}
            />
          </div>
        </section>
        <aside className={`border-l border-[#1d1d20] bg-[#0c0c0e] h-full overflow-hidden transition-all duration-300 ease-in-out ${isAssistantVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full lg:w-0 lg:border-0'}`}>
          <div className="w-[360px] h-full">
            <AIAgent 
              question={currentQuestion} 
              onVisualize={(url) => setVisualizations(v => ({ ...v, [currentQuestion.id]: url }))}
            />
          </div>
        </aside>
      </main>
    </div>
  );
};

export default App;
