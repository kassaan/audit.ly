/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Tag, TimelineBlock, Task } from '../types';
import { minutesToTimeStr, hasOverlap, getLocalDateString, get15MinIntervals } from '../utils/time';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  PlusCircle,
  Clock,
  Heart,
  Smile,
  CheckCircle,
  HelpCircle,
  Sparkles,
  Trash2,
  X,
  ListChecks,
  FileText,
  Brain,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react';

interface TimelineReviewProps {
  tags: Tag[];
  timelineBlocks: TimelineBlock[];
  tasks?: Task[];
  onAddManualBlock: (block: Omit<TimelineBlock, 'id' | 'type'>) => void;
  onDeleteBlock: (blockId: string) => void;
  onUpdateBlock: (blockId: string, updates: Partial<TimelineBlock>) => void;
}

const getClockParts = (totalMinutes: number) => {
  const norm = totalMinutes % 1440;
  const amPm: 'AM' | 'PM' = norm >= 720 ? 'PM' : 'AM';
  let hour = Math.floor(norm / 60);
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  const minute = norm % 60;
  return { hour, minute, amPm };
};

const getMinutesFromParts = (hour: number, minute: number, amPm: 'AM' | 'PM') => {
  let h = hour;
  if (amPm === 'PM' && h < 12) h += 12;
  if (amPm === 'AM' && h === 12) h = 0;
  return h * 60 + minute;
};

interface ClockPickerProps {
  label: string;
  totalMinutes: number;
  onChange: (newMins: number) => void;
}

