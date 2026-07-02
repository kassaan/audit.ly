/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Tag, Habit, TimelineBlock } from '../types';
import { formatDuration, minutesToTimeStr, timeStrToMinutes, snapTo15Min } from '../utils/time';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Flame,
  Clock,
  Navigation,
  CheckCircle,
  HelpCircle,
  Sparkles,
  AlertTriangle,
  Play,
  Heart,
  Trash2,
  CalendarDays,
  X,
  Circle,
  Crown
} from 'lucide-react';

interface HabitTrackerProps {
  tags: Tag[];
  habits: Habit[];
  timelineBlocks: TimelineBlock[];
  activeHabitTimer: { habitId: string; elapsedSeconds: number; startEpoch: number } | null;
  onAddHabit: (title: string, tagId: string, description?: string) => void;
  onDeleteHabit: (habitId: string) => void;
  onToggleCheckHabit: (habitId: string, increaseStreak: boolean) => void;
  onStartHabitTimer: (habitId: string) => void;
  onFinishHabitTimer: (habitId: string) => void;
  onAddHabitRetroBlock: (habitId: string, startMin: number, endMin: number) => boolean | Promise<boolean> | any;
  onCancelActiveHabit: () => void;
  onUpdateHabitDesc: (habitId: string, description: string) => void;
}

const getLocalDateStringOffset = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getMidnightCountdown = () => {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diffSecs = Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diffSecs / 3600);
  const minutes = Math.floor((diffSecs % 3600) / 60);
  const seconds = diffSecs % 60;
  return { hours, minutes, seconds };
};

