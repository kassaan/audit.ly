import { useState, useEffect, useRef } from 'react';
import { Tag, Task, TimelineBlock, Habit } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Sparkles,
  Trash2,
  Brain,
  Bot,
  User,
  Loader2,
  Activity,
  AlertCircle
} from 'lucide-react';
import Markdown from 'react-markdown';

interface AIAnalystProps {
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  timelineBlocks: TimelineBlock[];
}

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export default function AIAnalyst({ tags, tasks, habits, timelineBlocks }: AIAnalystProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Load chat history from localstorage on mount
  useEffect(() => {
    const cached = localStorage.getItem('time_audit_analyst_chat_history');
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const mapped = parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }));
        setMessages(mapped);
      } catch (err) {
        console.error('Failed to parse cached chat history', err);
      }
    } else {
      // Set default greetings
      const introMessage: ChatMessage = {
        id: 'system-intro',
        role: 'model',
        text: `Hello! I am your **AI Time Analyst**. 

I have live, real-time access to your persistent time data ledger, which currently contains:
* **${timelineBlocks.length} Daily Timeline Gaps & Slots** (15-minute continuous grid tracking)
* **${tasks.length} Configured Tasks** (complete with your pre-task procrastination profiles and post-task emotional reflections)
* **${habits.length} Compliancy Habits** (including consecutive streaks and active rituals)
* **${tags.length} Active Domains** (life categories defining your attention coordinates)

Ask me anything about your attention leakage, procrastination friction, cognitive habits, or balance metrics. I am here to help you turn raw time auditing into deep self-realization.`,
        timestamp: new Date()
      };
      setMessages([introMessage]);
    }
  }, [tags.length, tasks.length, habits.length, timelineBlocks.length]);

  // Sync to localstorage
  const saveHistory = (msgs: ChatMessage[]) => {
    localStorage.setItem('time_audit_analyst_chat_history', JSON.stringify(msgs));
  };

  // Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `m-usr-${Date.now()}`,
      role: 'user',
      text: textToSend.trim(),
      timestamp: new Date()
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    saveHistory(updatedMessages);
    setInputText('');
    setIsLoading(true);
    setErrorStatus(null);

    // Prepare history and context for the API call
    const chatHistory = updatedMessages.slice(0, -1).map(m => ({
      role: m.role,
      text: m.text
    }));

    const dataContext = {
      tags: tags.map(t => ({ id: t.id, name: t.name, color: t.color })),
      tasks: tasks.map(t => ({
        title: t.title,
        completed: t.completed,
        totalSeconds: t.totalSeconds,
        prePsychState: t.prePsychState,
        postPsychState: t.postPsychState,
        tagId: t.tagId
      })),
      habits: habits.map(h => ({
        title: h.title,
        streak: h.streak,
        completedToday: h.completedToday,
        description: h.description
      })),
      timelineBlocks: timelineBlocks.map(b => ({
        title: b.title,
        type: b.type,
        startTime: b.startTime,
        endTime: b.endTime,
        tagId: b.tagId,
        date: b.date
      }))
    };

    try {
      const response = await fetch('/api/analyst/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg.text,
          history: chatHistory,
          context: dataContext
        })
      });

      if (!response.ok) {
        throw new Error(`Failed with status ${response.status}`);
      }

      const data = await response.json();
      
      const modelMsg: ChatMessage = {
        id: `m-bot-${Date.now()}`,
        role: 'model',
        text: data.text,
        timestamp: new Date()
      };

      const finalMessages = [...updatedMessages, modelMsg];
      setMessages(finalMessages);
      saveHistory(finalMessages);
    } catch (err: any) {
      console.error('Chat error:', err);
      setErrorStatus(err.message || 'Network latency issue. Ensure the server is online and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    const confirmed = window.confirm('Are you sure you want to clear your conversation history?');
    if (!confirmed) return;
    
    // Clear and reboot with greeting
    localStorage.removeItem('time_audit_analyst_chat_history');
    const intro: ChatMessage = {
      id: 'system-intro-reboot',
      role: 'model',
      text: `Conversation ledger purged. Ready for a clean analysis session. How can I assist you with your audited day?`,
      timestamp: new Date()
    };
    setMessages([intro]);
  };

  const suggestPrompts = [
    {
      title: 'Attention Audit',
      query: 'Check my recorded daily timeline blocks. Where am I experiencing the highest attention leaks or gaps today?'
    },
    {
      title: 'Procrastination loops',
      query: 'Analyze the emotional pre/post states of my tasks. What anxiety-procrastination traps can you diagnose?'
    },
    {
      title: 'Habit compliance',
      query: 'Evaluate my habit streaks and completed rituals. How can I restructure my cues to strengthen consistency?'
    },
    {
      title: 'Wasted time mapping',
      query: 'I want a strategic breakdown of my day. What simple architectural shifts would restore 1 hour of deep focus?'
    }
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-130px)] max-h-[820px] min-h-[500px] rounded-2xl border border-neutral-200 bg-white shadow-sm overflow-hidden dark:border-neutral-800 dark:bg-neutral-900" id="ai-analyst-panel">
      
      {/* Bot Chat Header */}
      <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50 dark:bg-neutral-950 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400">
            <Brain className="h-5 w-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5 font-sans">
              AI Cognitive Analyst
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" title="System synchronizing with real-time state"></span>
            </h2>
            <p className="text-[11px] text-neutral-450 dark:text-neutral-400 leading-none mt-1 font-sans">
              Empathetic cybernetic analysis of your time ledger, emotion-task pairings, and habit loops.
            </p>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 dark:text-neutral-500 dark:hover:text-neutral-300 dark:hover:bg-neutral-800 transition-colors"
          title="Reset conversation Ledger"
          id="btn-clear-chat-ledger"
        >
          <Trash2 className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Messages Stream Container */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 min-h-0 bg-white dark:bg-neutral-900 scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex items-start gap-3 max-w-[85%] ${
                msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
              }`}
            >
              <div className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center text-xs font-semibold ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
              }`}>
                {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4 text-indigo-500" />}
              </div>

              <div className={`rounded-2xl px-4 py-3 text-xs leading-relaxed font-sans shadow-3xs ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white rounded-tr-none'
                  : 'bg-neutral-50/80 text-neutral-800 border border-neutral-100 rounded-tl-none dark:bg-neutral-950/40 dark:border-neutral-850 dark:text-neutral-200'
              }`}>
                <div className="prose prose-neutral dark:prose-invert prose-xs max-w-none break-words">
                  <Markdown>{msg.text}</Markdown>
                </div>
                <div className={`text-[9px] mt-1.5 opacity-60 font-mono text-right ${
                  msg.role === 'user' ? 'text-indigo-200' : 'text-neutral-400'
                }`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 max-w-[85%]"
          >
            <div className="h-8 w-8 rounded-lg bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300 shrink-0 flex items-center justify-center">
              <Bot className="h-4 w-4 text-indigo-500 animate-spin" />
            </div>
            <div className="rounded-2xl px-4 py-3 bg-neutral-50/80 text-neutral-800 border border-neutral-100 rounded-tl-none dark:bg-neutral-1000 dark:border-neutral-850 dark:text-neutral-200 flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 text-indigo-500 animate-spin" />
              <span className="text-xs font-sans text-neutral-450 dark:text-neutral-400">
                Cognitive model auditing ledger patterns...
              </span>
            </div>
          </motion.div>
        )}

        {errorStatus && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-100 text-rose-800 text-xs flex items-center gap-2.5 dark:bg-rose-950/20 dark:border-rose-900/30 dark:text-rose-450 font-sans">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-500" />
            <div className="flex-1">
              <p className="font-semibold">Analysis Interrupted</p>
              <p className="text-[10px] opacity-90 mt-0.5">{errorStatus}</p>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Suggestion Prompt Chips */}
      {messages.length <= 1 && !isLoading && (
        <div className="px-5 py-3 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/10">
          <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2 flex items-center gap-1 font-sans">
            <Sparkles className="h-3 w-3 text-indigo-500" />
            Select an aspect of your day to analyze:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {suggestPrompts.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip.query)}
                className="text-left px-3 py-2 bg-white border border-neutral-200 hover:border-indigo-400 dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-indigo-500 rounded-xl transition-all shadow-3xs cursor-pointer focus:outline-none flex flex-col justify-center"
              >
                <div className="text-[10px] font-bold text-neutral-700 dark:text-neutral-300 font-sans">
                  {chip.title}
                </div>
                <div className="text-[9px] text-neutral-400 truncate w-full mt-0.5 font-sans">
                  {chip.query}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input controls form */}
      <div className="p-4 border-t border-neutral-100 bg-neutral-50 dark:bg-neutral-950 dark:border-neutral-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            required
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading}
            placeholder={
              isLoading 
                ? "Ledger analysis in progress..." 
                : "Ask me to find gaps, procrastination reasons, habits tracking advice..."
            }
            className="flex-1 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-xs text-neutral-800 placeholder-neutral-450 focus:border-indigo-550 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-indigo-500 font-sans"
            id="chat-text-input"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className={`px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center transition-all shadow-sm shrink-0 cursor-pointer ${
              (!inputText.trim() || isLoading) ? 'opacity-50 cursor-not-allowed' : ''
            }`}
            id="btn-chat-send"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>

        <p className="text-[10px] text-neutral-400 text-center mt-2.5 font-sans flex items-center justify-center gap-1.5 opacity-80">
          <Activity className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          Your daily calendar, psychological notes, and active habit vectors are compressed and analyzed server-side.
        </p>
      </div>

    </div>
  );
}