function ClockPicker({ label, totalMinutes, onChange }: ClockPickerProps) {
  const { hour, minute, amPm } = getClockParts(totalMinutes);
  const [activeMode, setActiveMode] = useState<'hour' | 'minute'>('hour');
  const [draggedArm, setDraggedArm] = useState<'hour' | 'minute' | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleAmPmToggle = (newAmPm: 'AM' | 'PM') => {
    const newMins = getMinutesFromParts(hour, minute, newAmPm);
    onChange(newMins);
  };

  const hrDeg = (hour % 12) * 30 + (minute * 0.5);
  const minDeg = minute * 6;

  const getCoordinatesFromEvent = (clientX: number, clientY: number) => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rawX = clientX - rect.left - centerX;
    const rawY = clientY - rect.top - centerY;
    const scaleX = 120 / rect.width;
    const scaleY = 120 / rect.height;
    return {
      x: rawX * scaleX,
      y: rawY * scaleY,
    };
  };

  const getDistanceToSegment = (px: number, py: number, sx: number, sy: number) => {
    const lenSq = sx * sx + sy * sy;
    if (lenSq === 0) return Math.hypot(px, py);
    let t = (px * sx + py * sy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = t * sx;
    const cy = t * sy;
    return Math.hypot(px - cx, py - cy);
  };

  const updateTimeFromCoords = (x: number, y: number, arm: 'hour' | 'minute') => {
    let angle = Math.atan2(y, x);
    angle = angle + Math.PI / 2; // offset so 12 o'clock is 0
    if (angle < 0) angle += 2 * Math.PI;

    if (arm === 'hour') {
      const hVal = Math.round(angle / (Math.PI / 6));
      let clickedHour = hVal === 0 ? 12 : hVal;
      if (clickedHour > 12) clickedHour = 12;
      const newMins = getMinutesFromParts(clickedHour, minute, amPm);
      onChange(newMins);
    } else {
      const qVal = Math.round(angle / (Math.PI / 2)) % 4;
      const clickedMin = (qVal * 15) % 60;
      const newMins = getMinutesFromParts(hour, clickedMin, amPm);
      onChange(newMins);
    }
  };

  const handleStartDrag = (clientX: number, clientY: number) => {
    const coords = getCoordinatesFromEvent(clientX, clientY);
    if (!coords) return;
    const { x, y } = coords;

    const hrAngleRad = (hrDeg * Math.PI) / 180;
    const hx = 26 * Math.sin(hrAngleRad);
    const hy = -26 * Math.cos(hrAngleRad);

    const minAngleRad = (minDeg * Math.PI) / 180;
    const mx = 45 * Math.sin(minAngleRad);
    const my = -45 * Math.cos(minAngleRad);

    const distToHr = getDistanceToSegment(x, y, hx, hy);
    const distToMin = getDistanceToSegment(x, y, mx, my);
    const distFromCenter = Math.hypot(x, y);

    let chosenArm: 'hour' | 'minute';
    if (distToHr < 10 && distToHr < distToMin) {
      chosenArm = 'hour';
    } else if (distToMin < 10 && distToMin < distToHr) {
      chosenArm = 'minute';
    } else {
      chosenArm = distFromCenter <= 46 ? 'hour' : 'minute';
    }

    setDraggedArm(chosenArm);
    setActiveMode(chosenArm);
    updateTimeFromCoords(x, y, chosenArm);
  };

  useEffect(() => {
    if (!draggedArm) return;

    const handleMouseMove = (e: MouseEvent) => {
      const coords = getCoordinatesFromEvent(e.clientX, e.clientY);
      if (!coords) return;
      updateTimeFromCoords(coords.x, coords.y, draggedArm);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const touch = e.touches[0];
      const coords = getCoordinatesFromEvent(touch.clientX, touch.clientY);
      if (!coords) return;
      updateTimeFromCoords(coords.x, coords.y, draggedArm);
    };

    const handleMouseUp = () => {
      setDraggedArm(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [draggedArm, hour, minute, amPm]);

  return (
    <div className="flex flex-col items-center bg-neutral-100/60 dark:bg-neutral-950 p-4 rounded-2xl border border-neutral-200/60 dark:border-neutral-800 select-none text-center">
      <span className="text-[11px] font-sans font-bold text-neutral-450 dark:text-neutral-500 mb-1.5 uppercase tracking-wider">{label}</span>
      
      <div className="flex items-center gap-1.5 mb-3 bg-white dark:bg-neutral-900 border border-neutral-150 dark:border-neutral-800 px-3 py-1 rounded-xl shadow-3xs">
        <button
          type="button"
          onClick={() => setActiveMode('hour')}
          className={`px-1.5 py-0.5 rounded text-xs font-mono font-black transition-colors ${
            activeMode === 'hour' 
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/75 dark:text-indigo-400' 
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
          }`}
        >
          {hour.toString().padStart(2, '0')}
        </button>
        <span className="text-neutral-400 font-bold">:</span>
        <button
          type="button"
          onClick={() => setActiveMode('minute')}
          className={`px-1.5 py-0.5 rounded text-xs font-mono font-black transition-colors ${
            activeMode === 'minute' 
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/75 dark:text-indigo-400' 
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800'
          }`}
        >
          {minute.toString().padStart(2, '0')}
        </button>

        <div className="flex rounded-lg bg-neutral-100/80 dark:bg-neutral-800 p-0.5 ml-1.5">
          {['AM', 'PM'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleAmPmToggle(p as 'AM' | 'PM')}
              className={`px-1.5 py-0.5 text-[9px] font-sans font-black rounded transition-all ${
                amPm === p 
                  ? 'bg-white text-neutral-950 dark:bg-neutral-900 dark:text-white shadow-3xs' 
                  : 'text-neutral-400 hover:text-neutral-600'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-28 h-28">
        <svg 
          ref={svgRef}
          onMouseDown={(e) => {
            e.preventDefault();
            handleStartDrag(e.clientX, e.clientY);
          }}
          onTouchStart={(e) => {
            if (e.touches.length > 0) {
              handleStartDrag(e.touches[0].clientX, e.touches[0].clientY);
            }
          }}
          viewBox="0 0 120 120" 
          className="w-full h-full bg-white dark:bg-neutral-900 rounded-full border border-neutral-200 dark:border-neutral-800 cursor-pointer shadow-3xs"
        >
          {/* Centered dial handle pivot */}
          <circle cx="60" cy="60" r="3.5" className="fill-indigo-600 dark:fill-indigo-400" />

          {/* Hour Arm */}
          <line
            x1="60"
            y1="60"
            x2="60"
            y2="34"
            className={`stroke-neutral-450 dark:stroke-neutral-550 transition-colors ${
              activeMode === 'hour' ? 'stroke-indigo-600/90 dark:stroke-indigo-400/95' : 'stroke-neutral-400/80 dark:stroke-neutral-600'
            }`}
            strokeWidth="4.5"
            strokeLinecap="round"
            transform={`rotate(${hrDeg} 60 60)`}
          />
          {/* Hour arm tip */}
          <circle
            cx="60"
            cy="34"
            r="4.5"
            className={`transition-colors ${
              activeMode === 'hour' ? 'fill-indigo-600 dark:fill-indigo-450' : 'fill-neutral-450 dark:fill-neutral-550'
            }`}
            transform={`rotate(${hrDeg} 60 60)`}
          />

          {/* Minute Arm */}
          <line
            x1="60"
            y1="60"
            x2="60"
            y2="15"
            className={`transition-colors ${
              activeMode === 'minute' ? 'stroke-indigo-600 dark:stroke-indigo-400' : 'stroke-indigo-500/50 dark:stroke-indigo-400/40'
            }`}
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${minDeg} 60 60)`}
          />
          {/* Minute arm tip */}
          <circle
            cx="60"
            cy="15"
            r="3.5"
            className={`transition-colors ${
              activeMode === 'minute' ? 'fill-indigo-600 dark:fill-indigo-400' : 'fill-indigo-500/50 dark:fill-indigo-400/40'
            }`}
            transform={`rotate(${minDeg} 60 60)`}
          />

          {/* Hour numbers 1-12 */}
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h, i) => {
            const radius = 43;
            const angleRad = (i * 30 * Math.PI) / 180;
            const x = 60 + radius * Math.sin(angleRad);
            const y = 60 - radius * Math.cos(angleRad);
            const isMain = [12, 3, 6, 9].includes(h);

            return (
              <text
                key={h}
                x={x}
                y={y + 3}
                textAnchor="middle"
                className={`text-[8.5px] font-mono leading-none select-none pointer-events-none ${
                  isMain 
                    ? 'font-extrabold fill-neutral-700 dark:fill-neutral-300' 
                    : 'font-medium fill-neutral-450 dark:fill-neutral-550'
                }`}
              >
                {h}
              </text>
            );
          })}

          {/* 5-minute tick intervals surrounding the rim */}
          {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m, i) => {
            const radius = 53;
            const angleRad = (i * 30 * Math.PI) / 180;
            const x = 60 + radius * Math.sin(angleRad);
            const y = 60 - radius * Math.cos(angleRad);
            const isQuarter = m % 15 === 0;

            return (
              <circle
                key={m}
                cx={x}
                cy={y}
                r={isQuarter ? 2.2 : 1.25}
                className={`select-none pointer-events-none ${
                  isQuarter ? 'fill-indigo-500/80 dark:fill-indigo-400/85' : 'fill-neutral-300 dark:fill-neutral-700'
                }`}
              />
            );
          })}
        </svg>
      </div>

      <div className="mt-2 text-[10px] font-mono font-semibold text-neutral-400 uppercase tracking-widest">
        Drag <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{activeMode}</span> Arm
      </div>
    </div>
  );
}

