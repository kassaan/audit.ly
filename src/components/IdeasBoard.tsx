/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tag, Task, Idea } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Inbox,
  ArrowRight,
  Sparkles,
  Link,
  Tag as TagIcon,
  Trash2,
  ListRestart,
  HelpCircle,
  FolderDot,
  X,
  Plus
} from 'lucide-react';

interface IdeasBoardProps {
  tags: Tag[];
  tasks: Task[];
  ideas: Idea[];
  onAssignIdeaTag: (ideaId: string, tagId: string | null) => void;
  onLinkIdeaToTask: (ideaId: string, taskId: string | undefined) => void;
  onConvertIdeaToTask: (idea: Idea) => void;
  onDeleteIdea: (ideaId: string) => void;
  onUpdateIdeaDetail: (ideaId: string, title: string, content: string, checklists?: { id: string; text: string; checked: boolean }[]) => void;
  onAddIdea: (title: string, content: string, tagId: string | null) => void;
}

export default function IdeasBoard({
  tags,
  tasks,
  ideas,
  onAssignIdeaTag,
  onLinkIdeaToTask,
  onConvertIdeaToTask,
  onDeleteIdea,
  onUpdateIdeaDetail,
  onAddIdea
}: IdeasBoardProps) {
  const [activeTab, setActiveTab] = useState<'board' | 'inbox'>('board');
  const [draggedIdeaId, setDraggedIdeaId] = useState<string | null>(null);

  // Modal / Pop-up Editing States
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editChecklists, setEditChecklists] = useState<{ id: string; text: string; checked: boolean }[]>([]);
  const [creatingIdeaTagId, setCreatingIdeaTagId] = useState<string | null | undefined>(undefined);

  // Filter ideas by status
  const inboxIdeas = ideas.filter((idea) => idea.tagId === null && idea.status !== 'converted');
  const assignedIdeas = ideas.filter((idea) => idea.tagId !== null && idea.status !== 'converted');

  // Drag and drop mechanics using lightweight native HTML5 API
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedIdeaId(id);
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDrop = (e: React.DragEvent, targetTagId: string | null) => {
    e.preventDefault();
    const ideaId = e.dataTransfer.getData('text/plain') || draggedIdeaId;
    if (ideaId) {
      onAssignIdeaTag(ideaId, targetTagId);
    }
    setDraggedIdeaId(null);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Open modal callback
  const handleOpenEditModal = (idea: Idea) => {
    setEditingIdeaId(idea.id);
    setEditTitle(idea.title);
    setEditContent(idea.content || '');
    setEditChecklists(idea.checklists || []);
  };

  const handleAddChecklistLine = () => {
    const newLine = {
      id: `check-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      text: '',
      checked: false
    };
    setEditChecklists([...editChecklists, newLine]);
  };

  const handleUpdateChecklistText = (id: string, text: string) => {
    setEditChecklists(editChecklists.map(line => line.id === id ? { ...line, text } : line));
  };

  const handleToggleChecklistStatus = (id: string) => {
    setEditChecklists(editChecklists.map(line => line.id === id ? { ...line, checked: !line.checked } : line));
  };

  const handleRemoveChecklistLine = (id: string) => {
    setEditChecklists(editChecklists.filter(line => line.id !== id));
  };

  const handleSaveChanges = () => {
    if (creatingIdeaTagId !== undefined) {
      onAddIdea(editTitle.trim() || 'New Idea', editContent.trim(), creatingIdeaTagId);
      setCreatingIdeaTagId(undefined);
    } else if (editingIdeaId) {
      onUpdateIdeaDetail(editingIdeaId, editTitle.trim(), editContent.trim(), editChecklists);
      setEditingIdeaId(null);
    }
  };

  return (
    <div className="space-y-6 py-2" id="ideas-board-tab">
      {/* Upper Headers navigation (NO unstructured titles or subtitle texts) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-100 pb-4 dark:border-neutral-800">
        <div>
        </div>

        <div className="flex bg-neutral-100 p-1 rounded-xl dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800">
          <button
            onClick={() => setActiveTab('board')}
            className={`px-4 py-2 text-xs font-sans font-semibold rounded-lg transition-all cursor-pointer ${
              activeTab === 'board'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
            }`}
          >
            Categorized Kanban Board
          </button>
          <button
            onClick={() => setActiveTab('inbox')}
            className={`px-4 py-1.8 text-xs font-sans font-semibold rounded-lg transition-all relative cursor-pointer ${
              activeTab === 'inbox'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400'
            }`}
          >
            Unassigned Inbox View
            {inboxIdeas.length > 0 && (
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-amber-500 text-[10px] text-white flex items-center justify-center font-bold">
                {inboxIdeas.length}
              </span>
            )}
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'inbox' ? (
          /* SIMPLE ROW INBOX VIEW */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-3"
            id="ideas-inbox-stage"
          >
            <div className="flex items-center gap-2 text-neutral-400 font-mono text-xs uppercase mb-1">
              <Inbox className="h-4 w-4" />
              <span>Captured sparks requiring domain definitions ({inboxIdeas.length})</span>
            </div>

            {inboxIdeas.length === 0 ? (
              <div className="border-2 border-dashed border-neutral-200 rounded-2xl py-12 px-4 text-center text-neutral-400 dark:border-neutral-800">
                <Inbox className="h-10 w-10 text-neutral-300 mx-auto mb-2" />
                <p className="text-sm font-sans font-semibold text-neutral-700 dark:text-neutral-200">Inbox is empty!</p>
                <p className="text-xs font-sans mt-0.5">Use the floating "💡 Quick Idea" button at the bottom screen anytime to capture thoughts.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {inboxIdeas.map((idea) => (
                  <div
                    key={idea.id}
                    className="p-5 bg-white border border-neutral-200 rounded-2xl shadow-xs dark:bg-neutral-900 dark:border-neutral-800 space-y-3 flex flex-col justify-between hover:border-indigo-200 transition-colors cursor-pointer interactive-card"
                    onClick={() => handleOpenEditModal(idea)}
                  >
                    <div className="space-y-2">
                      <h4 className="text-base font-bold text-neutral-900 dark:text-white font-sans flex items-center justify-between">
                        <span>{idea.title}</span>
                        {idea.checklists && idea.checklists.length > 0 && (
                          <span className="text-[10px] bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-1.5 py-0.5 rounded-full font-mono">
                            Checked: {idea.checklists.filter(c => c.checked).length}/{idea.checklists.length}
                          </span>
                        )}
                      </h4>
                      {idea.content && (
                        <p className="text-xs text-neutral-500 font-sans leading-relaxed truncate-3-lines">
                          {idea.content}
                        </p>
                      )}
                    </div>

                    <div 
                      className="border-t border-neutral-100 pt-3 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      onClick={(e) => e.stopPropagation()} // retain option interactions
                    >
                      {/* Set category dropdown */}
                      <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-sans">
                        <TagIcon className="h-3.5 w-3.5" />
                        <select
                          onChange={(e) => onAssignIdeaTag(idea.id, e.target.value || null)}
                          defaultValue=""
                          className="bg-neutral-50 border border-neutral-200 px-2 py-1 rounded focus:outline-none focus:border-indigo-500 dark:bg-neutral-950 dark:border-neutral-800 text-xs truncate max-w-[120px]"
                        >
                          <option value="">Define Tag...</option>
                          {tags.map((tag) => (
                            <option key={tag.id} value={tag.id}>
                              {tag.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onDeleteIdea(idea.id)}
                          className="p-1.5 text-neutral-400 hover:text-red-500 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Discard idea"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        ) : (
          /* INTEGRATED KANBAN BOARD VIEW WITH LIVE NATIVE HTML5 DRAG & DROP */
          /* Scroll-friendly responsive structure flow underneath */
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 min-w-0"
            id="kanban-stage"
          >
            {/* Column 1: Unassigned/Inbox */}
            <div
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, null)}
              className="flex flex-col rounded-2xl border p-4 shrink-0 min-h-[420px] max-h-[600px] overflow-y-auto shadow-xs cursor-pointer hover:border-amber-300 transition-colors scrollbar-thin scrollbar-thumb-amber-200"
                onClick={() => {
                  setCreatingIdeaTagId(null);
                  setEditTitle('');
                  setEditContent('');
                  setEditChecklists([]);
                }}
              style={{ backgroundColor: 'rgba(245, 158, 11, 0.035)', borderColor: 'rgba(245, 158, 11, 0.15)' }}
            >
              <div className="flex items-center justify-between gap-1 pb-3 mb-3 border-b border-dashed border-neutral-200 dark:border-neutral-800">
                <div className="flex items-center gap-1.5 font-sans font-bold text-neutral-700 dark:text-neutral-300">
                  <Inbox className="h-4 w-4 text-amber-500" />
                  <span className="text-xs">Inbox / Unassigned</span>
                </div>
                <span className="bg-neutral-200/80 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400 px-2 py-0.5 rounded-full text-[10px] font-bold font-mono">
                  {inboxIdeas.length}
                </span>
              </div>

              <div className="flex-1 space-y-3">
                {inboxIdeas.map((idea) => (
                  <IdeaCard
                    key={idea.id}
                    idea={idea}
                    onDragStart={handleDragStart}
                    onDelete={onDeleteIdea}
                    onClickCard={() => handleOpenEditModal(idea)}
                    color="#f59e0b"
                  />
                ))}
              </div>
            </div>

            {/* Columns 2+: Domain Tag Lists with custom Colors */}
            {tags.map((tag) => {
              const tagIdeas = assignedIdeas.filter((idea) => idea.tagId === tag.id);
              return (
                <div
                  key={tag.id}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, tag.id)}
                  className="flex flex-col rounded-2xl border p-4 shrink-0 min-h-[420px] max-h-[600px] overflow-y-auto shadow-xs cursor-pointer hover:shadow-md transition-all scrollbar-thin scrollbar-thumb-neutral-200 dark:scrollbar-thumb-neutral-700"
                  onClick={() => {
                    setCreatingIdeaTagId(tag.id);
                    setEditTitle('');
                    setEditContent('');
                    setEditChecklists([]);
                  }}
                  style={{ 
                    backgroundColor: `${tag.color}0a`,
                    borderColor: `${tag.color}25`
                  }}
                >
                  <div className="flex items-center justify-between gap-1 pb-3 mb-3 border-b border-dashed border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center gap-1.5 font-sans font-extrabold text-neutral-800 dark:text-neutral-200">
                      <FolderDot className="h-4 w-4 shrink-0" style={{ color: tag.color }} />
                      <span className="text-xs truncate max-w-[120px]">{tag.name}</span>
                    </div>
                    <span
                      style={{ backgroundColor: `${tag.color}18`, color: tag.color }}
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono"
                    >
                      {tagIdeas.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-3">
                    {tagIdeas.map((idea) => (
                      <IdeaCard
                        key={idea.id}
                        idea={idea}
                        onDragStart={handleDragStart}
                        onDelete={onDeleteIdea}
                        onClickCard={() => handleOpenEditModal(idea)}
                        color={tag.color}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* MAGNIFICENT POP-UP MODAL WINDOW FOR EDITING AN IDEA & POPULATING CHECKBOXES ON ANY LINE */}
      <AnimatePresence>
        {(editingIdeaId !== null || creatingIdeaTagId !== undefined) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            {/* Backdrop wrapper */}
            <div
              onClick={() => { setEditingIdeaId(null); setCreatingIdeaTagId(undefined); }}
              className="absolute inset-0 bg-neutral-900/60 backdrop-blur-sm"
            />

            {/* Modal Body Container */}
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.35 }}
              className="relative w-full max-w-5xl bg-white rounded-[2rem] border border-neutral-200 p-8 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 flex flex-col h-[85vh] overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-6 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="bg-indigo-100 dark:bg-indigo-500/20 p-2.5 rounded-2xl">
                    <Sparkles className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold font-sans text-neutral-900 dark:text-white tracking-tight">
                      {creatingIdeaTagId !== undefined ? 'Capture New Idea' : 'Refine Concept Insight'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Record spontaneous thoughts, drafts, and potential paths</p>
                  </div>
                </div>
                <button
                  onClick={() => { setEditingIdeaId(null); setCreatingIdeaTagId(undefined); }}
                  className="rounded-full p-2.5 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 dark:hover:text-neutral-200 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Form Content 2-Column Section */}
              <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-8 py-2">
                
                {/* Left Column (Main Data) */}
                <div className="flex flex-col space-y-5 h-full">
                  <div className="space-y-1.5 shrink-0">
                    <label className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest block font-sans">
                      Idea Name / Header
                    </label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="e.g., Dynamic Routing Optimization Rules"
                      className="w-full tracking-tight font-bold rounded-2xl border-2 border-transparent bg-neutral-100/70 px-4 py-3 text-base text-neutral-800 placeholder-neutral-400 focus:border-indigo-500/50 focus:bg-white focus:outline-none dark:bg-neutral-950/60 dark:text-neutral-100 dark:focus:border-indigo-500/50 dark:focus:bg-neutral-900 transition-all shadow-inner"
                    />
                  </div>

                  <div className="flex flex-col flex-1 space-y-1.5 min-h-0">
                    <label className="text-xs font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-widest block font-sans">
                      Details / General Context
                    </label>
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="Enter raw brainstorming notes, detailed specifications, or scattered thoughts..."
                      className="w-full flex-1 rounded-2xl border-2 border-transparent bg-neutral-100/70 px-5 py-4 text-sm text-neutral-700 placeholder-neutral-400 focus:border-indigo-500/50 focus:bg-white focus:outline-none dark:bg-neutral-950/60 dark:text-neutral-300 dark:focus:border-indigo-500/50 dark:focus:bg-neutral-900 resize-none transition-all shadow-inner leading-relaxed"
                    />
                  </div>
                </div>

                {/* Right Column (Checklists / Action Items) */}
                <div className="flex flex-col h-full bg-neutral-50/50 dark:bg-neutral-950/30 rounded-3xl border border-neutral-100 dark:border-neutral-800/60 p-5 overflow-hidden">
                  <div className="flex items-center justify-between pb-4 shrink-0 border-b border-neutral-100 dark:border-neutral-800/80 mb-4">
                    <div>
                      <span className="text-sm font-bold text-neutral-800 dark:text-neutral-200 block font-sans tracking-tight">
                        Breakdown Checklists
                      </span>
                      <span className="text-[10px] text-neutral-500 font-medium">({editChecklists.length} items logged)</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddChecklistLine}
                      className="flex items-center gap-1.5 text-xs bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20 dark:text-indigo-400 px-3 py-1.5 rounded-xl font-bold font-sans cursor-pointer transition-colors shadow-sm"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  {editChecklists.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-sm text-neutral-400 font-medium italic text-center max-w-[200px]">
                        No sub-items added yet. Start planning by adding a checkbox row.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 overflow-y-auto pr-2 pb-2 h-full scrollbar-thin scrollbar-thumb-neutral-200 dark:scrollbar-thumb-neutral-700">
                      {editChecklists.map((line) => (
                        <div
                          key={line.id}
                          className={`flex items-center gap-3 bg-white dark:bg-neutral-900 p-2.5 rounded-2xl border transition-all shadow-sm ${line.checked ? 'border-neutral-100 dark:border-neutral-800 opacity-60' : 'border-neutral-200 dark:border-neutral-700'}`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleChecklistStatus(line.id)}
                            className={`h-6 w-6 rounded-lg flex items-center justify-center shrink-0 border-2 transition-all cursor-pointer ${
                              line.checked
                                ? 'bg-indigo-500 border-indigo-500 text-white shadow-inner'
                                : 'bg-neutral-50/50 border-neutral-300 hover:border-indigo-400 dark:bg-neutral-800 dark:border-neutral-600'
                            }`}
                          >
                            {line.checked && (
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>

                          <input
                            type="text"
                            value={line.text}
                            onChange={(e) => handleUpdateChecklistText(line.id, e.target.value)}
                            placeholder="Type step details..."
                            className={`flex-1 text-sm bg-transparent focus:outline-none dark:text-neutral-200 font-medium ${
                              line.checked ? 'line-through text-neutral-400' : 'text-neutral-700'
                            }`}
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveChecklistLine(line.id)}
                            className="p-1.5 text-neutral-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg cursor-pointer transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Operations Footer */}
              <div className="flex items-center justify-end gap-3 pt-6 mt-4 shrink-0">
                <button
                  type="button"
                  onClick={() => { setEditingIdeaId(null); setCreatingIdeaTagId(undefined); }}
                  className="px-6 py-3 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-sm font-sans font-bold rounded-2xl dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-white cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveChanges}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white text-sm font-sans font-bold rounded-2xl flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/20 transition-all hover:-translate-y-0.5"
                >
                  <span>Save Insight</span>
                  <Sparkles className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* SUBCOMPONENT IDEA CARD TO SHRINK KANBAN RENDER TOKEN SIZE */
interface IdeaCardProps {
  key?: string;
  idea: Idea;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDelete: (id: string) => void;
  onClickCard: () => void;
  color?: string;
}

function IdeaCard({
  idea,
  onDragStart,
  onDelete,
  onClickCard,
  color
}: IdeaCardProps) {
  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, idea.id)}
      style={{ borderLeft: `4px solid ${color || '#f59e0b'}` }}
      className="p-3 bg-white border border-neutral-200 rounded-xl shadow-sm dark:bg-neutral-900 dark:border-neutral-800 cursor-grab active:cursor-grabbing hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/50 transition-all group flex items-start justify-between gap-2 interactive-card"
      onClick={(e) => {
        e.stopPropagation();
        onClickCard();
      }}
    >
      <h4 className="text-sm font-medium text-neutral-800 dark:text-neutral-200 font-sans leading-tight mt-0.5">
        {idea.title}
      </h4>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDelete(idea.id);
        }}
        className="opacity-0 group-hover:opacity-100 p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded cursor-pointer transition-all shrink-0"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
