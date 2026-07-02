/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Tag, Task, Habit, TimelineBlock } from '../types';
import { getLocalDateString, minutesToTimeStr } from '../utils/time';
import { Circle, Play, AlertCircle, Sparkles, CheckSquare, Flame, Check, Plus, X, Trash2, Edit2, TrendingUp, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  timelineBlocks: TimelineBlock[];
  onStartTask: (task: Task) => void;
  onToggleHabit: (habit: Habit) => void;
  onNavigate: (view: string) => void;
  onUpdateTags?: (updatedTags: Tag[]) => void;
}

// HSV / Hex Color manipulation helpers
function hsvToHex(h: number, s: number, v: number): string {
  s = s / 100;
  v = v / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h >= 0 && h < 60) {
    r = c; g = x; b = 0;
  } else if (h >= 60 && h < 120) {
    r = x; g = c; b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0; g = c; b = x;
  } else if (h >= 180 && h < 240) {
    r = 0; g = x; b = c;
  } else if (h >= 240 && h < 300) {
    r = x; g = 0; b = c;
  } else if (h >= 300 && h <= 360) {
    r = c; g = 0; b = x;
  }
  const rHex = Math.round((r + m) * 255).toString(16).padStart(2, '0');
  const gHex = Math.round((g + m) * 255).toString(16).padStart(2, '0');
  const bHex = Math.round((b + m) * 255).toString(16).padStart(2, '0');
  return `#${rHex}${gHex}${bHex}`;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  let c = hex.replace(/^#/, '');
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  if (c.length !== 6) {
    return { h: 0, s: 100, v: 100 };
  }
  const r = parseInt(c.substring(0, 2), 16) / 255;
  const g = parseInt(c.substring(2, 4), 16) / 255;
  const b = parseInt(c.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  
  let h = 0;
  if (d !== 0) {
    if (max === r) {
      h = ((g - b) / d) % 6;
    } else if (max === g) {
      h = (b - r) / d + 2;
    } else if (max === b) {
      h = (r - g) / d + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  
  const s = max === 0 ? 0 : Math.round((d / max) * 100);
  const v = Math.round(max * 100);

  return { h, s, v };
}

interface ColorPickerProps {
  color: string;
  onChangeColor: (hex: string) => void;
}

export function CustomHSVColorPicker({ color, onChangeColor }: ColorPickerProps) {
  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const [hexInput, setHexInput] = useState(color);

  useEffect(() => {
    const nextHsv = hexToHsv(color);
    setHsv(nextHsv);
    setHexInput(color);
  }, [color]);

  const { h, s, v } = hsv;

  const handleSquarePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const updateCoords = (clientX: number, clientY: number) => {
      const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nextS = Math.round(x * 100);
      const nextV = Math.round((1 - y) * 100);
      setHsv(prev => {
        const next = { ...prev, s: nextS, v: nextV };
        const newHex = hsvToHex(next.h, nextS, nextV);
        setHexInput(newHex);
        onChangeColor(newHex);
        return next;
      });
    };
    updateCoords(e.clientX, e.clientY);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      updateCoords(moveEvent.clientX, moveEvent.clientY);
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleHuePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const updateCoords = (clientY: number) => {
      const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const nextH = Math.round(y * 360);
      setHsv(prev => {
        const next = { ...prev, h: nextH };
        const newHex = hsvToHex(nextH, next.s, next.v);
        setHexInput(newHex);
        onChangeColor(newHex);
        return next;
      });
    };
    updateCoords(e.clientY);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      updateCoords(moveEvent.clientY);
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setHexInput(val);
    if (/^#[0-9A-Fa-f]{6}$/.test(val) || /^#[0-9A-Fa-f]{3}$/.test(val)) {
      onChangeColor(val);
      setHsv(hexToHsv(val));
    }
  };

  return (
    <div className="flex flex-col gap-3.5 p-4 bg-neutral-50 dark:bg-neutral-950 rounded-xl border border-neutral-100 dark:border-neutral-850">
      {/* Visual picker elements */}
      <div className="flex gap-4 items-stretch select-none h-40">
        {/* Saturation/Value Square */}
        <div 
          onPointerDown={handleSquarePointerDown}
          className="relative flex-1 rounded-lg overflow-hidden cursor-crosshair border border-neutral-200 dark:border-neutral-800 touch-none"
          style={{ backgroundColor: `hsl(${h}, 100%, 50%)` }}
        >
          {/* Saturation layer (white gradient left-to-right) */}
          <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent pointer-events-none" />
          {/* Value layer (black gradient bottom-to-top) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent pointer-events-none" />
          
          {/* Selector Circle Indicator */}
          <div 
            style={{
              left: `${s}%`,
              top: `${100 - v}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute w-5 h-5 rounded-full border-2 border-white shadow shadow-black pointer-events-none flex items-center justify-center"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-black/40" />
          </div>
        </div>

        {/* Vertical Hue Spectrum Slider */}
        <div 
          onPointerDown={handleHuePointerDown}
          className="relative w-6 shrink-0 rounded-full overflow-hidden cursor-ns-resize border border-neutral-200 dark:border-neutral-800 touch-none"
          style={{
            background: 'linear-gradient(to bottom, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)'
          }}
        >
          {/* Selector indicator */}
          <div 
            style={{
              top: `${(h / 360) * 100}%`,
              left: '50%',
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute w-5.5 h-5.5 rounded-full border-2 border-white shadow shadow-black pointer-events-none flex items-center justify-center"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-black/25" />
          </div>
        </div>
      </div>

      {/* Hex input block with color preview */}
      <div className="flex items-center gap-3">
        <label className="text-xs font-mono font-medium text-neutral-500">Hex Code:</label>
        <div className="relative flex-1">
          <input 
            type="text" 
            value={hexInput}
            onChange={handleHexChange}
            placeholder="#ffffff"
            className="w-full px-3 py-1.5 pl-9 text-sm font-mono border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 uppercase focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <div 
            style={{ backgroundColor: color }}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 rounded border border-neutral-300 dark:border-neutral-700 shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard({
  tags,
  tasks,
  habits,
  timelineBlocks,
  onStartTask,
  onToggleHabit,
  onNavigate,
  onUpdateTags,
}: DashboardProps) {
  const todayStr = getLocalDateString();
  const todayBlocks = timelineBlocks.filter((b) => b.date === todayStr);

  // Calculate audit coverage
  const totalDayMinutes = 1440;
  
  // Group duration by tag
  const tagDurations: Record<string, number> = {};
  tags.forEach((tag) => {
    tagDurations[tag.id] = 0;
  });

  let totalLoggedMinutes = 0;
  todayBlocks.forEach((block) => {
    const duration = block.endTime - block.startTime;
    if (duration > 0) {
      tagDurations[block.tagId] = (tagDurations[block.tagId] || 0) + duration;
      totalLoggedMinutes += duration;
    }
  });

  const unloggedMinutes = Math.max(0, totalDayMinutes - totalLoggedMinutes);
  const loggedPercentage = Math.min(100, Math.round((totalLoggedMinutes / totalDayMinutes) * 100));

  // Sort pending tasks by Priority (High -> Med -> Low)
  const pendingTasks = tasks
    .filter((t) => !t.completed)
    .sort((a, b) => {
      const priorityWeights = { High: 3, Med: 2, Low: 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    });

  const [selectedTagForEdit, setSelectedTagForEdit] = useState<Tag | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editColor, setEditColor] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [selectedCategoryIdWeekly, setSelectedCategoryIdWeekly] = useState<string>(() => {
    return tags.length > 0 ? tags[0].id : '';
  });

  // Ensure selectedCategoryIdWeekly stays valid
  useEffect(() => {
    if (tags.length > 0 && (!selectedCategoryIdWeekly || !tags.some(t => t.id === selectedCategoryIdWeekly))) {
      setSelectedCategoryIdWeekly(tags[0].id);
    }
  }, [tags, selectedCategoryIdWeekly]);

  // Helper to get past 7 days of dates (including today)
  const getLast7Days = () => {
    const list = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const year = d.getFullYear();
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      list.push({ dateStr, dayName });
    }
    return list;
  };

  const last7DaysList = getLast7Days();
  const activeWeeklyTag = tags.find((t) => t.id === selectedCategoryIdWeekly) || tags[0];

  const weeklyTrend = last7DaysList.map((day) => {
    const dayBlocks = timelineBlocks.filter(
      (b) => b.date === day.dateStr && b.tagId === (activeWeeklyTag?.id || '')
    );
    const totalMins = dayBlocks.reduce((sum, b) => sum + Math.max(0, b.endTime - b.startTime), 0);
    const hours = Math.round((totalMins / 60) * 10) / 10;
    return {
      ...day,
      minutes: totalMins,
      hours
    };
  });

  const totalWeeklyMinutes = weeklyTrend.reduce((sum, d) => sum + d.minutes, 0);
  const totalWeeklyHours = Math.round((totalWeeklyMinutes / 60) * 10) / 10;
  const maxWeeklyDailyHours = Math.max(...weeklyTrend.map(d => d.hours), 1);

  // Sync edit states when a tag is selected
  useEffect(() => {
    if (selectedTagForEdit) {
      setEditName(selectedTagForEdit.name);
      setEditDescription(selectedTagForEdit.description || '');
      setEditColor(selectedTagForEdit.color);
      setShowDeleteConfirm(false);
    }
  }, [selectedTagForEdit]);

  const handleAddNewCategory = () => {
    const presetColors = ['#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444', '#14b8a6'];
    const randomColor = presetColors[Math.floor(Math.random() * presetColors.length)];
    
    const newTag: Tag = {
      id: `tag-${Date.now()}`,
      name: 'New Focus Area',
      color: randomColor,
      description: ''
    };

    if (onUpdateTags) {
      onUpdateTags([...tags, newTag]);
    }
    setSelectedTagForEdit(newTag);
  };

  const handleSaveCategoryEdit = () => {
    if (!selectedTagForEdit) return;
    
    const updatedTags = tags.map(t => {
      if (t.id === selectedTagForEdit.id) {
        return {
          ...t,
          name: editName.trim() || 'Untitled Category',
          color: editColor || '#868e96',
          description: editDescription.trim()
        };
      }
      return t;
    });

    if (onUpdateTags) {
      onUpdateTags(updatedTags);
    }
    setSelectedTagForEdit(null);
  };

  const executeDeleteCategory = () => {
    if (!selectedTagForEdit) return;
    const filteredTags = tags.filter(t => t.id !== selectedTagForEdit.id);
    if (onUpdateTags) {
      onUpdateTags(filteredTags);
    }
    setSelectedTagForEdit(null);
  };

  return (
    <div className="space-y-8 py-2 animate-fade-in" id="dashboard-tab">
      {/* Category Selector (Now styled like the Tier I card and tracking weekly stats) */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 interactive-card" id="category-weekly-audits">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-neutral-100 dark:border-neutral-800/80">
          <div>
            <h2 className="text-lg font-sans font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-indigo-500 animate-pulse" />
              Category Selector & Weekly Audits
            </h2>
          </div>
          <div className="text-left md:text-right">
            <span className="text-2xl font-mono font-bold text-neutral-800 dark:text-neutral-200">
              {totalWeeklyHours}h
            </span>
            <span className="text-xs text-neutral-400 font-sans block">
              Spent this week ({activeWeeklyTag?.name || 'Selected'})
            </span>
          </div>
        </div>

        {/* Categories Horizontal Stack Grid */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1" id="category-selector-container">
          <AnimatePresence initial={false}>
            {tags.map((tag) => {
              const isSelected = tag.id === selectedCategoryIdWeekly;
              return (
                <motion.div
                  key={tag.id}
                  layoutId={`category-item-${tag.id}`}
                  initial={{ opacity: 0, scale: 0.8, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8, y: -15 }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-xl border transition-colors text-xs font-medium font-sans cursor-pointer select-none ${
                    isSelected 
                      ? 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-xs scale-[1.01]' 
                      : 'bg-neutral-50/50 dark:bg-neutral-900/40 border-neutral-200 dark:border-neutral-800/80 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 hover:border-neutral-300 dark:hover:bg-neutral-800 dark:hover:border-neutral-700'
                  }`}
                  style={{ borderLeft: `4px solid ${tag.color}` }}
                  onClick={() => setSelectedCategoryIdWeekly(tag.id)}
                  title={tag.description || 'Click to view weekly trend'}
                >
                  <span className="font-semibold">{tag.name}</span>
                  <span className="w-2 h-2 rounded-full shadow-xs shrink-0" style={{ backgroundColor: tag.color }} />
                  
                  {/* Small edit button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTagForEdit(tag);
                    }}
                    className="p-1 rounded-md text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors ml-1 cursor-pointer"
                    title="Edit category settings"
                  >
                    <Edit2 className="h-3 w-3" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>

          <button
            onClick={handleAddNewCategory}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-505 text-white font-sans text-xs font-extrabold transition-all cursor-pointer shadow-sm active:scale-95 hover:brightness-110"
          >
            <Plus className="h-4 w-4" />
            <span>Add Category</span>
          </button>
        </div>
      </div>

      {/* TIER 1: The Audit Overview Progress Bar */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 interactive-card" id="tier-audit-overview">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-sans font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-indigo-500" />
              Tier I: 24-Hour Time Audit Ratio
            </h2>
          </div>
          <div className="text-right">
            <span className="text-2xl font-mono font-bold text-neutral-800 dark:text-neutral-200">{loggedPercentage}%</span>
            <span className="text-xs text-neutral-400 font-sans block">Audited ({Math.round(totalLoggedMinutes / 60)}h / 24h)</span>
          </div>
        </div>

        {/* The horizontal bar chart */}
        <div className="h-8 w-full flex overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-230 dark:border-neutral-700">
          {tags.map((tag) => {
            const mins = tagDurations[tag.id] || 0;
            const pct = (mins / totalDayMinutes) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={tag.id}
                style={{ width: `${pct}%`, backgroundColor: tag.color }}
                className="h-full transition-all relative group cursor-help border-r border-black/5"
                title={`${tag.name}: ${Math.round(mins / 60 * 10) / 10} hours (${Math.round(pct)}%)`}
              />
            );
          })}
          {unloggedMinutes > 0 && (
            <div
              style={{ width: `${(unloggedMinutes / totalDayMinutes) * 100}%` }}
              className="h-full bg-neutral-200/50 dark:bg-neutral-800/80 transition-all flex items-center justify-center text-[10px] text-neutral-400 font-mono"
              title={`Unaudited gaps: ${Math.round(unloggedMinutes / 60 * 10) / 10} hours (${Math.round((unloggedMinutes / totalDayMinutes) * 100)}%)`}
            >
              {unloggedMinutes > 120 && 'Unaudited Gaps'}
            </div>
          )}
        </div>

        {/* Tag Color Legend Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
          {tags.map((tag) => {
            const mins = tagDurations[tag.id] || 0;
            const hours = Math.round((mins / 60) * 10) / 10;
            return (
              <div key={tag.id} className="flex flex-col p-2 rounded-lg bg-neutral-50/55 dark:bg-neutral-950/20 border border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
                  <span className="text-xs font-medium text-neutral-700 dark:text-neutral-300 font-sans truncate">{tag.name}</span>
                </div>
                <span className="text-sm font-mono font-bold mt-1 text-neutral-800 dark:text-neutral-200">{hours}h</span>
              </div>
            );
          })}
          <div className="flex flex-col p-2 rounded-lg bg-neutral-100/50 dark:bg-neutral-800/30 border border-dashed border-neutral-200 dark:border-neutral-700">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-300 dark:bg-neutral-600" />
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 font-sans">Unlogged</span>
            </div>
            <span className="text-sm font-mono font-bold mt-1 text-neutral-700 dark:text-neutral-300">
              {Math.round((unloggedMinutes / 60) * 10) / 10}h
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TIER 2: Active Execution Part */}
        <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 interactive-card" id="tier-active-execution">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100 dark:border-neutral-800 mb-4">
            <div>
              <h2 className="text-lg font-sans font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Play className="h-5 w-5 text-emerald-500" />
                Tier II: Active Execution
              </h2>
            </div>
            <button
              onClick={() => onNavigate('tasks')}
              className="text-xs font-sans font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              Task Engine →
            </button>
          </div>

          <div className="flex-1 space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {pendingTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-neutral-400">
                <Check className="h-10 w-10 text-emerald-400 mb-2" />
                <p className="text-sm font-sans font-medium">All tasks audited and complete!</p>
                <p className="text-xs font-sans mt-1">Excellent productivity cycle today.</p>
              </div>
            ) : (
              pendingTasks.map((task) => {
                const taskTag = tags.find((t) => t.id === task.tagId);
                const priorityColors = {
                  High: 'bg-red-50 text-red-600 border border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30',
                  Med: 'bg-amber-50 text-amber-600 border border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30',
                  Low: 'bg-neutral-50 text-neutral-600 border border-neutral-200 dark:bg-neutral-800 dark:text-neutral-400 dark:border-neutral-700',
                };

                return (
                  <div
                    key={task.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-neutral-100 bg-neutral-50 hover:bg-neutral-100/60 dark:border-neutral-800 dark:bg-neutral-950/40 dark:hover:bg-neutral-800/40 transition-shadow"
                  >
                    <div className="space-y-1 sm:max-w-[70%]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full font-mono ${priorityColors[task.priority]}`}>
                          {task.priority}
                        </span>
                        {taskTag && (
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-sans text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 border border-neutral-200/80 dark:border-neutral-700"
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: taskTag.color }} />
                            {taskTag.name}
                          </span>
                        )}
                        {task.subtasks.length > 0 && (
                          <span className="text-[10px] font-mono text-neutral-400">
                            ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} Checklists)
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold font-sans text-neutral-800 dark:text-neutral-200">
                        {task.title}
                      </h3>
                    </div>

                    <button
                      onClick={() => onStartTask(task)}
                      className="flex items-center justify-center gap-1.5 self-start sm:self-center px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-xs font-sans font-semibold dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 transition-colors shadow-sm cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Start Log</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* TIER 3: Daily Maintenance (Habits Tracker) */}
        <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 interactive-card" id="tier-daily-maintenance">
          <div className="flex items-center justify-between pb-4 border-b border-neutral-100 dark:border-neutral-800 mb-4">
            <div>
              <h2 className="text-lg font-sans font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-500" />
                Tier III: Daily Maintenance
              </h2>
            </div>
            <button
              onClick={() => onNavigate('habits')}
              className="text-xs font-sans font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              Configure Habits →
            </button>
          </div>

          <div className="flex-1 space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {habits.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-neutral-400">
                <AlertCircle className="h-10 w-10 text-amber-400 mb-2" />
                <p className="text-sm font-sans font-medium">No habits initialized.</p>
                <p className="text-xs font-sans mt-1">Jump to the Habits section to create daily rituals.</p>
              </div>
            ) : (
              habits.map((habit) => {
                const habitTag = tags.find((t) => t.id === habit.tagId);
                return (
                  <div
                    key={habit.id}
                    className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
                      habit.completedToday
                        ? 'bg-emerald-50/40 border-emerald-100 dark:bg-emerald-950/10 dark:border-emerald-900/30'
                        : 'bg-neutral-50 border-neutral-100 hover:bg-neutral-100/60 dark:bg-neutral-950/40 dark:border-neutral-800 dark:hover:bg-neutral-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Checkbox trigger */}
                      <button
                        onClick={() => onToggleHabit(habit)}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer ${
                          habit.completedToday
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : 'border-neutral-300 hover:border-neutral-400 bg-white dark:border-neutral-700 dark:bg-neutral-950'
                        }`}
                        id={`complete-habit-${habit.id}`}
                      >
                        {habit.completedToday && <Check className="h-4 w-4 stroke-[3]" />}
                      </button>

                      <div className="space-y-0.5 min-w-0">
                        <h3
                          className={`text-sm font-semibold font-sans truncate ${
                            habit.completedToday
                              ? 'text-neutral-500 line-through dark:text-neutral-500'
                              : 'text-neutral-800 dark:text-neutral-200'
                          }`}
                        >
                          {habit.title}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {habitTag && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-sans font-medium text-neutral-500"
                            >
                              <span className="h-1.5 w-1.5 rounded-full mr-1" style={{ backgroundColor: habitTag.color }} />
                              {habitTag.name}
                            </span>
                          )}
                          <div className="flex items-center gap-0.5 text-xs text-amber-500 font-mono font-bold">
                            <Flame className="h-3.5 w-3.5 fill-current" />
                            <span>{habit.streak} day streak</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Category Editor Modal */}
      <AnimatePresence>
        {selectedTagForEdit && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-neutral-910/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/40">
              <div className="flex items-center gap-2.5">
                <span className="w-3.5 h-3.5 rounded-full ring-2 ring-white/10" style={{ backgroundColor: editColor }} />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-50 font-sans">
                  Edit Category: {selectedTagForEdit.name}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedTagForEdit(null)}
                className="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 text-neutral-400 hover:text-neutral-600 dark:text-neutral-500 dark:hover:text-neutral-300 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {showDeleteConfirm ? (
                <div className="bg-red-50/70 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/40 rounded-xl p-4.5 space-y-3.5">
                  <h4 className="text-sm font-bold text-red-700 dark:text-red-400">Confirm Deletion</h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans">
                    Are you sure you want to delete the category <strong>"{selectedTagForEdit.name}"</strong>? Related tasks, timeline entries, and logs will keep their details but lose their color attribution tags.
                  </p>
                  <div className="flex items-center gap-2 justify-end">
                    <button 
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={executeDeleteCategory}
                      className="px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-500 rounded-lg shadow-xs cursor-pointer"
                    >
                      Delete Category
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Category Name */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 font-sans">Category Name</label>
                    <input 
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Work, Family..."
                      className="w-full px-3.5 py-2 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 text-neutral-800 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
                    />
                  </div>

                  {/* Description Textbox */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 font-sans">Summary / Description Textbox</label>
                    <textarea 
                      rows={2.5}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Insert the summary of this category / focus area..."
                      className="w-full px-3.5 py-2.5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-neutral-950 text-neutral-800 dark:text-neutral-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans"
                    />
                  </div>

                  {/* Interactive Color Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 font-sans block">Color Selection Palette (HSV)</label>
                    <CustomHSVColorPicker color={editColor} onChangeColor={setEditColor} />
                  </div>
                </>
              )}
            </div>

            {/* Modal Footer */}
            {!showDeleteConfirm && (
              <div className="px-5 py-3.5 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 flex items-center justify-between gap-3">
                {/* Delete button */}
                <button 
                  onClick={() => setShowDeleteConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold dark:bg-red-950/10 dark:hover:bg-red-950/30 dark:text-red-400 transition-colors cursor-pointer border border-red-200/10"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setSelectedTagForEdit(null)}
                    className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveCategoryEdit}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save Changes</span>
                  </button>
                </div>
              </div>
            )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