function getSolidColorStyle(tagColor: string) {
  const cleanHex = tagColor.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 200;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 205;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 210;
  
  const isDark = typeof window !== 'undefined' && (
    document.documentElement.classList.contains('dark') ||
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  
  if (isDark) {
    const alpha = 0.22;
    const bgR = Math.floor(r * alpha + 23 * (1 - alpha));
    const bgG = Math.floor(g * alpha + 23 * (1 - alpha));
    const bgB = Math.floor(b * alpha + 23 * (1 - alpha));
    return {
      backgroundColor: `rgb(${bgR}, ${bgG}, ${bgB})`
    };
  } else {
    const alpha = 0.14;
    const bgR = Math.floor(r * alpha + 255 * (1 - alpha));
    const bgG = Math.floor(g * alpha + 255 * (1 - alpha));
    const bgB = Math.floor(b * alpha + 255 * (1 - alpha));
    return {
      backgroundColor: `rgb(${bgR}, ${bgG}, ${bgB})`
    };
  }
}

export default function TimelineReview({
  tags,
  timelineBlocks,
  tasks = [],
  onAddManualBlock,
  onDeleteBlock,
  onUpdateBlock
}: TimelineReviewProps) {
  const todayStr = getLocalDateString();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Confirmation state for deleting a block without browser confirm
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Week Anchor State - manages current week view range (defaults to current date)
  const [currentWeekAnchor, setCurrentWeekAnchor] = useState<Date>(() => new Date());

  // Selected date for mobile view or manual addition context
  const [mobileSelectedDate, setMobileSelectedDate] = useState<string>(todayStr);

  // Selected block for detailed overlay review modal
  const [selectedReviewBlock, setSelectedReviewBlock] = useState<TimelineBlock | null>(null);

  // States for editing the selected block
  const [editReviewTitle, setEditReviewTitle] = useState('');
  const [editReviewStart, setEditReviewStart] = useState(0);
  const [editReviewEnd, setEditReviewEnd] = useState(0);
  const [editReviewTagId, setEditReviewTagId] = useState('');

  // Reset delete confirmation when modal changes
  useEffect(() => {
    setConfirmDeleteId(null);
    if (selectedReviewBlock) {
      setEditReviewTitle(selectedReviewBlock.title);
      setEditReviewStart(selectedReviewBlock.startTime);
      setEditReviewEnd(selectedReviewBlock.endTime);
      setEditReviewTagId(selectedReviewBlock.tagId || '');
    }
  }, [selectedReviewBlock]);

  // States for Manual Filling Gaps
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTagId, setNewTagId] = useState(tags[0]?.id || '');
  const [newStart, setNewStart] = useState<number>(480); // 08:00
  const [newEnd, setNewEnd] = useState<number>(540); // 09:00
  const [auditTargetDate, setAuditTargetDate] = useState<string>(todayStr);

  // Conflict state
  const [overlapError, setOverlapError] = useState<string | null>(null);

  // Real-time current minute pointer state (updates red line)
  const [nowMinutes, setNowMinutes] = useState(0);

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Scroll to 7:30 AM (450px) on load for a highly natural starting viewpoint
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 420; // Scrolls around 7:00 AM
    }
  }, []);

  // Helper arrays & functions
  const dayNamesShort = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const getWeekDates = (anchor: Date): Date[] => {
    const currentDay = anchor.getDay(); // 0 (Sun) - 6 (Sat)
    const sun = new Date(anchor);
    sun.setDate(anchor.getDate() - currentDay);
    
    const dates: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const formatDateToYYYYMMDD = (d: Date): string => {
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const weekDates = getWeekDates(currentWeekAnchor);
  const weekDateStrings = weekDates.map(formatDateToYYYYMMDD);

  // Format the visual calendar header interval (e.g. "Jun 1 – 7, 2026")
  const getHeaderDateRangeLabel = (dates: Date[]): string => {
    if (dates.length === 0) return '';
    const first = dates[0];
    const last = dates[dates.length - 1];
    
    const firstMonth = first.toLocaleDateString('en-US', { month: 'short' });
    const lastMonth = last.toLocaleDateString('en-US', { month: 'short' });
    const firstYear = first.getFullYear();
    const lastYear = last.getFullYear();
    
    if (firstYear !== lastYear) {
      return `${firstMonth} ${first.getDate()}, ${firstYear} – ${lastMonth} ${last.getDate()}, ${lastYear}`;
    }
    if (firstMonth !== lastMonth) {
      return `${firstMonth} ${first.getDate()} – ${lastMonth} ${last.getDate()} ${firstYear}`;
    }
    return `${firstMonth} ${first.getDate()} – ${last.getDate()}, ${firstYear}`;
  };

  // Switch weeks
  const handlePrevWeek = () => {
    setCurrentWeekAnchor((prev) => {
      const d = new Date(prev);
      d.setDate(prev.getDate() - 7);
      return d;
    });
  };

  const handleNextWeek = () => {
    setCurrentWeekAnchor((prev) => {
      const d = new Date(prev);
      d.setDate(prev.getDate() + 7);
      return d;
    });
  };

  const handleGoToToday = () => {
    const today = new Date();
    setCurrentWeekAnchor(today);
    setMobileSelectedDate(todayStr);
  };

  // Check conflicts in real-time
  const validateBlockTimes = (start: number, end: number, dateStr: string, ignoreBlockId?: string) => {
    let adjustedEnd = end;
    if (adjustedEnd === 0 && start > 0) {
      adjustedEnd = 1440;
    }

    if (start >= adjustedEnd) {
      setOverlapError('Clock times are invalid: End time must be ahead of start time.');
      return false;
    }

    const dateBlocks = timelineBlocks.filter((b) => b.date === dateStr && b.id !== ignoreBlockId);
    const overlappingBlock = dateBlocks.find((b) => hasOverlap(start, adjustedEnd, b.startTime, b.endTime));
    if (overlappingBlock) {
      setOverlapError(
        `Time Overlap Error: Manual audit overlaps with "${overlappingBlock.title}" [${minutesToTimeStr(
          overlappingBlock.startTime
        )} - ${minutesToTimeStr(overlappingBlock.endTime)}]. Linear schedule required.`
      );
      return false;
    }

    setOverlapError(null);
    return true;
  };

  const handleTimeSelect = (type: 'start' | 'end', val: number) => {
    if (type === 'start') {
      setNewStart(val);
      let adjustedEnd = newEnd;
      if (adjustedEnd === 0 && val > 0) adjustedEnd = 1440;
      validateBlockTimes(val, adjustedEnd, auditTargetDate);
    } else {
      let adjustedVal = val;
      if (adjustedVal === 0 && newStart > 0) adjustedVal = 1440;
      setNewEnd(adjustedVal);
      validateBlockTimes(newStart, adjustedVal, auditTargetDate);
    }
  };

  // Launch gap filling modal when clicking an empty slot or stretch
  const handleOpenGapFill = (slotStartMin: number, targetColDate: string, preferEndMin?: number) => {
    const roundedStart = Math.min(1425, Math.floor(slotStartMin / 15) * 15);
    const defaultEnd = preferEndMin ? preferEndMin : Math.min(1440, roundedStart + 45); // highly natural default
    setNewStart(roundedStart);
    setNewEnd(defaultEnd);
    setNewTitle('');
    setAuditTargetDate(targetColDate);
    setOverlapError(null);
    validateBlockTimes(roundedStart, defaultEnd, targetColDate);
    setShowAddModal(true);
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateBlockTimes(newStart, newEnd, auditTargetDate) || !newTitle.trim()) return;

    onAddManualBlock({
      title: newTitle.trim(),
      tagId: newTagId,
      startTime: newStart,
      endTime: newEnd,
      date: auditTargetDate
    });

    setShowAddModal(false);
  };

  const handleReviewSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReviewBlock) return;
    if (!validateBlockTimes(editReviewStart, editReviewEnd, selectedReviewBlock.date, selectedReviewBlock.id) || !editReviewTitle.trim()) return;

    onUpdateBlock(selectedReviewBlock.id, {
      title: editReviewTitle.trim(),
      tagId: editReviewTagId,
      startTime: editReviewStart,
      endTime: editReviewEnd,
    });

    setSelectedReviewBlock(null);
  };

  // Algorithm for splitting a single day's hours into unified calendar item rows
  interface CalendarItem {
    type: 'occupied' | 'empty';
    startTime: number;
    endTime: number;
    block?: TimelineBlock;
  }

  const getDayCalendarItems = (dateStr: string): CalendarItem[] => {
    const dayBlocks = timelineBlocks
      .filter((b) => b.date === dateStr)
      .sort((a, b) => a.startTime - b.startTime);
    const items: CalendarItem[] = [];
    
    let current = 0;
    for (const b of dayBlocks) {
      if (b.startTime > current) {
        items.push({
          type: 'empty',
          startTime: current,
          endTime: b.startTime
        });
      }
      items.push({
        type: 'occupied',
        startTime: b.startTime,
        endTime: b.endTime,
        block: b
      });
      current = Math.max(current, b.endTime);
    }
    
    if (current < 1440) {
      items.push({
        type: 'empty',
        startTime: current,
        endTime: 1440
      });
    }
    
    return items;
  };

  // Generate hour labels list (0 to 23)
  const hourIndices = Array.from({ length: 24 }, (_, i) => i);
  const formatHourLabel = (hour: number): string => {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  };

  // Target focused styling element for the review trace lists
  return (
    <div className="space-y-6 py-2" id="timeline-review-tab">
      
      {/* Compact Controls Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-3 dark:border-neutral-800">
        {/* Navigation & Controls Row */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Today snap and Prev/Next arrows */}
          <div className="flex items-center rounded-xl border border-neutral-200 bg-white p-1 dark:border-neutral-800 dark:bg-neutral-950 shadow-2xs">
            <button
              onClick={handleGoToToday}
              className="px-3 py-1.5 text-xs font-sans font-bold text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-all cursor-pointer"
            >
              Today
            </button>
            <div className="h-4 w-[1px] bg-neutral-200 dark:bg-neutral-800 mx-1" />
            <button
              onClick={handlePrevWeek}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 rounded-lg transition-colors cursor-pointer"
              title="Previous Week"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={handleNextWeek}
              className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 rounded-lg transition-colors cursor-pointer"
              title="Next Week"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="text-sm font-sans font-extrabold text-neutral-850 dark:text-neutral-100 bg-neutral-100/50 dark:bg-neutral-950/35 px-3 py-1.5 rounded-xl border border-neutral-150 dark:border-neutral-850">
            {getHeaderDateRangeLabel(weekDates)}
          </span>
        </div>

        <button
          onClick={() => handleOpenGapFill(480, todayStr)} // launch direct add for today
          className="flex items-center gap-1.5 bg-neutral-900 hover:bg-neutral-850 text-white rounded-xl px-4 py-2 text-xs font-sans font-bold dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 cursor-pointer shadow-sm transition-all shrink-0"
          id="btn-add-manual-block"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span>Direct Log Time</span>
        </button>
      </div>

      {/* Responsive Visual stage of Google-style week block list */}
      <div className="w-full">
        
        {/* Main Google Calendar Grid Block */}
        <div className="w-full border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900 shadow-sm flex flex-col overflow-hidden">
             {/* Scrollable Hourly Block grid view container */}
          <div 
            ref={scrollContainerRef}
            className="overflow-y-auto max-h-[620px] relative scroll-smooth bg-neutral-50/15 dark:bg-neutral-950/5"
            style={{ scrollbarGutter: 'stable' }}
          >
            {/* Day column headers row */}
            {/* w-16 matches the hour list on the left side */}
            <div className="sticky top-0 flex border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 z-30">
              {/* Hour column horizontal spacer of width 16 */}
              <div className="w-16 shrink-0 border-r border-neutral-200 dark:border-neutral-800 flex flex-col items-center justify-center text-[10px] font-mono font-bold text-neutral-400 bg-neutral-50 dark:bg-neutral-950">
                GMT
              </div>

              {/* Weekly columns headers */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-7 divide-x divide-neutral-200 dark:divide-neutral-800">
                {weekDates.map((dateObj, idx) => {
                  const colDateStr = formatDateToYYYYMMDD(dateObj);
                  const isToday = colDateStr === todayStr;
                  const isMobileSelected = colDateStr === mobileSelectedDate;

                  return (
                    <div
                      key={colDateStr}
                      onClick={() => setMobileSelectedDate(colDateStr)}
                      className={`p-2.5 text-center transition-all cursor-pointer select-none relative group ${
                        isMobileSelected ? 'block' : 'hidden md:block'
                      } hover:bg-neutral-100/35 dark:hover:bg-neutral-950/10`}
                    >
                      <span className={`text-[10px] font-mono font-bold tracking-wider ${
                        isToday ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : 'text-neutral-400'
                      }`}>
                        {dayNamesShort[dateObj.getDay()]}
                      </span>
                      <div className="mt-1 flex justify-center">
                        <span className={`h-8 w-8 flex items-center justify-center font-sans text-sm font-bold rounded-full transition-all ${
                          isToday 
                            ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 shadow-sm'
                            : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-200/50 dark:hover:bg-neutral-800'
                        }`}>
                          {dateObj.getDate()}
                        </span>
                      </div>

                      {isToday && (
                        <div className="absolute bottom-0 left-2 right-2 h-0.5 bg-indigo-500 rounded-t-full" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            {/* Hour marker system & Week day matrix layer */}
            <div className="relative flex" style={{ height: '1440px' }}>
              
              {/* Hour scale grid lines column */}
              <div className="w-16 shrink-0 border-r border-neutral-200 dark:border-neutral-800 select-none relative bg-white dark:bg-neutral-900 z-10">
                {hourIndices.map((hour) => (
                  <div
                    key={hour}
                    className="absolute right-2 text-[10px] font-mono font-bold text-neutral-400"
                    style={{ top: `${hour * 60 + 4}px` }}
                  >
                    {formatHourLabel(hour)}
                  </div>
                ))}
              </div>

              {/* Underlying Grid Background Lines */}
              <div className="absolute inset-0 pointer-events-none pl-16">
                {hourIndices.map((hour) => (
                  <div
                    key={hour}
                    className="absolute left-0 right-0 border-b border-neutral-100/40 dark:border-neutral-850/20"
                    style={{ top: `${hour * 60}px`, height: '60px' }}
                  />
                ))}
              </div>

              {/* Day Vertical Columns Container */}
              <div className="flex-1 grid grid-cols-1 md:grid-cols-7 divide-x divide-neutral-200 dark:divide-neutral-800 relative h-[1440px]">
                {weekDateStrings.map((colDate) => {
                  const items = getDayCalendarItems(colDate);
                  const isMobileSelected = colDate === mobileSelectedDate;

                  return (
                    <div
                      key={colDate}
                      className={`relative h-[1440px] ${
                        isMobileSelected ? 'block' : 'hidden md:block'
                      }`}
                    >
                      {/* Active Time horizontal tracker on active today column */}
                      {colDate === todayStr && (
                        <div 
                          className="absolute left-0 right-0 z-20 flex items-center pointer-events-none"
                          style={{ top: `${nowMinutes}px` }}
                        >
                          <div className="h-2 w-2 rounded-full bg-rose-550 -ml-1" />
                          <div className="h-[1.5px] flex-1 bg-rose-550" />
                        </div>
                      )}

                      {/* Display Items List */}
                      {items.map((item, index) => {
                        const duration = item.endTime - item.startTime;
                        const topPos = item.startTime;
                        const heightSize = duration;

                        if (item.type === 'occupied' && item.block) {
                          const block = item.block;
                          const blockTag = tags.find((t) => t.id === block.tagId);
                          const borderLeftColor = blockTag?.color || '#cbd5e1';
                          const solidColors = getSolidColorStyle(borderLeftColor);

                          // Fully solid colors style to solve transparent grid leakages
                          const bgStyle = {
                            backgroundColor: solidColors.backgroundColor,
                            borderLeftColor: borderLeftColor,
                          };

                          const isShortBlock = duration <= 15;

                          let titleFontSize = '11px';
                          let titleLineHeight = '14px';
                          let titleMarginTop = '2px';

                          if (duration <= 15) {
                            titleFontSize = '8.5px';
                            titleLineHeight = '10px';
                            titleMarginTop = '0px';
                          } else if (duration <= 30) {
                            titleFontSize = '12px';
                            titleLineHeight = '14px';
                            titleMarginTop = '1px';
                          } else if (duration >= 60) {
                            titleFontSize = '14px';
                            titleLineHeight = '16px';
                            titleMarginTop = '2px';
                          }

                          return (
                            <div
                              key={block.id}
                              onClick={() => setSelectedReviewBlock(block)}
                              style={{
                                top: `${topPos}px`,
                                height: `${heightSize}px`,
                                ...bgStyle
                              }}
                              className={`absolute left-0 right-0 border-l-[3.5px] shadow-2xs hover:shadow-xs text-left overflow-hidden flex flex-col justify-start transition-all cursor-pointer group hover:brightness-[1.02] dark:hover:brightness-[1.08] select-none ${
                                isShortBlock ? 'px-1.5 py-0 justify-center' : 'px-2.5 py-1'
                              }`}
                            >
                              <h4 
                                style={{
                                  fontSize: titleFontSize,
                                  lineHeight: titleLineHeight,
                                  marginTop: titleMarginTop
                                }}
                                className="font-sans font-extrabold text-neutral-900 dark:text-neutral-100 leading-tight truncate group-hover:text-black dark:group-hover:text-white"
                              >
                                {block.title}
                              </h4>
                            </div>
                          );
                        } else {
                          // Unlogged space (represented as retroactive gap filling rows)
                          return (
                            <div
                              key={`empty-${colDate}-${item.startTime}`}
                              onClick={() => handleOpenGapFill(item.startTime, colDate, item.endTime)}
                              style={{
                                top: `${topPos}px`,
                                height: `${heightSize}px`,
                              }}
                              className="absolute left-0 right-0 border-b border-dashed border-neutral-200/20 dark:border-neutral-800/10 hover:bg-indigo-50/10 dark:hover:bg-indigo-950/10 transition-all flex flex-col justify-center items-center cursor-pointer select-none group text-center"
                              title="Click to audit this retroactive open gap interval"
                            >
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center">
                                <PlusCircle className="h-4 w-4 text-indigo-500 hover:scale-110 transition-transform mb-1 shrink-0" />
                                <span className="text-[8px] font-mono font-black text-indigo-500 uppercase tracking-widest pl-0.5">
                                  Audit Gap ({duration}m)
                                </span>
                                <span className="text-[8px] font-mono text-neutral-400">
                                  {minutesToTimeStr(item.startTime)} - {minutesToTimeStr(item.endTime)}
                                </span>
                              </div>
                            </div>
                          );
                        }
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          {/* Mobile view day select bar */}
          <div className="md:hidden flex justify-around border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/40 p-2 text-xs">
            {weekDates.map((dateObj) => {
              const str = formatDateToYYYYMMDD(dateObj);
              const isSel = str === mobileSelectedDate;
              return (
                <button
                  key={str}
                  onClick={() => setMobileSelectedDate(str)}
                  className={`px-2.5 py-1.5 rounded-lg font-sans font-bold transition-all ${
                    isSel 
                      ? 'bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900' 
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  {dayNamesShort[dateObj.getDay()].slice(0, 3)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* COMPACT GAP FILLING DIALOG MODAL */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-xs"
            />

            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="relative w-full max-w-md bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 z-10"
            >
              <form onSubmit={handleManualSave} className="space-y-4">
                <div className="flex items-center gap-2 border-b border-neutral-105 pb-3.5 dark:border-neutral-800">
                  <PlusCircle className="h-5 w-5 text-indigo-500" />
                  <div className="text-left">
                    <h3 className="text-lg font-sans font-black text-neutral-900 dark:text-white">
                      Retroactive Audit Slot
                    </h3>
                    <p className="text-[10px] font-mono text-neutral-400 leading-tight">
                      Target: {new Date(auditTargetDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="space-y-1 text-left">
                  <label htmlFor="audit-activity" className="block text-xs font-semibold text-neutral-500 font-sans">
                    Performed Activity
                  </label>
                  <input
                    id="audit-activity"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Cleared backlogs / Blocked social scrolling"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-805 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 placeholder-neutral-400/70"
                    autoFocus
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label htmlFor="audit-tag" className="block text-xs font-semibold text-neutral-600 dark:text-neutral-450 font-sans">
                    Category Tag
                  </label>
                  <select
                    id="audit-tag"
                    value={newTagId}
                    onChange={(e) => setNewTagId(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 font-sans cursor-pointer"
                  >
                    {tags.map((tag) => (
                      <option 
                        key={tag.id} 
                        value={tag.id}
                        className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                      >
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dual Circle Clock Picker */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1" id="clock-pickers-container">
                  <ClockPicker
                    label="Start Time"
                    totalMinutes={newStart}
                    onChange={(val) => handleTimeSelect('start', val)}
                  />
                  <ClockPicker
                    label="Finish (End) Time"
                    totalMinutes={newEnd}
                    onChange={(val) => handleTimeSelect('end', val)}
                  />
                </div>



                <div className="flex gap-2 justify-end pt-3 border-t border-neutral-100 dark:border-neutral-800">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-neutral-250 hover:bg-neutral-50 text-neutral-500 rounded-lg text-xs font-sans font-bold shadow-2xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={overlapError !== null || !newTitle.trim()}
                    className={`px-4 py-2 rounded-lg text-xs font-sans font-bold transition-all shadow-sm ${
                      overlapError !== null || !newTitle.trim()
                        ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed dark:bg-neutral-800'
                        : 'bg-neutral-900 hover:bg-neutral-850 text-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 cursor-pointer'
                    }`}
                    id="submit-manual-block"
                  >
                    Save Time Audit
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}

        {/* DETAILED REFLECTION & COMPREHENSIVE REVIEWS DIALOG SUBMODAL */}
        {selectedReviewBlock && (() => {
          const block = selectedReviewBlock;
          const blockTag = tags.find((t) => t.id === block.tagId);
          const durationMins = block.endTime - block.startTime;
          const durationHours = Math.round((durationMins / 60) * 10) / 10;
          const matchedTask = block.type === 'task' ? tasks.find((t) => t.id === block.referenceId) : null;

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
              <div
                onClick={() => setSelectedReviewBlock(null)}
                className="absolute inset-0 bg-black/50 backdrop-blur-xs"
                id="block-detail-overlay"
              />

              <motion.div
                initial={{ scale: 0.95, y: 15 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.95, y: 15 }}
                transition={{ type: 'spring', duration: 0.3 }}
                className="relative w-full max-w-lg bg-white rounded-2xl border border-neutral-200 p-6 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900 overflow-y-auto max-h-[90vh] z-10 text-left"
                id="block-detail-window"
              >
                {/* Close Button */}
                <button
                  onClick={() => setSelectedReviewBlock(null)}
                  className="absolute top-4 right-4 p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 dark:text-neutral-500 dark:hover:text-neutral-300 dark:hover:bg-neutral-805 cursor-pointer"
                  title="Close popup"
                  id="close-block-detail-btn"
                >
                  <X className="h-5 w-5" />
                </button>

                {/* Header */}
                <div className="flex items-center gap-2 border-b border-neutral-105 pb-3.5 dark:border-neutral-800">
                  <div className="text-left">
                    <h3 className="text-lg font-sans font-black text-neutral-900 dark:text-white">
                      Edit Logged Time
                    </h3>
                  </div>
                </div>

                <form onSubmit={handleReviewSave} className="space-y-4 pt-3">
                  <div className="space-y-1 text-left">
                    <label htmlFor="edit-audit-activity" className="block text-xs font-semibold text-neutral-500 font-sans">
                      Performed Activity
                    </label>
                    <input
                      id="edit-audit-activity"
                      type="text"
                      required
                      value={editReviewTitle}
                      onChange={(e) => setEditReviewTitle(e.target.value)}
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-805 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 placeholder-neutral-400/70"
                    />
                  </div>

                  <div className="space-y-1 text-left">
                    <label htmlFor="edit-audit-tag" className="block text-xs font-semibold text-neutral-600 dark:text-neutral-450 font-sans">
                      Category Tag
                    </label>
                    <select
                      id="edit-audit-tag"
                      value={editReviewTagId}
                      onChange={(e) => setEditReviewTagId(e.target.value)}
                      className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 font-sans cursor-pointer"
                    >
                      {tags.map((tag) => (
                        <option 
                          key={tag.id} 
                          value={tag.id}
                        >
                          {tag.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Dual Circle Clock Picker */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <ClockPicker
                      label="Start Time"
                      totalMinutes={editReviewStart}
                      onChange={(val) => {
                        setEditReviewStart(val);
                        let adjustedEnd = editReviewEnd;
                        if (adjustedEnd === 0 && val > 0) adjustedEnd = 1440;
                        validateBlockTimes(val, adjustedEnd, block.date, block.id);
                      }}
                    />
                    <ClockPicker
                      label="Finish (End) Time"
                      totalMinutes={editReviewEnd}
                      onChange={(val) => {
                        let adjustedVal = val;
                        if (adjustedVal === 0 && editReviewStart > 0) adjustedVal = 1440;
                        setEditReviewEnd(adjustedVal);
                        validateBlockTimes(editReviewStart, adjustedVal, block.date, block.id);
                      }}
                    />
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-neutral-200 dark:border-neutral-800">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteBlock(block.id);
                        setSelectedReviewBlock(null);
                      }}
                      className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-white hover:bg-rose-600 bg-rose-50 dark:bg-rose-950/20 dark:text-rose-400 py-2.5 px-3 rounded-xl cursor-pointer transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedReviewBlock(null)}
                        className="px-4 py-2 border border-neutral-250 hover:bg-neutral-50 text-neutral-500 rounded-lg text-xs font-sans font-bold shadow-2xs"
                      >
                        Cancel
                      </button>
                      <button
                         type="submit"
                         disabled={overlapError !== null || !editReviewTitle.trim()}
                         className={`px-4 py-2 rounded-lg text-xs font-sans font-bold transition-all shadow-sm ${
                           overlapError !== null || !editReviewTitle.trim()
                             ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed dark:bg-neutral-800'
                             : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                         }`}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
