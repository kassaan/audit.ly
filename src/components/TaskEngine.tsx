/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Tag, Task, Subtask } from '../types';
import { formatDuration, getLocalDateString } from '../utils/time';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Play,
  Square,
  Clock,
  ChevronDown,
  ChevronUp,
  Award,
  BookOpen,
  Trash2,
  CheckCircle,
  AlertCircle,
  ClipboardList,
  Smile,
  Heart,
  Eye,
  X,
  CalendarClock,
  Calendar
} from 'lucide-react';

interface TaskEngineProps {
  tags: Tag[];
  tasks: Task[];
  activeTaskTimer: { taskId: string; elapsedSeconds: number; startEpoch: number } | null;
  onAddTask: (task: Omit<Task, 'id' | 'totalSeconds' | 'status' | 'completed'>) => void;
  onDeleteTask: (taskId: string) => void;
  onStartTaskTimer: (task: Task, prePsych: string) => void;
  onFinishTaskTimer: (task: Task, postPsych: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onUpdateSubtaskInstructions: (taskId: string, subtaskId: string, instructions: string) => void;
  onAddSubtask: (taskId: string, subtaskTitle: string) => void;
  onCancelActiveTimer: () => void;
  onUpdateTaskSchedule?: (taskId: string, scheduledDate: string | undefined) => void;
  onReorderTasks?: (taskIds: string[]) => void;
}

export default function TaskEngine({
  tags,
  tasks,
  activeTaskTimer,
  onAddTask,
  onDeleteTask,
  onStartTaskTimer,
  onFinishTaskTimer,
  onToggleSubtask,
  onUpdateSubtaskInstructions,
  onAddSubtask,
  onCancelActiveTimer,
  onUpdateTaskSchedule,
  onReorderTasks
}: TaskEngineProps) {
  // Creation form states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [tagId, setTagId] = useState(tags[0]?.id || '');
  const [priority, setPriority] = useState<'High' | 'Med' | 'Low'>('Med');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number | ''>('');
  const [instructions, setInstructions] = useState('');
  const [subtasksList, setSubtasksList] = useState<{ title: string; instructions: string }[]>([]);

  // Subtask creation helper states
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newSubtaskInstruct, setNewSubtaskInstruct] = useState('');

  // Active Logger Dialog states
  const [promptingTask, setPromptingTask] = useState<Task | null>(null);
  const [promptType, setPromptType] = useState<'pre' | 'post' | null>(null);
  const [psychStateText, setPsychStateText] = useState('');

  // Expandable details states for individual tasks
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Completed-task detail viewer
  const [detailsTask, setDetailsTask] = useState<Task | null>(null);

  // Real-time adding subtasks for expanded item
  const [liveNewSubtaskTitles, setLiveNewSubtaskTitles] = useState<{ [taskId: string]: string }>({});

  // Clear completed confirmation
  const [confirmClearCompleted, setConfirmClearCompleted] = useState(false);

