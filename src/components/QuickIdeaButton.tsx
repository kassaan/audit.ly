/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lightbulb, X, Check, Inbox } from 'lucide-react';
import { Idea } from '../types';

interface QuickIdeaButtonProps {
  onAddIdea: (title: string, content: string) => void;
}

export default function QuickIdeaButton({ onAddIdea }: QuickIdeaButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [feedback, setFeedback] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    onAddIdea(title.trim(), content.trim());
    setTitle('');
    setContent('');
    setFeedback(true);
    
    setTimeout(() => {
      setFeedback(false);
      setIsOpen(false);
    }, 1200);
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="mb-4 w-80 md:w-96 rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
            id="quick-idea-panel"
          >
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
              <div className="flex items-center gap-2 text-amber-500 font-sans font-semibold">
                <Lightbulb className="h-5 w-5" />
                <span>Quick Capturing Thought</span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                id="close-quick-idea"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {feedback ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-8 text-emerald-500"
              >
                <div className="rounded-full bg-emerald-50 p-2 dark:bg-emerald-950/40">
                  <Check className="h-8 w-8" />
                </div>
                <p className="mt-2 text-sm font-medium font-sans">Seeded into Ideas Inbox!</p>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <label htmlFor="idea-title" className="block text-xs font-medium text-neutral-500 font-sans mb-1">
                    What's on your mind?
                  </label>
                  <input
                    id="idea-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Enter an raw idea, flash of insight..."
                    className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-amber-500 dark:focus:bg-neutral-900"
                    autoFocus
                  />
                </div>
                <div>
                  <label htmlFor="idea-content" className="block text-xs font-medium text-neutral-500 font-sans mb-1">
                    Context / Extended Details (Optional)
                  </label>
                  <textarea
                    id="idea-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Add brief details before the insight fades..."
                    rows={3}
                    className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-amber-500 dark:focus:bg-neutral-900"
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="flex items-center gap-1.5 text-xs text-neutral-400 font-mono">
                    <Inbox className="h-3.5 w-3.5" />
                    Lands in Unassigned Inbox
                  </span>
                  <button
                    type="submit"
                    className="rounded-lg bg-neutral-900 px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 font-sans transition-colors"
                    id="save-quick-idea"
                  >
                    Offload Idea
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        id="quick-idea-floating-btn"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="flex items-center gap-2 rounded-full bg-amber-500 px-5 py-3.5 text-white shadow-lg hover:bg-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 font-sans font-medium text-sm transition-shadow cursor-pointer"
      >
        <Lightbulb className="h-5 w-5 animate-pulse" />
        <span>💡 Quick Idea</span>
      </motion.button>
    </div>
  );
}