export default function HabitTracker({
  tags,
  habits,
  timelineBlocks,
  activeHabitTimer,
  onAddHabit,
  onDeleteHabit,
  onToggleCheckHabit,
  onStartHabitTimer,
  onFinishHabitTimer,
  onAddHabitRetroBlock,
  onCancelActiveHabit,
  onUpdateHabitDesc
}: HabitTrackerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [tagId, setTagId] = useState(tags[0]?.id || '');
  const [description, setDescription] = useState('');

  // Countdown timer state
  const [timeLeft, setTimeLeft] = useState(getMidnightCountdown());

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(getMidnightCountdown());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Habit Prompt overlays
  const [promptingHabit, setPromptingHabit] = useState<Habit | null>(null);
  const [selectedHabitDetail, setSelectedHabitDetail] = useState<Habit | null>(null);
  const [showRetroForm, setShowRetroForm] = useState(false);
  
  // Retro sliders
  const [retroStart, setRetroStart] = useState<number>(420); // 07:00
  const [retroEnd, setRetroEnd] = useState<number>(440); // 07:20
  const [retroError, setRetroError] = useState<string | null>(null);

  const activeHabit = selectedHabitDetail ? habits.find(h => h.id === selectedHabitDetail.id) : null;
  const [habitDesc, setHabitDesc] = useState('');

  useEffect(() => {
    if (activeHabit) {
      setHabitDesc(activeHabit.description || '');
    }
  }, [activeHabit?.id, activeHabit?.description]);

  const currentActiveHabit = activeHabitTimer ? habits.find(h => h.id === activeHabitTimer.habitId) : null;

  const handleCreateHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !tagId) return;
    onAddHabit(title.trim(), tagId, description.trim());
    setTitle('');
    setDescription('');
    setShowAddForm(false);
  };

  const handleCheckClick = (habit: Habit) => {
    if (habit.completedToday) {
      onToggleCheckHabit(habit.id, false);
    } else {
      setPromptingHabit(habit);
      setShowRetroForm(false);
      setRetroError(null);
    }
  };

  const handleStartLiveOption = () => {
    if (!promptingHabit) return;
    onStartHabitTimer(promptingHabit.id);
    onToggleCheckHabit(promptingHabit.id, true);
    setPromptingHabit(null);
  };

  const handleOpenRetroOption = () => {
    setShowRetroForm(true);
    setRetroError(null);
  };

  const handleRetroTimeValidateAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptingHabit) return;

    const snappedStart = snapTo15Min(retroStart);
    const snappedEnd = snapTo15Min(retroEnd);

    if (snappedEnd <= snappedStart) {
      setRetroError('Clock-out time must be after clock-in time.');
      return;
    }

    const success = await onAddHabitRetroBlock(promptingHabit.id, snappedStart, snappedEnd);
    if (!success) {
      setRetroError('Time Overlap Error: Collides with completed slots on the 24-hr schedule.');
      return;
    }

    onToggleCheckHabit(promptingHabit.id, true);
    setPromptingHabit(null);
    setShowRetroForm(false);
  };

  // Grouping & Sorting
  const pendingHabits = habits.filter(h => !h.completedToday).sort((a, b) => b.streak - a.streak);
  const completedHabits = habits.filter(h => h.completedToday);

  // Banner Logic
  const { hours, minutes } = timeLeft;
  const isDanger = hours < 4 && pendingHabits.length > 0;
  const isCompleted = habits.length > 0 && pendingHabits.length === 0;

  let bannerColors = "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50";
  let bannerIcon = <Flame className="h-5 w-5 fill-current text-amber-500" />;
  let bannerTitle = "Keep the fire alive!";
  let bannerText = `Resets in ${hours}h ${minutes}m. You have plenty of time to secure your streaks.`;

  if (isCompleted) {
    bannerColors = "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/50";
    bannerIcon = <CheckCircle className="h-5 w-5 text-emerald-500" />;
    bannerTitle = "All Streaks Secured!";
    bannerText = `Congratulations! You've secured all your habits for today.`;
  } else if (isDanger) {
    bannerColors = "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-900/50";
    bannerIcon = <Clock className="h-5 w-5 text-rose-500 animate-pulse" />;
    bannerTitle = "Streaks at Risk!";
    bannerText = `Resets in ${hours}h ${minutes}m. Complete pending habits to save your streaks.`;
  }

  const last7Dates = Array.from({ length: 7 }).map((_, i) => getLocalDateStringOffset(-(6 - i)));

  const getHabitHistory = (habitId: string) => {
    return last7Dates.map(dateStr => {
      const completed = timelineBlocks.some(b => b.type === 'habit' && b.referenceId === habitId && b.date === dateStr);
      return { date: dateStr, completed };
    });
  };

  const renderHabitCard = (habit: Habit, isPending: boolean) => {
    const habitTag = tags.find((t) => t.id === habit.tagId);
    const history = getHabitHistory(habit.id);
    const allTimeHigh = Math.max(habit.streak, habit.allTimeStreak || 0);

    let StreakIcon = Circle;
    let streakIconColor = "text-neutral-300 dark:text-neutral-600";
    let streakIconFill = "none";
    let streakLabelColor = "text-neutral-500 dark:text-neutral-400";
    
    if (habit.streak >= 30) {
      StreakIcon = Crown;
      streakIconColor = "text-amber-500 dark:text-amber-400";
      streakIconFill = "currentColor";
      streakLabelColor = "text-amber-600 dark:text-amber-400";
    } else if (habit.streak >= 7) {
      StreakIcon = Flame;
      streakIconColor = "text-indigo-500 dark:text-indigo-400";
      streakIconFill = "currentColor";
      streakLabelColor = "text-indigo-600 dark:text-indigo-400";
    } else if (habit.streak >= 1) {
      StreakIcon = Flame;
      streakIconColor = "text-amber-500 dark:text-amber-400";
      streakIconFill = "currentColor";
      streakLabelColor = "text-amber-600 dark:text-amber-500";
    }

    return (
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        key={habit.id}
        onClick={() => setSelectedHabitDetail(habit)}
        className={`relative flex flex-col justify-between p-5 rounded-2xl border transition-all cursor-pointer interactive-card ${
          !isPending 
            ? 'bg-neutral-50/50 border-neutral-200 dark:bg-neutral-900/40 dark:border-neutral-800 opacity-80 ring-1 ring-emerald-400/20' 
            : 'bg-white border-neutral-200 shadow-sm hover:shadow-md hover:border-indigo-400 dark:bg-neutral-900 dark:border-neutral-800 dark:hover:border-indigo-500'
        }`}
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-1">
            <span className="flex items-center gap-1">
              {habitTag && (
                <span
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-sans font-medium"
                  style={{ backgroundColor: `${habitTag.color}18`, color: habitTag.color }}
                >
                  <span className="h-1 w-1 rounded-full mr-1.5" style={{ backgroundColor: habitTag.color }} />
                  {habitTag.name}
                </span>
              )}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteHabit(habit.id);
              }}
              className="p-1 text-neutral-300 hover:text-red-500 rounded-md cursor-pointer transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <h3 className={`text-base font-bold font-sans ${!isPending ? 'text-neutral-500 line-through dark:text-neutral-400' : 'text-neutral-850 dark:text-neutral-100'}`}>
              {habit.title}
            </h3>
            {habit.description && (
              <p className={`text-xs font-sans mt-0.5 line-clamp-2 ${!isPending ? 'text-neutral-400 dark:text-neutral-550' : 'text-neutral-500 dark:text-neutral-400'}`}>
                {habit.description}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-neutral-50 dark:bg-neutral-950/50 shadow-inner ${streakIconColor}`}>
                <StreakIcon className={`h-5 w-5 ${streakIconFill !== 'none' ? 'fill-current' : ''}`} />
              </div>
              <div>
                <span className={`text-lg font-sans font-black leading-none flex items-baseline gap-1 ${streakLabelColor}`}>
                  {habit.streak} <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Day{habit.streak !== 1 ? 's' : ''}</span>
                </span>
                <span className="text-[10px] font-bold text-neutral-400 block mt-0.5 font-sans">
                  Personal Best: {allTimeHigh}
                </span>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation();
                handleCheckClick(habit);
              }}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold font-sans cursor-pointer transition-colors shadow-sm ${
                !isPending
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800/40'
                  : 'bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200'
              }`}
            >
              <CheckCircle className="h-4 w-4" />
              <span>{!isPending ? 'Secured' : 'Track Active'}</span>
            </motion.button>
          </div>

          <div className="flex items-center gap-2 justify-start mt-4">
            {history.map((day) => (
              <div
                key={day.date}
                className={`h-2.5 w-2.5 rounded-full ${
                  day.completed 
                    ? 'bg-indigo-500 dark:bg-indigo-400 ring-1 ring-indigo-500' 
                    : 'bg-transparent border border-neutral-300 dark:border-neutral-700'
                }`}
                title={day.date}
              />
            ))}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 py-2" id="habit-tracker-tab">
      
      {/* Banner */}
      {habits.length > 0 && (
        <div className={`flex items-center gap-3 p-4 rounded-2xl border shadow-sm transition-colors ${bannerColors}`}>
          <div className="flex items-center justify-center bg-white/50 dark:bg-black/20 p-2 rounded-xl">
            {bannerIcon}
          </div>
          <div>
            <h4 className="text-sm font-bold font-sans">{bannerTitle}</h4>
            <p className="text-xs font-sans mt-0.5 opacity-90">{bannerText}</p>
          </div>
        </div>
      )}

      {/* Header controls */}
      <div className="flex justify-between items-center mb-2 w-full">
        <h2 className="text-lg font-bold text-neutral-800 dark:text-neutral-100 font-sans">
          Your Habit Loops
        </h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-sans font-semibold shadow-sm transition-colors cursor-pointer interactive-btn"
          id="btn-add-habit"
        >
          <Plus className="h-4 w-4" />
          <span>Add Daily Habit</span>
        </button>
      </div>

      {/* Active running habit timer */}
      {currentActiveHabit && activeHabitTimer && (
        <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-5 dark:border-rose-950/20 dark:bg-rose-950/10" id="global-active-habit-bar">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-450 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-525"></span>
              </span>
              <div>
                <span className="text-[10px] font-mono font-bold tracking-wider text-rose-500 uppercase">ACTIVE HABIT RECORDING</span>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 font-sans">
                  {currentActiveHabit.title}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-neutral-900 text-neutral-50 px-4 py-2 rounded-xl border border-neutral-700/50 shadow-inner font-mono font-bold text-base dark:bg-neutral-950 dark:text-rose-400">
                <Clock className="h-4 w-4 text-rose-500 animate-spin" />
                <span>{formatDuration(activeHabitTimer.elapsedSeconds)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onFinishHabitTimer(currentActiveHabit.id)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-sans text-xs font-semibold rounded-lg shadow-sm cursor-pointer"
                  id="btn-finish-habit-timer"
                >
                  <CheckCircle className="h-4 w-4" />
                  <span>Stop & Log trace</span>
                </button>
                <button
                  onClick={onCancelActiveHabit}
                  className="px-2.5 py-2 hover:bg-neutral-100 text-neutral-400 hover:text-rose-600 rounded-lg text-xs font-sans dark:hover:bg-neutral-800"
                  id="btn-cancel-habit-timer"
                >
                  Discard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Habits Addition panel */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border border-neutral-200 rounded-2xl bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            id="habit-add-panel"
          >
            <form onSubmit={handleCreateHabitSubmit} className="space-y-4 font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label htmlFor="habit-title-input" className="block text-xs font-semibold text-neutral-500 font-sans">
                    Habit Description Name
                  </label>
                  <input
                    id="habit-title-input"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. 20-minute morning run / Code review journaling"
                    className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.8 text-sm text-neutral-850 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="habit-tag-selector" className="block text-xs font-semibold text-neutral-500 font-sans">
                    Universal Domain
                  </label>
                  <select
                    id="habit-tag-selector"
                    value={tagId}
                    onChange={(e) => setTagId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.8 text-sm text-neutral-850 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 font-sans dark:focus:bg-neutral-900"
                  >
                    {tags.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="habit-description-input" className="block text-xs font-semibold text-neutral-500 font-sans">
                  Description & Routine Notes (Optional)
                </label>
                <textarea
                  id="habit-description-input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe guidelines, trigger events, target milestones, or routines..."
                  rows={2}
                  className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.8 text-sm text-neutral-855 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-900 resize-none font-sans"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-neutral-200 hover:bg-neutral-50 text-neutral-500 rounded-lg text-xs font-sans dark:border-neutral-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-xs font-sans font-semibold dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-250 cursor-pointer"
                  id="submit-add-habit"
                >
                  Add Ritual
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Habits Streaks Grid */}
      {habits.length === 0 ? (
        <div className="border-2 border-dashed border-neutral-200 rounded-2xl py-12 text-center text-neutral-400 dark:border-neutral-850">
          <CalendarDays className="h-10 w-10 text-amber-400 mx-auto mb-2" />
          <p className="text-sm font-sans font-semibold text-neutral-800 dark:text-neutral-200">No habit loops constructed.</p>
          <p className="text-xs font-sans mt-1">Strengthen consistency by mapping daily operations here.</p>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* Section A: Streaks at Risk */}
          {pendingHabits.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-bold font-sans text-neutral-600 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
                Streaks at Risk
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {pendingHabits.map(habit => renderHabitCard(habit, true))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Section B: Secured Rituals */}
          {completedHabits.length > 0 && (
            <div className="space-y-3 mt-8 opacity-90">
              <h3 className="text-sm font-bold font-sans text-neutral-600 dark:text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-emerald-500" />
                Secured Rituals
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence mode="popLayout">
                  {completedHabits.map(habit => renderHabitCard(habit, false))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RITUAL MODAL INTERACTIVE LOGGING ASSISTANCE */}
      <AnimatePresence>
        {promptingHabit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={() => setPromptingHabit(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-md bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xl dark:border-neutral-855 dark:bg-neutral-900"
            >
              {!showRetroForm ? (
                /* Choice Screen */
                <div className="space-y-4">
                  <div className="flex items-center gap-2 border-b border-neutral-100 pb-3 dark:border-neutral-850">
                    <Sparkles className="h-5 w-5 text-indigo-500" />
                    <h3 className="text-lg font-sans font-semibold text-neutral-900 dark:text-white">
                      Log Habit Session
                    </h3>
                  </div>

                  <p className="text-sm text-neutral-500 font-sans">
                    Completing habit "{promptingHabit.title}" immediately shifts your timeline. Choose logging format:
                  </p>

                  <div className="grid grid-cols-1 gap-3 pt-2">
                    <button
                      onClick={handleStartLiveOption}
                      className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 hover:border-indigo-400 bg-neutral-50 hover:bg-indigo-50/20 text-left transition-all cursor-pointer dark:border-neutral-800 dark:bg-neutral-950/60"
                      id="opt-live-habit-timer"
                    >
                      <div className="space-y-0.5">
                        <span className="text-sm font-bold text-neutral-800 dark:text-white flex items-center gap-1.5 font-sans">
                          <Play className="h-3.5 w-3.5 text-indigo-500 fill-current" />
                          Option A: Start Timer Now
                        </span>
                        <span className="text-xs text-neutral-400 block font-sans">Clocks current seconds live. Pushes block on stop.</span>
                      </div>
                      <Clock className="h-5 w-5 text-neutral-300" />
                    </button>

                    <button
                      onClick={handleOpenRetroOption}
                      className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 hover:border-indigo-400 bg-neutral-50 hover:bg-indigo-50/20 text-left transition-all cursor-pointer dark:border-neutral-800 dark:bg-neutral-950/60"
                      id="opt-retro-habit-block"
                    >
                      <div className="space-y-0.5">
                        <span className="text-sm font-bold text-neutral-800 dark:text-white flex items-center gap-1.5 font-sans">
                          <Navigation className="h-3.5 w-3.5 text-amber-500 fill-current" />
                          Option B: Manual Past Block
                        </span>
                        <span className="text-xs text-neutral-400 block font-sans">Log activity performed earlier (e.g. from 07:00-07:20).</span>
                      </div>
                      <Clock className="h-5 w-5 text-neutral-300" />
                    </button>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-neutral-100 dark:border-neutral-800 animate-none">
                    <button
                      onClick={() => setPromptingHabit(null)}
                      className="px-4 py-2 hover:bg-neutral-50 border border-neutral-200 text-neutral-400 rounded-lg text-xs font-sans dark:border-neutral-800"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                /* Retroactive Input Sliders */
                <form onSubmit={handleRetroTimeValidateAndSave} className="space-y-4 font-sans focus:outline-none">
                  <div className="flex items-center gap-2 border-b border-neutral-100 pb-3 dark:border-neutral-800">
                    <Navigation className="h-5 w-5 text-indigo-500" />
                    <h3 className="text-lg font-sans font-bold text-neutral-900 dark:text-white">
                      Log Past Habit Slot
                    </h3>
                  </div>

                  <p className="text-xs text-neutral-400">
                    Setting past time boundaries for "{promptingHabit.title}".
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label htmlFor="retro-start" className="block text-xs font-semibold text-neutral-500">
                        Clock In
                      </label>
                      <input
                        id="retro-start"
                        type="time"
                        value={minutesToTimeStr(retroStart)}
                        onChange={(e) => setRetroStart(timeStrToMinutes(e.target.value || '00:00'))}
                        className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 font-mono focus:border-indigo-500 focus:bg-white focus:outline-none dark:focus:bg-neutral-900 [color-scheme:light] dark:[color-scheme:dark]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="retro-end" className="block text-xs font-semibold text-neutral-500">
                        Clock Out
                      </label>
                      <input
                        id="retro-end"
                        type="time"
                        value={minutesToTimeStr(retroEnd)}
                        onChange={(e) => setRetroEnd(timeStrToMinutes(e.target.value || '00:00'))}
                        className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-sm text-neutral-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 font-mono focus:border-indigo-500 focus:bg-white focus:outline-none dark:focus:bg-neutral-900 [color-scheme:light] dark:[color-scheme:dark]"
                      />
                    </div>
                  </div>

                  <p className="text-[10px] text-neutral-400 font-sans">
                    Times auto-snap to the nearest 15-minute grid on save for calendar consistency.
                  </p>

                  {retroError && (
                    <div className="flex gap-1.5 p-3 bg-red-50 text-red-700 rounded-lg border border-red-150 text-xs dark:bg-red-950/20 dark:text-red-400">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Retro Conflict</p>
                        <p className="text-[11px]">{retroError}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setShowRetroForm(false)}
                      className="px-3 py-2 border border-neutral-200 text-neutral-400 text-xs font-medium rounded-lg"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 rounded-lg text-xs font-semibold font-sans cursor-pointer"
                      id="submit-retro-habit"
                    >
                      Save Gap-Fill Block
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* POP-UP DETAILED INFORMATION INTERACTION MODAL FOR HABITS */}
      <AnimatePresence>
        {selectedHabitDetail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={() => setSelectedHabitDetail(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-md bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
                <div className="flex items-center gap-2 text-indigo-505 font-sans font-bold">
                  <Flame className="h-5 w-5 text-amber-500 fill-current" />
                  <span>Habit Loop Analytics</span>
                </div>
                <button
                  onClick={() => setSelectedHabitDetail(null)}
                  className="rounded-full p-1 text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Body */}
              <div className="py-4 space-y-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-sans">Ritual Name</span>
                  <h3 className="text-lg font-bold text-neutral-900 dark:text-white font-sans leading-snug">
                    {activeHabit?.title || selectedHabitDetail.title}
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-neutral-50 dark:bg-neutral-950 p-4 rounded-xl border border-neutral-100 dark:border-neutral-850">
                  <div>
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Current Streak</span>
                    <span className="text-lg font-black text-amber-550 dark:text-amber-450 font-sans flex items-center gap-1.5 mt-0.5">
                      <Flame className="h-5 w-5 fill-current shrink-0" />
                      {activeHabit?.streak ?? selectedHabitDetail.streak} {(activeHabit?.streak ?? selectedHabitDetail.streak) === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block font-sans">Status Today</span>
                    <span className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      (activeHabit?.completedToday ?? selectedHabitDetail.completedToday) 
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20 dark:text-emerald-400' 
                        : 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                    }`}>
                      <CheckCircle className="h-3 w-3 shrink-0" />
                      {(activeHabit?.completedToday ?? selectedHabitDetail.completedToday) ? 'Checked' : 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 font-sans">
                  <label htmlFor="habit-modal-desc" className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">
                    Habit Description & Notes
                  </label>
                  <textarea
                    id="habit-modal-desc"
                    value={habitDesc}
                    onChange={(e) => setHabitDesc(e.target.value)}
                    onBlur={() => {
                      if (activeHabit) {
                        onUpdateHabitDesc(activeHabit.id, habitDesc);
                      }
                    }}
                    placeholder="Describe your ritual guidelines, trigger events, target milestones, or routine notes for this daily habit..."
                    rows={4}
                    className="w-full text-xs rounded-xl border border-neutral-205 border-neutral-200 bg-neutral-50 p-3 text-neutral-800 placeholder-neutral-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:bg-neutral-905 resize-none transition-all font-sans leading-relaxed"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeHabit) {
                          onUpdateHabitDesc(activeHabit.id, habitDesc);
                        }
                      }}
                      className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/70 dark:text-indigo-400 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Save Description
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Operations Footer */}
              <div className="flex items-center justify-end border-t border-neutral-100 pt-3 dark:border-slate-800">
                <button
                  onClick={() => setSelectedHabitDetail(null)}
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 text-xs font-sans font-semibold rounded-lg cursor-pointer"
                >
                  Close Insights
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