  // Drag and Drop tracking
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);

  const handleLiveAddSubtask = (taskId: string) => {
    const title = liveNewSubtaskTitles[taskId];
    if (title && title.trim()) {
      onAddSubtask(taskId, title.trim());
      setLiveNewSubtaskTitles(prev => ({ ...prev, [taskId]: '' }));
    }
  };

  // Active running timer locally displayed
  const currentActiveTask = activeTaskTimer ? tasks.find((t) => t.id === activeTaskTimer.taskId) : null;

  // Track subtasks being created
  const handleAddSubtaskDraft = () => {
    if (!newSubtaskTitle.trim()) return;
    setSubtasksList([...subtasksList, { title: newSubtaskTitle.trim(), instructions: newSubtaskInstruct.trim() }]);
    setNewSubtaskTitle('');
    setNewSubtaskInstruct('');
  };

  const handleRemoveSubtaskDraft = (index: number) => {
    setSubtasksList(subtasksList.filter((_, i) => i !== index));
  };

  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagId) return;

    onAddTask({
      title: title.trim(),
      tagId,
      priority,
      instructions: instructions.trim() || undefined,
      estimatedMinutes: estimatedMinutes === '' ? undefined : estimatedMinutes,
      subtasks: subtasksList.map((st, i) => ({
        id: `sub-${Date.now()}-${i}`,
        title: st.title,
        instructions: st.instructions || undefined,
        completed: false
      }))
    } as Omit<Task, 'id' | 'totalSeconds' | 'status' | 'completed'>);

    // Reset Form
    setTitle('');
    setInstructions('');
    setSubtasksList([]);
    setEstimatedMinutes('');
    setShowCreateForm(false);
  };

  // Begin Start Task Flow -> Open pre-task modal
  const handleTriggerStart = (task: Task) => {
    setPromptingTask(task);
    setPromptType('pre');
    setPsychStateText('');
  };

  // Begin Finish Task Flow -> Open post-task modal
  const handleTriggerFinish = (task: Task) => {
    setPromptingTask(task);
    setPromptType('post');
    setPsychStateText('');
  };

  // Submit Pre-Task state
  const handlePreTaskSubmit = () => {
    if (!promptingTask) return;
    onStartTaskTimer(promptingTask, psychStateText.trim() || 'No state recorded.');
    setPromptingTask(null);
    setPromptType(null);
    setPsychStateText('');
  };

  // Submit Post-Task state
  const handlePostTaskSubmit = () => {
    if (!promptingTask) return;
    onFinishTaskTimer(promptingTask, psychStateText.trim() || 'No state recorded.');
    setPromptingTask(null);
    setPromptType(null);
    setPsychStateText('');
  };

  // Auto-migration & Split Tasks
  const todayStr = getLocalDateString();
  
  useEffect(() => {
    if (onUpdateTaskSchedule) {
      tasks.filter(t => !t.completed && t.scheduledDate && t.scheduledDate < todayStr).forEach(t => {
        onUpdateTaskSchedule(t.id, undefined); // Auto-migrate to today
      });
    }
  }, [tasks, onUpdateTaskSchedule, todayStr]);

  const pendingTasks = tasks.filter((t) => !t.completed);
  pendingTasks.sort((a, b) => (a.order || 0) - (b.order || 0));

  const todayTasks = pendingTasks.filter((t) => !t.scheduledDate || t.scheduledDate === todayStr);
  const tomorrowTasks = pendingTasks.filter((t) => t.scheduledDate && t.scheduledDate > todayStr);

  const completedTasks = tasks.filter((t) => t.completed);

  const handleClearCompleted = () => {
    if (confirmClearCompleted) {
      completedTasks.forEach(t => onDeleteTask(t.id));
      setConfirmClearCompleted(false);
    } else {
      setConfirmClearCompleted(true);
      setTimeout(() => setConfirmClearCompleted(false), 3000);
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, taskId: string | null) => {
    e.preventDefault();
    setDragOverTaskId(taskId);
  };

  const handleDrop = (e: React.DragEvent, targetList: 'today' | 'tomorrow', targetTaskId: string | null) => {
    e.preventDefault();
    setDragOverTaskId(null);
    if (!draggedTaskId) return;

    const task = tasks.find(t => t.id === draggedTaskId);
    if (!task) return;

    const targetDate = targetList === 'tomorrow' ? (() => {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      return d.toISOString().split('T')[0];
    })() : undefined;

    if (task.scheduledDate !== targetDate && onUpdateTaskSchedule) {
      onUpdateTaskSchedule(task.id, targetDate);
    }

    if (onReorderTasks) {
      const listToUpdate = targetList === 'today' ? [...todayTasks] : [...tomorrowTasks];
      let reordered = listToUpdate.filter(t => t.id !== draggedTaskId);
      const draggedObj = pendingTasks.find(t => t.id === draggedTaskId);
      
      if (draggedObj) {
        if (targetTaskId) {
          const targetIndex = reordered.findIndex(t => t.id === targetTaskId);
          if (targetIndex !== -1) {
            reordered.splice(targetIndex, 0, draggedObj);
          } else {
            reordered.push(draggedObj);
          }
        } else {
          reordered.push(draggedObj);
        }
        onReorderTasks(reordered.map(t => t.id));
      }
    }
    setDraggedTaskId(null);
  };

const renderTaskCard = (task: Task) => {
    const taskTag = tags.find((t) => t.id === task.tagId);
    const isExpanded = expandedTaskId === task.id;
    const isThisActive = activeTaskTimer?.taskId === task.id;

    let ageColor = '';
    let ageTooltip = '';
    if (task.createdAt) {
      const days = Math.floor((new Date().getTime() - new Date(task.createdAt).getTime()) / (1000 * 60 * 60 * 24));
      if (days < 1) { ageColor = 'bg-emerald-500'; ageTooltip = 'Created today'; }
      else if (days < 4) { ageColor = 'bg-amber-500'; ageTooltip = `${days}d ago`; }
      else { ageColor = 'bg-rose-500'; ageTooltip = `${days}d ago`; }
    }

    return (
      <div
        key={task.id}
        draggable
        onDragStart={(e) => handleDragStart(e, task.id)}
        onDragOver={(e) => handleDragOver(e, task.id)}
        onDrop={(e) => {
          e.stopPropagation();
          handleDrop(e, task.scheduledDate && task.scheduledDate > todayStr ? 'tomorrow' : 'today', task.id);
        }}
        className={`rounded-xl border transition-all cursor-grab active:cursor-grabbing interactive-card ${
          isThisActive
            ? 'border-rose-300 bg-rose-50/10 shadow-xs dark:border-rose-950/30 dark:bg-rose-950/5'
            : dragOverTaskId === task.id
              ? 'border-indigo-400 border-t-4 bg-indigo-50/30 dark:bg-indigo-950/20'
              : 'border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 shadow-sm'
        }`}
      >
        <div className="p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 relative overflow-hidden">
          {ageColor && (
            <div 
              className={`absolute top-0 right-0 w-2 h-2 rounded-bl-lg ${ageColor}`}
              title={ageTooltip}
            />
          )}
          <div 
            onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
            className="space-y-1.5 min-w-0 flex-1 cursor-pointer select-none group/title"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-sans font-semibold rounded-md ${
                  task.priority === 'High'
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-450'
                    : task.priority === 'Med'
                      ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-450'
                      : 'bg-neutral-50 text-neutral-600 dark:bg-neutral-950 dark:text-neutral-400'
                }`}
              >
                <span className={`h-1.2 w-1.2 rounded-full ${
                  task.priority === 'High' ? 'bg-rose-500' : task.priority === 'Med' ? 'bg-amber-500' : 'bg-neutral-400'
                }`} />
                {task.priority}
              </span>
              {taskTag && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-850 text-neutral-600 dark:text-neutral-400">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: taskTag.color }} />
                  {taskTag.name}
                </span>
              )}
              {task.totalSeconds > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans bg-indigo-50/50 text-indigo-750 dark:bg-indigo-950/20 dark:text-indigo-400">
                  <Clock className="h-2.5 w-2.5 text-indigo-500" />
                  Clocked: {formatDuration(task.totalSeconds)}
                </span>
              )}
              {task.estimatedMinutes && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans bg-amber-50/50 text-amber-750 dark:bg-amber-950/20 dark:text-amber-400">
                  <Clock className="h-2.5 w-2.5 text-amber-500" />
                  est: {task.estimatedMinutes}m
                </span>
              )}
            </div>

            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 font-sans transition-colors flex items-center gap-2 group-hover/title:text-indigo-650 dark:group-hover/title:text-indigo-400">
              {task.title}
              <span className="text-neutral-400 shrink-0">
                {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            </h3>
          </div>

          <div className="flex items-center gap-2 justify-end sm:justify-start shrink-0 z-10">
            {isThisActive ? (
              <button
                onClick={(e) => { e.stopPropagation(); handleTriggerFinish(task); }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-sans font-semibold cursor-pointer active:scale-98 transition-all interactive-btn"
              >
                <Square className="h-3.5 w-3.5 fill-current animate-pulse" />
                <span>Finish</span>
              </button>
            ) : (
              <button
                onClick={(e) => { e.stopPropagation(); handleTriggerStart(task); }}
                disabled={activeTaskTimer !== null}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-sans font-semibold cursor-pointer transition-all ${
                  activeTaskTimer !== null
                    ? 'bg-neutral-50 text-neutral-400 cursor-not-allowed dark:bg-neutral-855 dark:text-neutral-600 border border-neutral-100 dark:border-neutral-800'
                    : 'bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 shadow-xs active:scale-98 interactive-btn'
                }`}
                title={activeTaskTimer !== null ? 'Another logging timer is currently active' : undefined}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Start Log</span>
              </button>
            )}
            
            <button
              onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}
              className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer transition-colors relative z-10"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Expandable checklist / instructions */}
        {isExpanded && (
          <div className="border-t border-neutral-100 dark:border-neutral-800 p-4 bg-neutral-50/50 dark:bg-neutral-950/20 space-y-4 cursor-default" onDragStart={(e) => {e.preventDefault(); e.stopPropagation();}}>
            {task.instructions && (
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-bold tracking-wider text-neutral-400 uppercase flex items-center gap-1">
                  <BookOpen className="h-3 w-3" />
                  Instructions
                </span>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 font-sans whitespace-pre-line bg-white dark:bg-neutral-900 p-3 rounded-xl border border-neutral-150 dark:border-neutral-800">
                  {task.instructions}
                </p>
              </div>
            )}

            {/* Subtasks checklists */}
            <div className="space-y-2">
              <span className="text-[10px] font-mono font-bold tracking-wider text-neutral-400 uppercase">
                Subtasks ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
              </span>

              {task.subtasks.length === 0 ? (
                <p className="text-xs text-neutral-400 italic">No subtasks associated with this task.</p>
              ) : (
                <div className="space-y-2">
                  {task.subtasks.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-start gap-3 p-3 rounded-xl border border-neutral-100 bg-white dark:bg-neutral-900 dark:border-neutral-800 shadow-3xs"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleSubtask(task.id, sub.id)}
                        className={`mt-0.5 h-4.5 w-4.5 rounded-md flex items-center justify-center shrink-0 border transition-all cursor-pointer ${
                          sub.completed
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'bg-white border-neutral-300 hover:border-indigo-400 dark:bg-neutral-900 dark:border-neutral-750 dark:hover:border-neutral-600'
                        }`}
                      >
                        {sub.completed && (
                          <svg className="w-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>
                      <div className="flex-1 min-w-0 space-y-1">
                        <span
                          className={`text-xs font-semibold font-sans block ${
                            sub.completed ? 'text-neutral-400 line-through' : 'text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          {sub.title}
                        </span>
                        {/* Subtask descriptive guidance card expansion */}
                        <div className="text-xs text-neutral-400">
                          {sub.instructions ? (
                            <p className="p-2 border border-neutral-100 rounded bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-950 mt-1 font-sans">
                              {sub.instructions}
                            </p>
                          ) : null}
                          <textarea
                            placeholder="Add/Edit instruction context..."
                            defaultValue={sub.instructions || ''}
                            onBlur={(e) => onUpdateSubtaskInstructions(task.id, sub.id, e.target.value)}
                            rows={1}
                            className="w-full mt-1.5 px-2 py-1 text-[10px] rounded bg-neutral-55 hover:bg-neutral-100 border border-neutral-200 focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 focus:bg-white focus:border-indigo-500 dark:focus:bg-neutral-900"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Dynamic Add Subtask Input for Unexpanded List */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl border border-dashed border-neutral-350 dark:border-neutral-700 bg-white dark:bg-neutral-900/50 focus-within:border-indigo-400 dark:focus-within:border-indigo-500 transition-all pl-3">
                <input
                  type="text"
                  placeholder="Add new subtask..."
                  value={liveNewSubtaskTitles[task.id] || ''}
                  onChange={(e) => setLiveNewSubtaskTitles({ ...liveNewSubtaskTitles, [task.id]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLiveAddSubtask(task.id);
                    }
                  }}
                  className="flex-1 bg-transparent text-xs text-neutral-800 dark:text-neutral-200 py-1 focus:outline-none placeholder-neutral-400 dark:placeholder-neutral-500 font-sans min-w-0"
                />
                <button
                  onClick={() => handleLiveAddSubtask(task.id)}
                  className="shrink-0 p-1 text-indigo-600 hover:bg-indigo-50 rounded-lg dark:text-indigo-400 dark:hover:bg-indigo-900/30 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 py-2" id="task-engine-tab">
      {/* Header Panel */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-sans font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Task Engine
          </h1>
          <p className="text-xs text-neutral-500 font-sans mt-1">
            Plan, track, and audit tasks with mental state metrics.
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-sans font-semibold shadow-sm transition-all hover:scale-102 cursor-pointer active:scale-98 interactive-btn"
          id="btn-create-task-form"
        >
          <Plus className="h-4 w-4" />
          <span>New Task</span>
        </button>
      </div>

      {/* Global Ticking Timer Component */}
      {currentActiveTask && activeTaskTimer && (
        <div className="rounded-2xl border border-rose-200/60 bg-gradient-to-br from-rose-500/[0.03] via-white/80 to-white/90 p-6 shadow-sm dark:border-rose-950/40 dark:from-rose-950/10 dark:to-neutral-900/60 transition-all backdrop-blur-xs" id="global-active-task-bar">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="pt-1 shrink-0">
                <span className="relative flex h-3.5 w-3.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-550 shadow-sm"></span>
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold tracking-widest text-rose-600 dark:text-rose-400 uppercase flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Active Session
                </span>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white font-sans tracking-tight">
                  {currentActiveTask.title}
                </h3>
                {currentActiveTask.prePsychState && (
                  <div className="flex items-center mt-1">
                    <span className="px-2 py-0.5 rounded-lg bg-rose-100/50 dark:bg-rose-950/50 text-[10px] font-medium text-rose-700 dark:text-rose-400 italic">
                      "{currentActiveTask.prePsychState}"
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5 bg-neutral-950 text-neutral-50 px-4 py-2 rounded-xl border border-neutral-850 dark:bg-white dark:text-neutral-950 dark:border-neutral-200">
                <Clock className="h-4.5 w-4.5 text-rose-500 animate-[spin_4s_linear_infinite]" />
                <span className="font-mono font-bold text-lg tracking-tight">{formatDuration(activeTaskTimer.elapsedSeconds)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTriggerFinish(currentActiveTask)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-semibold rounded-xl cursor-pointer transition-all active:scale-95 shadow-sm"
                  id="btn-finish-recording"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span>Audit Time</span>
                </button>
                <button
                  onClick={onCancelActiveTimer}
                  className="px-3 py-2 hover:bg-rose-100 text-neutral-500 hover:text-rose-700 rounded-xl text-xs font-sans dark:hover:bg-rose-950/40 font-semibold cursor-pointer transition-colors"
                  id="btn-cancel-recording"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>

          {/* Subtasks checklists directly below timer */}
          <div className="mt-6 pt-5 border-t border-rose-200/50 dark:border-rose-900/20">
            <div className="flex items-center justify-between mb-3 text-rose-700 dark:text-rose-400">
              <span className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                Checklist
              </span>
              <span className="text-[10px] font-bold font-mono bg-rose-100/60 dark:bg-rose-950 px-2 py-0.5 rounded-lg opacity-80">
                {currentActiveTask.subtasks ? currentActiveTask.subtasks.filter((s) => s.completed).length : 0}/{currentActiveTask.subtasks ? currentActiveTask.subtasks.length : 0}
              </span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {currentActiveTask.subtasks && currentActiveTask.subtasks.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-start gap-2.5 p-3 rounded-xl border bg-white/70 hover:bg-white dark:bg-neutral-900/40 dark:hover:bg-neutral-900/80 transition-all shadow-xs border-neutral-100 dark:border-neutral-800 shadow-neutral-100/50 dark:shadow-none min-h-[40px]"
                >
                  <button
                    type="button"
                    id={`active-sub-${sub.id}`}
                    onClick={() => onToggleSubtask(currentActiveTask.id, sub.id)}
                    className={`mt-0.5 h-4.5 w-4.5 rounded-md flex items-center justify-center shrink-0 border transition-all cursor-pointer ${
                      sub.completed
                        ? 'bg-rose-500 border-rose-500 text-white'
                        : 'bg-transparent border-neutral-300 hover:border-rose-400 dark:border-neutral-700 dark:hover:border-rose-500'
                    }`}
                  >
                    {sub.completed && (
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                  <label
                    htmlFor={`active-sub-${sub.id}`}
                    className={`text-xs font-sans cursor-pointer select-none leading-tight font-medium ${
                      sub.completed ? 'text-neutral-400 line-through' : 'text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {sub.title}
                  </label>
                </div>
              ))}
              
              {/* Dynamic Add Subtask Input */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-rose-50/20 dark:bg-rose-950/10 focus-within:bg-white dark:focus-within:bg-neutral-900 focus-within:border-rose-300 dark:focus-within:border-rose-800 transition-all">
                <input
                  type="text"
                  placeholder="Add checklist item..."
                  value={liveNewSubtaskTitles[currentActiveTask.id] || ''}
                  onChange={(e) => setLiveNewSubtaskTitles({ ...liveNewSubtaskTitles, [currentActiveTask.id]: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLiveAddSubtask(currentActiveTask.id);
                    }
                  }}
                  className="flex-1 bg-transparent text-xs text-neutral-800 dark:text-neutral-200 px-2 py-0.5 focus:outline-none placeholder-neutral-400 dark:placeholder-neutral-600 font-sans font-medium min-w-0"
                />
                <button
                  onClick={() => handleLiveAddSubtask(currentActiveTask.id)}
                  className="shrink-0 p-1 text-rose-600 hover:bg-rose-100 rounded-lg dark:text-rose-500 dark:hover:bg-rose-900/40 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slideout task construction panel */}
      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border border-neutral-200 rounded-2xl bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            id="task-create-panel"
          >
            <form onSubmit={handleCreateTaskSubmit} className="space-y-4">
              <h2 className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                New Task
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="task-title-input" className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                    Task Title
                  </label>
                  <input
                    id="task-title-input"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Implement ledger controllers"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                    Priority
                  </label>
                  <div className="flex rounded-xl bg-neutral-100 p-0.5 dark:bg-neutral-950 border border-neutral-250/20">
                    {(['Low', 'Med', 'High'] as const).map((p) => {
                      const isSelected = priority === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriority(p)}
                          className={`flex-1 text-center py-1.5 text-xs font-sans font-medium rounded-lg transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-850 dark:text-neutral-100 font-semibold'
                              : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label htmlFor="task-est-input" className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5 invisible md:visible">
                    &nbsp;
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Clock className="h-4 w-4 text-neutral-400" />
                    </div>
                    <input
                      id="task-est-input"
                      type="number"
                      min="1"
                      value={estimatedMinutes}
                      onChange={(e) => setEstimatedMinutes(e.target.value === '' ? '' : parseInt(e.target.value))}
                      placeholder="Est. min"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-9 pr-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="task-tag-input" className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                    Tag
                  </label>
                  <select
                    id="task-tag-input"
                    value={tagId}
                    onChange={(e) => setTagId(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 font-sans dark:focus:bg-neutral-900 cursor-pointer"
                  >
                    {tags.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="task-instruct-input" className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1.5">
                    Instructions / Context
                  </label>
                  <textarea
                    id="task-instruct-input"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Document references, rules, URLs, or notes..."
                    rows={1}
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900"
                  />
                </div>
              </div>

              {/* Subtask additions row */}
              <div className="border-t border-dashed border-neutral-100 pt-3 dark:border-neutral-800">
                <h3 className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2">
                  Subtasks / Checklist
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-neutral-50 p-3 rounded-xl border border-neutral-100 dark:bg-neutral-950/40 dark:border-neutral-800">
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Subtask title"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                    <textarea
                      placeholder="Optional instructions"
                      value={newSubtaskInstruct}
                      onChange={(e) => setNewSubtaskInstruct(e.target.value)}
                      rows={1}
                      className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtaskDraft}
                      className="w-full justify-center inline-flex items-center gap-1 bg-neutral-800 hover:bg-neutral-700 text-white rounded-lg px-3 py-1 text-xs font-sans font-medium dark:bg-neutral-200 dark:text-neutral-900 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Subtask
                    </button>
                  </div>

                  <div className="border-l border-neutral-200 pl-3 dark:border-neutral-800 max-h-36 overflow-y-auto space-y-2">
                    {subtasksList.length === 0 ? (
                      <p className="text-xs text-neutral-400 italic py-4 text-center font-sans">No subtasks added.</p>
                    ) : (
                      subtasksList.map((st, idx) => (
                        <div key={idx} className="flex justify-between items-start gap-2 bg-white dark:bg-neutral-900 p-2 rounded border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-800 dark:text-neutral-200">
                          <div className="min-w-0 flex-1">
                            <span className="font-mono font-medium text-indigo-500 mr-1">#{idx + 1}</span>
                            <span className="font-semibold">{st.title}</span>
                            {st.instructions && <p className="text-[10px] text-neutral-400 font-sans mt-0.5">{st.instructions}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveSubtaskDraft(idx)}
                            className="text-neutral-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-500 rounded-lg text-xs font-sans dark:border-neutral-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-sans font-semibold cursor-pointer"
                  id="submit-create-task"
                >
                  Create Task
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

  {/* Task Queue Grids */}
  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
    {/* Pending Queue */}
    <div className="xl:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
      <div 
        className="space-y-3"
        onDragOver={(e) => handleDragOver(e, null)}
        onDrop={(e) => handleDrop(e, 'today', null)}
      >
        <h2 className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase mb-3 flex items-center gap-1.5">
          <ClipboardList className="h-3.5 w-3.5" />
          Today ({todayTasks.length})
        </h2>
        <div className="space-y-3 min-h-[150px]">
          {todayTasks.length === 0 ? (
            <div className="border-2 border-dashed border-neutral-250 rounded-2xl py-12 px-4 text-center text-neutral-400 dark:border-neutral-800 pointer-events-none">
              <Award className="h-9 w-9 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-sans font-semibold text-neutral-805 dark:text-neutral-200">No active tasks pending!</p>
            </div>
          ) : (
            todayTasks.map(renderTaskCard)
          )}
        </div>
      </div>

      <div 
        className="space-y-3"
        onDragOver={(e) => handleDragOver(e, null)}
        onDrop={(e) => handleDrop(e, 'tomorrow', null)}
      >
        <h2 className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase mb-3 flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          Tomorrow ({tomorrowTasks.length})
        </h2>
        <div className="space-y-3 min-h-[150px]">
          {tomorrowTasks.length === 0 ? (
            <div className="border-2 border-dashed border-neutral-250 rounded-2xl py-12 px-4 text-center text-neutral-400 dark:border-neutral-800 pointer-events-none">
              <p className="text-sm font-sans font-semibold text-neutral-805 dark:text-neutral-200">Clear calendar!</p>
            </div>
          ) : (
            tomorrowTasks.map(renderTaskCard)
          )}
        </div>
      </div>
    </div>

    {/* Completed Archive Queue */}
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500 tracking-wider uppercase flex items-center gap-1.5">
          <CheckCircle className="h-3.5 w-3.5" />
          Completed ({completedTasks.length})
        </h2>
        {completedTasks.length > 0 && (
          <button
            onClick={handleClearCompleted}
            className={`text-[10px] font-bold tracking-wider uppercase px-2 py-1 rounded transition-colors ${
              confirmClearCompleted ? 'bg-red-500 text-white' : 'text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30'
            }`}
          >
            {confirmClearCompleted ? 'Sure?' : 'Clear all'}
          </button>
        )}
      </div>
      
      <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
        {completedTasks.length === 0 ? (
          <p className="text-xs font-sans text-neutral-400 italic py-6 text-center">Completed tasks appear here.</p>
        ) : (
          completedTasks.map((task) => {
            const taskTag = tags.find((t) => t.id === task.tagId);
            return (
              <div
                key={task.id}
                onClick={() => setDetailsTask(task)}
                className="group p-4 bg-neutral-50 border border-neutral-150 rounded-xl dark:bg-neutral-950/30 dark:border-neutral-850 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all cursor-pointer flex items-center justify-between gap-3 shadow-3xs interactive-card"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    {taskTag && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] bg-white border border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800 text-neutral-600 dark:text-neutral-450">
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: taskTag.color }} />
                        {taskTag.name}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-neutral-500">
                      {formatDuration(task.totalSeconds)}
                    </span>
                  </div>
                  <h4 className="text-xs font-medium text-neutral-500 dark:text-neutral-450 line-through truncate">
                    {task.title}
                  </h4>
                </div>
                <div className="shrink-0 text-emerald-500 dark:text-emerald-450 bg-emerald-50 dark:bg-emerald-950/30 p-1.5 rounded-lg">
                  <CheckCircle className="h-4 w-4" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  </div>

      {/* MODAL DIALOG OVERLAYS FOR PSYCHOLOGICAL ENTER-FINISH FLOW */}
      <AnimatePresence>
        {promptingTask && promptType && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            {/* Backdrop */}
            <div
              onClick={() => {
                setPromptingTask(null);
                setPromptType(null);
              }}
              className="absolute inset-0 bg-neutral-950/80 backdrop-blur-xs"
            />

            {/* Content card */}
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-md bg-white rounded-2xl border border-neutral-200 p-6 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 z-10"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-xl ${promptType === 'pre' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
                    {promptType === 'pre' ? <Smile className="h-5 w-5" /> : <Heart className="h-5 w-5" />}
                  </div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-white" id="psych-modal-title">
                    {promptType === 'pre' ? 'Log Pre-Task State' : 'Log Post-Task State'}
                  </h3>
                </div>

                <div className="bg-neutral-50 dark:bg-neutral-950 p-3 rounded-xl border border-neutral-100 dark:border-neutral-800">
                  <span className="text-[9px] font-bold text-neutral-450 tracking-wider block mb-1">TASK</span>
                  <p className="text-xs font-semibold text-neutral-805 dark:text-neutral-200">{promptingTask.title}</p>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="psych-input" className="block text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-1">
                    {promptType === 'pre' 
                      ? 'Mental State (Anxiety, motivation, blockages)'
                      : 'Mental State Shift (Relief, fatigue, satisfaction)'
                    }
                  </label>
                  <textarea
                    id="psych-input"
                    rows={3}
                    required
                    value={psychStateText}
                    onChange={(e) => setPsychStateText(e.target.value)}
                    placeholder={promptType === 'pre'
                      ? 'e.g. Feeling motivated, no blockages'
                      : 'e.g. Relieved, completed successfully'
                    }
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-800 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900"
                    autoFocus
                  />
                </div>

                {promptType === 'post' && promptingTask && promptingTask.subtasks && promptingTask.subtasks.length > 0 && promptingTask.subtasks.some(s => !s.completed) && (
                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-250 text-amber-800 text-[11px] font-sans dark:bg-amber-950/20 dark:border-neutral-800 dark:text-amber-400">
                    ⚠️ <strong>Unattended Subtasks left:</strong> This task will remain in your Active Queue. Your spent session will still be logged to your timeline!
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPromptingTask(null);
                      setPromptType(null);
                    }}
                    className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-500 rounded-xl text-xs font-sans dark:border-neutral-800 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={promptType === 'pre' ? handlePreTaskSubmit : handlePostTaskSubmit}
                    className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-xl text-xs font-sans font-semibold cursor-pointer"
                    id="submit-psychological-factors"
                  >
                    {promptType === 'pre' 
                      ? 'Start Session' 
                      : (promptingTask && promptingTask.subtasks && promptingTask.subtasks.length > 0 && promptingTask.subtasks.some(s => !s.completed))
                        ? 'Save Factors & Log Partial Session' 
                        : 'Complete Task'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COMPLETED TASK DETAILS MODAL */}
      <AnimatePresence>
        {detailsTask && (() => {
          const taskTag = tags.find((t) => t.id === detailsTask.tagId);
          const startTime = detailsTask.startTime ? new Date(detailsTask.startTime) : null;
          const endTime = detailsTask.endTime ? new Date(detailsTask.endTime) : null;
          const fmtTime = (d: Date | null) => {
            if (!d) return '—';
            return d.toLocaleString('en-US', {
              month: 'short', day: 'numeric',
              hour: '2-digit', minute: '2-digit'
            });
          };
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div
                onClick={() => setDetailsTask(null)}
                className="absolute inset-0 bg-neutral-950/80 backdrop-blur-xs"
              />
              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                transition={{ type: 'spring', duration: 0.3 }}
                className="relative w-full max-w-lg max-h-[85vh] flex flex-col bg-white rounded-2xl border border-neutral-200 shadow-xl dark:border-neutral-800 dark:bg-neutral-900 z-10"
              >
                {/* Header */}
                <div className="shrink-0 flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 p-5">
                  <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-sans font-bold">
                    <CheckCircle className="h-5 w-5 text-emerald-500" />
                    <span>Completed Task Details</span>
                  </div>
                  <button
                    onClick={() => setDetailsTask(null)}
                    className="rounded-full p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {/* Title + tag + priority */}
                  <div className="space-y-2">
                    <h3 className="text-base font-bold font-sans text-neutral-900 dark:text-white leading-snug">
                      {detailsTask.title}
                    </h3>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {taskTag && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-sans font-medium bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: taskTag.color }} />
                          {taskTag.name}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 text-[9px] font-sans font-bold rounded uppercase ${
                        detailsTask.priority === 'High'
                          ? 'bg-red-50 text-red-650 dark:bg-red-950/20 dark:text-red-400'
                          : detailsTask.priority === 'Med'
                            ? 'bg-amber-50 text-amber-650 dark:bg-amber-950/20 dark:text-amber-400'
                            : 'bg-neutral-105 text-neutral-550 dark:bg-neutral-800 dark:text-neutral-400'
                      }`}>
                        {detailsTask.priority} Priority
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400">
                        <CheckCircle className="h-3 w-3" />
                        Completed
                      </span>
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div className={`grid ${detailsTask.estimatedMinutes ? 'grid-cols-4' : 'grid-cols-3'} gap-3 bg-neutral-50 dark:bg-neutral-950 p-4 rounded-xl border border-neutral-100 dark:border-neutral-850`}>
                    {detailsTask.estimatedMinutes && (() => {
                      const estSecs = detailsTask.estimatedMinutes * 60;
                      const actSecs = detailsTask.totalSeconds;
                      let color = 'text-emerald-500';
                      if (actSecs > estSecs * 1.5) color = 'text-rose-500';
                      else if (actSecs > estSecs) color = 'text-amber-500';
                      
                      return (
                        <div>
                          <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Est vs Act</span>
                          <span className={`text-xs font-bold font-mono flex items-center gap-1 mt-0.5 ${color}`}>
                            <Clock className="h-3.5 w-3.5" />
                            {detailsTask.estimatedMinutes}m ↔ {Math.round(actSecs / 60)}m
                          </span>
                        </div>
                      );
                    })()}
                    <div>
                      <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Time</span>
                      <span className="text-xs font-bold font-mono text-neutral-900 dark:text-neutral-100 flex items-center gap-1 mt-0.5">
                        <Clock className="h-3.5 w-3.5 text-indigo-500" />
                        {formatDuration(detailsTask.totalSeconds)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Started</span>
                      <span className="text-[10px] font-mono text-neutral-700 dark:text-neutral-300 flex items-center gap-1 mt-0.5 leading-tight">
                        <CalendarClock className="h-3.5 w-3.5 text-amber-550 shrink-0" />
                        {fmtTime(startTime)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Finished</span>
                      <span className="text-[10px] font-mono text-neutral-700 dark:text-neutral-300 flex items-center gap-1 mt-0.5 leading-tight">
                        <CalendarClock className="h-3.5 w-3.5 text-emerald-550 shrink-0" />
                        {fmtTime(endTime)}
                      </span>
                    </div>
                  </div>

                  {/* Instructions */}
                  {detailsTask.instructions && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono font-bold tracking-wider text-neutral-400 uppercase flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        Instructions
                      </span>
                      <p className="text-xs text-neutral-700 dark:text-neutral-300 font-sans whitespace-pre-line bg-white dark:bg-neutral-950 p-3 rounded-xl border border-neutral-150 dark:border-neutral-800">
                        {detailsTask.instructions}
                      </p>
                    </div>
                  )}

                  {/* Psychological states */}
                  {(detailsTask.prePsychState || detailsTask.postPsychState) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {detailsTask.prePsychState && (
                        <div className="space-y-1 p-3 rounded-xl bg-amber-50/60 border border-amber-100 dark:bg-amber-950/10 dark:border-amber-900/30">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Smile className="h-3 w-3" /> Pre-State
                          </span>
                          <p className="text-xs text-neutral-700 dark:text-neutral-300 font-sans italic leading-relaxed">
                            "{detailsTask.prePsychState}"
                          </p>
                        </div>
                      )}
                      {detailsTask.postPsychState && (
                        <div className="space-y-1 p-3 rounded-xl bg-rose-50/60 border border-rose-100 dark:bg-rose-950/10 dark:border-rose-900/30">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <Heart className="h-3 w-3" /> Post-State
                          </span>
                          <p className="text-xs text-neutral-700 dark:text-neutral-300 font-sans italic leading-relaxed">
                            "{detailsTask.postPsychState}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Subtasks checklist (read-only) */}
                  <div className="space-y-2">
                    <span className="text-[9px] font-mono font-bold tracking-wider text-neutral-400 uppercase">
                      Checklist ({detailsTask.subtasks.filter((s) => s.completed).length}/{detailsTask.subtasks.length})
                    </span>
                    {detailsTask.subtasks.length === 0 ? (
                      <p className="text-xs text-neutral-400 italic">No subtasks.</p>
                    ) : (
                      <div className="space-y-2">
                        {detailsTask.subtasks.map((sub) => (
                          <div key={sub.id} className="flex items-start gap-3 p-2.5 rounded-xl border border-neutral-100 bg-white dark:bg-neutral-950 dark:border-neutral-800">
                            <span className={`mt-0.5 h-4 w-4 rounded-md flex items-center justify-center shrink-0 border ${
                              sub.completed
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'bg-white border-neutral-300 dark:bg-neutral-900 dark:border-neutral-700'
                            }`}>
                              {sub.completed && (
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </span>
                            <div className="flex-1 min-w-0">
                              <span className={`text-xs font-sans block ${sub.completed ? 'text-neutral-400 line-through' : 'text-neutral-800 dark:text-neutral-200'}`}>
                                {sub.title}
                              </span>
                              {sub.instructions && (
                                <p className="text-[11px] text-neutral-400 mt-0.5">{sub.instructions}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="shrink-0 flex items-center justify-between gap-2 border-t border-neutral-100 dark:border-neutral-800 p-4">
                  <button
                    onClick={() => onDeleteTask(detailsTask.id)}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-sans font-semibold text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                  <button
                    onClick={() => setDetailsTask(null)}
                    className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 text-xs font-sans font-semibold rounded-xl cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
