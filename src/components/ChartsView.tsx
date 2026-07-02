/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Tag, Task, TimelineBlock, Habit } from '../types';
import { getLocalDateString } from '../utils/time';
import { motion, AnimatePresence } from 'motion/react';
import {
  PieChart,
  TrendingUp,
  Grid3X3,
  Percent,
  BarChart,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info,
  Activity,
  Sliders,
  Share2,
  Sun,
  Flame,
  Zap,
  Waves,
  Maximize2,
  Minimize2,
  X,
  Check
} from 'lucide-react';

interface ChartsViewProps {
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  timelineBlocks: TimelineBlock[];
}

export default function ChartsView({ tags, tasks, habits, timelineBlocks }: ChartsViewProps) {
  // Navigation for date selections
  const [activeDonutView, setActiveDonutView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [trendDays, setTrendDays] = useState<7 | 14 | 30>(14);
  const [hoveredDonutSegment, setHoveredDonutSegment] = useState<string | null>(null);
  const [hoveredTrendBar, setHoveredTrendBar] = useState<string | null>(null);
  const [hoveredHeatCell, setHoveredHeatCell] = useState<{ dayIdx: number; hour: number } | null>(null);
  const [hoveredAuditDay, setHoveredAuditDay] = useState<string | null>(null);
  const [hoveredPriorityBar, setHoveredPriorityBar] = useState<'High' | 'Med' | 'Low' | null>(null);
  const [hoveredHabitDay, setHoveredHabitDay] = useState<{ date: string; count: number; dateStr?: string } | null>(null);

  // New Interactive Chart States
  const [activeWaffleView, setActiveWaffleView] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [excludedRadarCategoryIds, setExcludedRadarCategoryIds] = useState<string[]>([]);
  const [excludedSunburstCategoryIds, setExcludedSunburstCategoryIds] = useState<string[]>([]);
  const [habitTimeframe, setHabitTimeframe] = useState<'week' | 'two-weeks' | 'month' | 'three-months' | 'year'>('year');
  const [hoveredRadarSegment, setHoveredRadarSegment] = useState<number | null>(null);
  const [hoveredFlowDayIdx, setHoveredFlowDayIdx] = useState<number | null>(null);
  const [hoveredBubbleId, setHoveredBubbleId] = useState<string | null>(null);
  const [hovered15MinSlot, setHovered15MinSlot] = useState<{ dayIdx: number; slot: number } | null>(null);
  const [hoveredWaffleBlockIdx, setHoveredWaffleBlockIdx] = useState<number | null>(null);
  const [zoomedChartId, setZoomedChartId] = useState<string | null>(null);

  // Category Focus Dynamics States
  const [focusCategoryId, setFocusCategoryId] = useState<string>('');
  const [showAllCategories, setShowAllCategories] = useState(true);
  const [selectedCategoryTrendId, setSelectedCategoryTrendId] = useState<string | null>(null);
  const [hoveredTrendPoint, setHoveredTrendPoint] = useState<{
    tagId: string;
    tagName: string;
    color: string;
    date: string;
    label: string;
    pct: number;
    hours: number;
    x: number;
    y: number;
  } | null>(null);
  const [highlightedTagId, setHighlightedTagId] = useState<string | null>(null);

  // States for Sankey, Sunburst, Joyplot, and Punchcard
  const [hoveredSankeyLink, setHoveredSankeyLink] = useState<{
    id: string;
    sourceName: string;
    targetName: string;
    hours: number;
  } | null>(null);

  const [hoveredSunburstItem, setHoveredSunburstItem] = useState<{
    id: string;
    name: string;
    level: 'inner' | 'middle' | 'outer';
    color: string;
    hours: number;
    pct: number;
    parentName?: string;
  } | null>(null);

  const [hoveredPunchCell, setHoveredPunchCell] = useState<{
    dayIdx: number;
    hour: number;
    minutes: number;
    label: string;
    tagColor: string;
  } | null>(null);

  const [hoveredJoySlot, setHoveredJoySlot] = useState<{
    tagId: string;
    tagName: string;
    hour: number;
    pct: number;
  } | null>(null);

  // Interactive Inclusion/Exclusion Filter States per Chart ID
  const [excludedCategoryIds, setExcludedCategoryIds] = useState<Record<string, string[]>>({});
  const [excludedTaskIds, setExcludedTaskIds] = useState<Record<string, string[]>>({});

  const getFilteredData = (chartId: string) => {
    const hiddenTags = excludedCategoryIds[chartId] || [];
    const hiddenTasks = excludedTaskIds[chartId] || [];

    const fTags = tags.filter(t => !hiddenTags.includes(t.id));
    const fTasks = tasks.filter(t => !hiddenTasks.includes(t.id) && !hiddenTags.includes(t.tagId));
    const fTimelineBlocks = timelineBlocks.filter(b => {
      if (hiddenTags.includes(b.tagId)) return false;
      if (b.type === 'task' && b.referenceId && hiddenTasks.includes(b.referenceId)) return false;
      return true;
    });

    return { tags: fTags, tasks: fTasks, timelineBlocks: fTimelineBlocks };
  };

  const donutFiltered = useMemo(() => getFilteredData('donut'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const waffleFiltered = useMemo(() => getFilteredData('waffle'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const focusDynamicsFiltered = useMemo(() => getFilteredData('focus-dynamics'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const radarFiltered = useMemo(() => getFilteredData('radar'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const sunburstFiltered = useMemo(() => getFilteredData('sunburst'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const chronotypeFiltered = useMemo(() => getFilteredData('chronotype'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const habitFiltered = useMemo(() => getFilteredData('habit'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const sankeyFiltered = useMemo(() => getFilteredData('sankey'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const punchcardFiltered = useMemo(() => getFilteredData('punchcard'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);
  const joyplotFiltered = useMemo(() => getFilteredData('joyplot'), [tags, tasks, timelineBlocks, excludedCategoryIds, excludedTaskIds]);

  const renderZoomControlPanel = (chartId: string) => {
    const hiddenCategoryIds = excludedCategoryIds[chartId] || [];
    const hiddenTaskIds = excludedTaskIds[chartId] || [];

    // All completed tasks
    const relevantTasks = tasks.filter(t => t.completed);

    const toggleCategory = (tagId: string) => {
      setExcludedCategoryIds(prev => {
        const list = prev[chartId] || [];
        const newList = list.includes(tagId) ? list.filter(id => id !== tagId) : [...list, tagId];
        return { ...prev, [chartId]: newList };
      });
    };

    const toggleTask = (taskId: string) => {
      setExcludedTaskIds(prev => {
        const list = prev[chartId] || [];
        const newList = list.includes(taskId) ? list.filter(id => id !== taskId) : [...list, taskId];
        return { ...prev, [chartId]: newList };
      });
    };

    const resetFilters = () => {
      setExcludedCategoryIds(prev => ({ ...prev, [chartId]: [] }));
      setExcludedTaskIds(prev => ({ ...prev, [chartId]: [] }));
    };

    return (
      <div className="flex flex-col justify-between h-full bg-slate-50/50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800 p-4 rounded-xl font-sans" id={`panel-${chartId}`}>
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-3">
            <h4 className="font-extrabold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="h-4 w-4 text-indigo-500 shrink-0" />
              Interactive Analytics
            </h4>
            <button
              onClick={resetFilters}
              className="text-[10px] px-2 py-1 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-850 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg font-bold transition-all cursor-pointer hover:shadow-xs"
            >
              Reset Filters
            </button>
          </div>

          <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-normal">
            Customize which domains and specific completed tasks are compiled into this visualization.
          </p>

          {/* Categories Toggle Grid */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase text-slate-405 dark:text-slate-500 tracking-wider block">
              Include / Exclude Domains ({tags.length - hiddenCategoryIds.length} active)
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
              {tags.map(tag => {
                const isExcluded = hiddenCategoryIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    onClick={() => toggleCategory(tag.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all border cursor-pointer select-none leading-none ${
                      isExcluded
                        ? 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 bg-transparent opacity-50'
                        : 'shadow-2xs hover:scale-101 active:scale-95'
                    }`}
                    style={{
                      borderColor: isExcluded ? undefined : `${tag.color}40`,
                      backgroundColor: isExcluded ? undefined : `${tag.color}15`,
                      color: isExcluded ? undefined : tag.color,
                    }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: isExcluded ? '#94a3b8' : tag.color }} />
                    <span className="truncate max-w-[100px]">{tag.name}</span>
                    <span className="text-[10px] font-black">{isExcluded ? '+' : '×'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tasks Toggle Grid */}
          <div className="space-y-2">
            <span className="text-[10px] font-extrabold uppercase text-slate-405 dark:text-slate-500 tracking-wider block">
              Inclusion of Logged Tasks ({relevantTasks.length - hiddenTaskIds.length} active)
            </span>
            {relevantTasks.length === 0 ? (
              <p className="text-[10px] text-slate-400 italic">No completed tasks available in this window.</p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 border border-slate-100 dark:border-slate-800/80 rounded-xl p-2 bg-white/50 dark:bg-slate-950/40">
                {relevantTasks.map(task => {
                  const isExcluded = hiddenTaskIds.includes(task.id);
                  const isTagHidden = hiddenCategoryIds.includes(task.tagId);
                  const tag = tags.find(t => t.id === task.tagId);

                  return (
                    <div
                      key={task.id}
                      onClick={() => !isTagHidden && toggleTask(task.id)}
                      className={`flex items-start gap-2.5 p-2 rounded-lg text-xs transition-colors cursor-pointer select-none ${
                        isTagHidden
                          ? 'opacity-30 cursor-not-allowed bg-slate-50 dark:bg-slate-950/20'
                          : isExcluded
                            ? 'bg-slate-50/50 dark:bg-slate-950/40 opacity-60 text-slate-450 hover:bg-slate-100'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-705 dark:text-slate-300'
                      }`}
                    >
                      <div
                        className={`mt-0.5 w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-all duration-150 ${
                          isExcluded || isTagHidden
                            ? 'border-slate-300 dark:border-slate-700 bg-transparent'
                            : 'shadow-2xs'
                        }`}
                        style={{
                          backgroundColor: isExcluded || isTagHidden ? undefined : (tag?.color || '#6366f1'),
                          borderColor: isExcluded || isTagHidden ? undefined : (tag?.color || '#6366f1'),
                        }}
                      >
                        {!isExcluded && !isTagHidden && (
                          <Check className="h-3 w-3 text-white stroke-[3.5]" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 leading-normal">
                        <p className={`font-semibold truncate ${isExcluded ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>{task.title}</p>
                        {tag && (
                          <span
                            className="text-[9px] font-bold px-1.5 py-0.2 rounded-md font-sans border inline-block mt-1 shrink-0"
                            style={{
                              borderColor: `${tag.color}25`,
                              backgroundColor: `${tag.color}10`,
                              color: tag.color,
                            }}
                          >
                            {tag.name}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-4 text-center">
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
            Modifications apply individually per chart viewport layer
          </p>
        </div>
      </div>
    );
  };

  // Helper: Get local Date object from "YYYY-MM-DD" safely
  const parseLocalDate = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  };

  // Helper: Get date string N days ago
  const getDateNDaysAgoStr = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    const year = d.getFullYear();
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // List of last 30 date strings for quick parsing lookup
  const last30Dates = useMemo(() => {
    const dates: string[] = [];
    for (let i = 29; i >= 0; i--) {
      dates.push(getDateNDaysAgoStr(i));
    }
    return dates;
  }, []);

  const todayStr = getLocalDateString();

  const tasksCompletedToday = useMemo(() => {
    return tasks.filter(t => t.completed && (!t.endTime || t.endTime.startsWith(todayStr))).length;
  }, [tasks, todayStr]);

  const wastedHoursToday = useMemo(() => {
    const trackedMinutesToday = timelineBlocks
      .filter(b => b.date === todayStr)
      .reduce((sum, b) => sum + (b.endTime - b.startTime), 0);
    const hours = Math.max(0, 16 - (trackedMinutesToday / 60));
    return Math.round(hours * 10) / 10;
  }, [timelineBlocks, todayStr]);

  const focusCategoryMinsToday = useMemo(() => {
    const targetId = focusCategoryId || (tags[0]?.id || '');
    if (!targetId) return 0;
    return timelineBlocks
      .filter(b => b.date === todayStr && b.tagId === targetId)
      .reduce((sum, b) => sum + (b.endTime - b.startTime), 0);
  }, [timelineBlocks, todayStr, focusCategoryId, tags]);

  const focusCategoryHoursToday = Math.round((focusCategoryMinsToday / 60) * 10) / 10;

  // ==========================================
  // 1. DOMAIN DISTRIBUTION (Donut Chart Data)
  // ==========================================
  const donutData = useMemo(() => {
    const tags = donutFiltered.tags;
    const timelineBlocks = donutFiltered.timelineBlocks;
    // Filter blocks based on the view
    let targetDates = [todayStr];
    if (activeDonutView === 'weekly') {
      targetDates = last30Dates.slice(-7);
    } else if (activeDonutView === 'monthly') {
      targetDates = last30Dates;
    }

    const durationByTag: Record<string, number> = {};
    tags.forEach(t => {
      durationByTag[t.id] = 0;
    });

    timelineBlocks.forEach(b => {
      if (targetDates.includes(b.date)) {
        const mins = Math.max(0, b.endTime - b.startTime);
        if (durationByTag[b.tagId] !== undefined) {
          durationByTag[b.tagId] += mins;
        } else {
          durationByTag[b.tagId] = mins;
        }
      }
    });

    const totalMins = Object.values(durationByTag).reduce((a, b) => a + b, 0);

    const segments = tags.map(tag => {
      const mins = durationByTag[tag.id] || 0;
      const hours = mins / 60;
      const percentage = totalMins > 0 ? (mins / totalMins) * 100 : 0;
      const dailyAverage = percentage > 0 ? hours / targetDates.length : 0;
      return {
        id: tag.id,
        name: tag.name,
        color: tag.color,
        hours,
        dailyAverage,
        percentage
      };
    }).filter(s => s.hours > 0);

    return {
      segments,
      totalMins,
      totalHours: totalMins / 60
    };
  }, [activeDonutView, donutFiltered, todayStr, last30Dates]);

  // Handle Donut Coordinates
  const donutCoordinates = useMemo(() => {
    let accumulatedPercent = 0;
    return donutData.segments.map(s => {
      const startAngle = (accumulatedPercent * 360) / 100;
      accumulatedPercent += s.percentage;
      const endAngle = (accumulatedPercent * 360) / 100;

      // Draw SVG Arc
      const r = 50;
      const cx = 60;
      const cy = 60;

      // Angles to Radians
      const startRad = ((startAngle - 90) * Math.PI) / 180;
      const endRad = ((endAngle - 90) * Math.PI) / 180;

      const x1 = cx + r * Math.cos(startRad);
      const y1 = cy + r * Math.sin(startRad);
      const x2 = cx + r * Math.cos(endRad);
      const y2 = cy + r * Math.sin(endRad);

      const largeArcFlag = s.percentage > 50 ? 1 : 0;

      const d = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArcFlag} 1 ${x2} ${y2}`;

      return {
        ...s,
        d,
        centerAngle: startAngle + s.percentage / 2
      };
    });
  }, [donutData.segments]);


  // ==========================================
  // 2. TIME-ALLOCATION TRENDS (Stacked Bar)
  // ==========================================
  const trendsData = useMemo(() => {
    const tags = focusDynamicsFiltered.tags;
    const timelineBlocks = focusDynamicsFiltered.timelineBlocks;
    const requestedDates = last30Dates.slice(-trendDays);

    const datesData = requestedDates.map(date => {
      const loggedByTag: Record<string, number> = {};
      tags.forEach(t => { loggedByTag[t.id] = 0; });

      timelineBlocks.filter(b => b.date === date).forEach(b => {
        const mins = b.endTime - b.startTime;
        loggedByTag[b.tagId] = (loggedByTag[b.tagId] || 0) + mins;
      });

      let totalMins = 0;
      const hoursData = tags.map(t => {
        const h = (loggedByTag[t.id] || 0) / 60;
        totalMins += (loggedByTag[t.id] || 0);
        return {
          tagId: t.id,
          name: t.name,
          color: t.color,
          hours: h
        };
      });

      // Capped at 24 hours
      const totalHours = Math.min(24, totalMins / 60);

      // Label for date
      const dateObj = parseLocalDate(date);
      const label = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

      return {
        date,
        label,
        weekday,
        totalHours,
        hoursData
      };
    });

    return datesData;
  }, [trendDays, focusDynamicsFiltered, last30Dates]);


  // ==========================================
  // 3. CHRONOTYPE & ENERGY MAPPING (Heatmap)
  // ==========================================
  const chronotypeData = useMemo(() => {
    const tags = chronotypeFiltered.tags;
    const timelineBlocks = chronotypeFiltered.timelineBlocks;
    // Group slots by DayOfWeek (0=Mon, 1=Tue... 6=Sun) and Hour of Day (0 to 23)
    // 96-slot maps are pooled across the past 30 days
    const counts: Record<string, Record<number, Record<string, number>>> = {};
    
    // Initializing Mon-Sun arrays
    const daysArr = [0, 1, 2, 3, 4, 5, 6]; // 0: Mon, 6: Sun
    daysArr.forEach(d => {
      counts[d] = {};
      for (let h = 0; h < 24; h++) {
        counts[d][h] = {};
        tags.forEach(t => {
          counts[d][h][t.id] = 0;
        });
      }
    });

    timelineBlocks.forEach(b => {
      // Safely parse date and map to Mon(0) to Sun(6)
      const dateObj = parseLocalDate(b.date);
      let dayOfWeek = dateObj.getDay(); // (0: Sun, 1: Mon...)
      dayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // map Sun to 6, Mon to 0

      if (counts[dayOfWeek]) {
        // Find minutes overlapping with each 1-hour block
        for (let h = 0; h < 24; h++) {
          const hStart = h * 60;
          const hEnd = (h + 1) * 60;

          const overlapStart = Math.max(b.startTime, hStart);
          const overlapEnd = Math.min(b.endTime, hEnd);

          if (overlapStart < overlapEnd) {
            const overlapMins = overlapEnd - overlapStart;
            counts[dayOfWeek][h][b.tagId] = (counts[dayOfWeek][h][b.tagId] || 0) + overlapMins;
          }
        }
      }
    });

    // Resolve max dominances
    const finalGrid = daysArr.map(dayIdx => {
      const hours = Array.from({ length: 24 }).map((_, h) => {
        const tagMinutes = counts[dayIdx][h];
        let maxTagId: string | null = null;
        let maxMins = 0;

        Object.entries(tagMinutes).forEach(([tId, mins]) => {
          if (mins > maxMins) {
            maxMins = mins;
            maxTagId = tId;
          }
        });

        const activeTag = maxTagId ? tags.find(t => t.id === maxTagId) : null;

        return {
          hour: h,
          dominantTagId: maxTagId,
          dominantTagColor: activeTag ? activeTag.color : null,
          dominantTagName: activeTag ? activeTag.name : null,
          minutes: maxMins
        };
      });

      const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      return {
        dayIndex: dayIdx,
        dayName: dayNames[dayIdx],
        hours
      };
    });

    return finalGrid;
  }, [chronotypeFiltered]);


  // ==========================================
  // 4. AUDIT DENSITY INDEX (Discipline Area Chart)
  // ==========================================
  const auditDensityData = useMemo(() => {
    const timelineBlocks = focusDynamicsFiltered.timelineBlocks;
    // Track past 14 days
    const auditDates = last30Dates.slice(-14);

    const densities = auditDates.map(date => {
      const dateBlocks = timelineBlocks.filter(b => b.date === date);
      
      // Calculate filled 15-minute intervals out of 96
      const filled = new Array(96).fill(false);
      dateBlocks.forEach(b => {
        const sInt = Math.floor(b.startTime / 15);
        const eInt = Math.ceil(b.endTime / 15);
        for (let i = sInt; i < eInt; i++) {
          if (i >= 0 && i < 96) {
            filled[i] = true;
          }
        }
      });

      const filledSlots = filled.filter(Boolean).length;
      const densityPct = Math.round((filledSlots / 96) * 100);

      const parsed = parseLocalDate(date);
      const label = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      return {
        date,
        label,
        densityPct,
        filledSlots
      };
    });

    const averageLoggedPct = Math.round(
      densities.reduce((sum, d) => sum + d.densityPct, 0) / Math.max(1, densities.length)
    );

    return {
      densities,
      averageLoggedPct
    };
  }, [focusDynamicsFiltered, last30Dates]);

  // ==========================================
  // Category Focus Dynamics Memoized Tracks
  // ==========================================
  const categoryTrendData = useMemo(() => {
    const tags = focusDynamicsFiltered.tags;
    const timelineBlocks = focusDynamicsFiltered.timelineBlocks;
    const auditDates = last30Dates.slice(-14);

    return auditDates.map(date => {
      const dateBlocks = timelineBlocks.filter(b => b.date === date);
      
      const minutesByTag: Record<string, number> = {};
      tags.forEach(t => {
        minutesByTag[t.id] = 0;
      });

      dateBlocks.forEach(b => {
        const duration = Math.max(0, b.endTime - b.startTime);
        if (minutesByTag[b.tagId] !== undefined) {
          minutesByTag[b.tagId] += duration;
        } else {
          minutesByTag[b.tagId] = duration;
        }
      });

      const percentages: Record<string, number> = {};
      tags.forEach(t => {
        percentages[t.id] = Number(((minutesByTag[t.id] / 1440) * 100).toFixed(1));
      });

      const parsed = parseLocalDate(date);
      const label = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      return {
        date,
        label,
        percentages,
        minutesByTag
      };
    });
  }, [focusDynamicsFiltered, last30Dates]);

  const maxPctInTrend = useMemo(() => {
    let maxVal = 5;
    categoryTrendData.forEach(d => {
      if (showAllCategories) {
        Object.values(d.percentages).forEach(val => {
          const pct = val as number;
          if (pct > maxVal) maxVal = pct;
        });
      } else {
        const activeTagId = selectedCategoryTrendId || tags[0]?.id;
        if (activeTagId) {
          const pct = d.percentages[activeTagId];
          if (pct && pct > maxVal) {
            maxVal = pct;
          }
        }
      }
    });
    return Math.max(5, Math.ceil(maxVal / 5) * 5);
  }, [categoryTrendData, showAllCategories, selectedCategoryTrendId, tags]);


  // ==========================================
  // 5. RADAR/SPIDER CHART (Life Balance Spider Matrix)
  // ==========================================
  const radarData = useMemo(() => {
    const tags = radarFiltered.tags;
    const timelineBlocks = radarFiltered.timelineBlocks;
    let targetDates = [todayStr];
    if (activeDonutView === 'weekly') {
      targetDates = last30Dates.slice(-7);
    } else if (activeDonutView === 'monthly') {
      targetDates = last30Dates; // Safe boundary fallback
    }

    const durationByTag: Record<string, number> = {};
    tags.forEach(t => {
      durationByTag[t.id] = 0;
    });

    timelineBlocks.forEach(b => {
      const bDate = b.date;
      const isWithRange = activeDonutView === 'monthly' 
        ? last30Dates.includes(bDate)
        : targetDates.includes(bDate);

      if (isWithRange) {
        const mins = Math.max(0, b.endTime - b.startTime);
        if (durationByTag[b.tagId] !== undefined) {
          durationByTag[b.tagId] += mins;
        } else {
          durationByTag[b.tagId] = mins;
        }
      }
    });

    const items = tags
      .filter(tag => !excludedRadarCategoryIds.includes(tag.id))
      .map(tag => {
        const hours = (durationByTag[tag.id] || 0) / 60;
        return {
          id: tag.id,
          name: tag.name,
          color: tag.color,
          hours
        };
      });

    const maxHours = Math.max(1.0, ...items.map(i => i.hours));

    return {
      items,
      maxHours,
      totalHours: items.reduce((sum, item) => sum + item.hours, 0)
    };
  }, [activeDonutView, radarFiltered, todayStr, last30Dates, excludedRadarCategoryIds]);

  // Fallback binding mapping
  const last35Dates = useMemo(() => {
    return last30Dates;
  }, [last30Dates]);

  // ==========================================
  // 6. WAFFLE CHART (100 Blocks 10x10 Waking Grid)
  // ==========================================
  const waffleBlocks = useMemo(() => {
    const tags = waffleFiltered.tags;
    const timelineBlocks = waffleFiltered.timelineBlocks;
    const segments = tags.map(tag => {
      let targetDates = [todayStr];
      if (activeWaffleView === 'weekly') {
        targetDates = last30Dates.slice(-7);
      } else if (activeWaffleView === 'monthly') {
        targetDates = last30Dates;
      }

      let totalMins = 0;
      timelineBlocks.forEach(b => {
        if (targetDates.includes(b.date) && b.tagId === tag.id) {
          totalMins += Math.max(0, b.endTime - b.startTime);
        }
      });

      return {
        id: tag.id,
        name: tag.name,
        color: tag.color,
        hours: totalMins / 60
      };
    });

    const totalHours = segments.reduce((sum, s) => sum + s.hours, 0);

    if (totalHours === 0) {
      return [];
    }

    const rawShares = segments.map(s => (s.hours / totalHours) * 100);
    const floorShares = rawShares.map(Math.floor);
    
    let currentSum = floorShares.reduce((a, b) => a + b, 0);
    const diff = 100 - currentSum;

    if (diff > 0) {
      const remainders = rawShares.map((val, idx) => ({
        remainder: val - floorShares[idx],
        index: idx
      }));

      remainders.sort((a, b) => b.remainder - a.remainder);

      for (let i = 0; i < diff; i++) {
        if (remainders[i]) {
          floorShares[remainders[i].index] += 1;
        }
      }
    }

    const blocks: { tagId: string; tagName: string; color: string }[] = [];
    segments.forEach((seg, idx) => {
      const count = floorShares[idx];
      for (let c = 0; c < count; c++) {
        blocks.push({
          tagId: seg.id,
          tagName: seg.name,
          color: seg.color
        });
      }
    });

    return blocks;
  }, [activeWaffleView, tags, timelineBlocks, todayStr, last30Dates]);

  // ==========================================
  // 7. SCATTER / BUBBLE EXECUTION CHART
  // ==========================================
  const bubbleTasks = useMemo(() => {
    const tags = punchcardFiltered.tags;
    const tasks = punchcardFiltered.tasks;
    const timelineBlocks = punchcardFiltered.timelineBlocks;
    const completedTasks = tasks.filter(t => t.completed);

    return completedTasks.map(t => {
      let hour = 12;
      if (t.startTime) {
        try {
          const d = new Date(t.startTime);
          hour = d.getHours() + d.getMinutes() / 60;
        } catch (_) {}
      } else {
        const relatedBlock = timelineBlocks.find(b => b.type === 'task' && b.referenceId === t.id);
        if (relatedBlock) {
          hour = relatedBlock.startTime / 60;
        } else {
          let sum = 0;
          for (let i = 0; i < t.id.length; i++) sum += t.id.charCodeAt(i);
          hour = 8 + (sum % 11); // Deterministic spread
        }
      }

      const tag = tags.find(tg => tg.id === t.tagId);
      const durationMins = Math.round(t.totalSeconds / 60);

      return {
        id: t.id,
        title: t.title,
        priority: t.priority,
        hour,
        durationMins,
        tagColor: tag ? tag.color : '#a855f7',
        tagName: tag ? tag.name : 'Unknown'
      };
    });
  }, [punchcardFiltered]);

  // ==========================================
  // 8. 15-MINUTE WEEKDAY PROFILING GRID
  // ==========================================
  const fifteenMinGridData = useMemo(() => {
    const tags = chronotypeFiltered.tags;
    const timelineBlocks = chronotypeFiltered.timelineBlocks;
    const weekdays = [0, 1, 2, 3, 4, 5, 6]; // 0=Mon, 6=Sun
    const grid: Record<number, Record<number, { tagId: string | null; color: string | null; tagName: string | null; minutes: number }>> = {};

    weekdays.forEach(wd => {
      grid[wd] = {};
      for (let slot = 0; slot < 96; slot++) {
        grid[wd][slot] = { tagId: null, color: null, tagName: null, minutes: 0 };
      }
    });

    const counts: Record<number, Record<number, Record<string, number>>> = {};
    weekdays.forEach(wd => {
      counts[wd] = {};
      for (let slot = 0; slot < 96; slot++) {
        counts[wd][slot] = {};
        tags.forEach(t => {
          counts[wd][slot][t.id] = 0;
        });
      }
    });

    timelineBlocks.forEach(b => {
      const dateObj = parseLocalDate(b.date);
      let dayOfWeek = dateObj.getDay();
      dayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Mon=0, Sun=6

      if (weekdays.includes(dayOfWeek)) {
        for (let slot = 0; slot < 96; slot++) {
          const slotStart = slot * 15;
          const slotEnd = (slot + 1) * 15;

          const overlapStart = Math.max(b.startTime, slotStart);
          const overlapEnd = Math.min(b.endTime, slotEnd);

          if (overlapStart < overlapEnd) {
            const overlapMins = overlapEnd - overlapStart;
            counts[dayOfWeek][slot][b.tagId] = (counts[dayOfWeek][slot][b.tagId] || 0) + overlapMins;
          }
        }
      }
    });

    weekdays.forEach(wd => {
      for (let slot = 0; slot < 96; slot++) {
        let dominantTagId: string | null = null;
        let maxMins = 0;

        Object.entries(counts[wd][slot]).forEach(([tId, mins]) => {
          if (mins > maxMins) {
            maxMins = mins;
            dominantTagId = tId;
          }
        });

        if (dominantTagId && maxMins > 0) {
          const tag = tags.find(t => t.id === dominantTagId);
          grid[wd][slot] = {
            tagId: dominantTagId,
            color: tag ? tag.color : null,
            tagName: tag ? tag.name : null,
            minutes: maxMins
          };
        }
      }
    });

    return grid;
  }, [timelineBlocks, tags]);


  // ==========================================
  // 6. HABIT CONSISTENCY (GitHub Grid Calendar)
  // ==========================================
  const habitGridData = useMemo(() => {
    const timelineBlocks = habitFiltered.timelineBlocks;
    // Generate dates for a full 52-week grid (364 days plus buffer)
    // Starting Sunday of 52 weeks ago
    const today = new Date();
    const startOffset = today.getDay(); // 0 (Sun) to 6 (Sat)
    
    // We go back 52 full weeks ago, beginning on Sunday
    const gridStartDate = new Date(today);
    gridStartDate.setDate(today.getDate() - (52 * 7) - startOffset);

    // Group blocks by date
    const habitBlocksByDate: Record<string, number> = {};
    timelineBlocks.forEach(b => {
      if (b.type === 'habit') {
        habitBlocksByDate[b.date] = (habitBlocksByDate[b.date] || 0) + 1;
      }
    });

    // Create a 53 column x 7 row matrix representing Sun - Sat weeks
    // column: week 0 to 52, row: weekday 0 (Sun) to 6 (Sat)
    const weeks: { date: string; dateStr: string; dayOfWeek: number; count: number }[][] = [];
    
    let currentCursor = new Date(gridStartDate);
    const dateFormatted = (d: Date): string => {
      const y = d.getFullYear();
      const m = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    for (let w = 0; w < 53; w++) {
      const weekDays = [];
      for (let d = 0; d < 7; d++) {
        const dateStr = dateFormatted(currentCursor);
        const count = habitBlocksByDate[dateStr] || 0;
        
        weekDays.push({
          date: currentCursor.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          dateStr,
          dayOfWeek: d,
          count
        });
        
        // Advance by 1 day
        currentCursor.setDate(currentCursor.getDate() + 1);
      }
      weeks.push(weekDays);
    }

    return weeks;
  }, [habitFiltered]);

  const habitGridFiltered = useMemo(() => {
    switch (habitTimeframe) {
      case 'week':
        return habitGridData.slice(-1);
      case 'two-weeks':
        return habitGridData.slice(-2);
      case 'month':
        return habitGridData.slice(-5);
      case 'three-months':
        return habitGridData.slice(-13);
      case 'year':
      default:
        return habitGridData;
    }
  }, [habitGridData, habitTimeframe]);

  const dynamicMonthLabels = useMemo(() => {
    const labels: { text: string; weekIdx: number }[] = [];
    let lastMonth = '';

    habitGridFiltered.forEach((week, wIdx) => {
      const firstDayStr = week[0]?.dateStr;
      if (firstDayStr) {
        const dateObj = parseLocalDate(firstDayStr);
        const monthName = dateObj.toLocaleDateString('en-US', { month: 'short' });
        if (monthName !== lastMonth) {
          labels.push({ text: monthName, weekIdx: wIdx });
          lastMonth = monthName;
        }
      }
    });

    return labels;
  }, [habitGridFiltered]);

  // Color mapper for GitHub Contribution intensities
  const getHabitGridColorClass = (count: number) => {
    if (count === 0) return 'bg-slate-200/50 dark:bg-slate-800/40 border border-transparent';
    if (count === 1) return 'bg-emerald-100 hover:bg-emerald-200 border border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-950';
    if (count === 2) return 'bg-emerald-300 hover:bg-emerald-400 border border-emerald-400 dark:bg-emerald-800/40 dark:border-emerald-800';
    if (count === 3) return 'bg-emerald-500 hover:bg-emerald-600 border border-emerald-600 dark:bg-emerald-600/70 dark:border-emerald-600';
    return 'bg-emerald-700 hover:bg-emerald-850 border border-emerald-800 dark:bg-emerald-500/90 dark:border-emerald-500';
  };

  // ==========================================
  // JOYLINES (Category Wave & Macro Rhythm)
  // ==========================================
  const joyData = useMemo(() => {
    const tags = joyplotFiltered.tags;
    const timelineBlocks = joyplotFiltered.timelineBlocks;
    
    let targetDates = [todayStr];
    if (activeDonutView === 'weekly') {
      targetDates = last30Dates.slice(-7);
    } else if (activeDonutView === 'monthly') {
      targetDates = last30Dates;
    }

    const smoothData = (raw: number[]): number[] => {
      const result: number[] = [];
      const windowSize = 9; // smooth radius
      const half = Math.floor(windowSize / 2);
      for (let i = 0; i < raw.length; i++) {
        let sum = 0;
        let count = 0;
        for (let w = -half; w <= half; w++) {
          const idx = i + w;
          if (idx >= 0 && idx < raw.length) {
            sum += raw[idx];
            count++;
          }
        }
        result.push(count > 0 ? sum / count : 0);
      }
      return result;
    };

    const tracks: Record<string, number[]> = {};
    tags.forEach(t => {
      tracks[t.id] = new Array(96).fill(0);
    });

    timelineBlocks.forEach(b => {
      if (targetDates.includes(b.date) && tracks[b.tagId]) {
        const sSlot = Math.floor(b.startTime / 15);
        const eSlot = Math.min(95, Math.ceil(b.endTime / 15));
        for (let s = sSlot; s < eSlot; s++) {
          if (s >= 0 && s < 96) {
            tracks[b.tagId][s] += 1;
          }
        }
      }
    });

    const smoothedTracks: Record<string, number[]> = {};
    let globalMax = 0.0001;

    tags.forEach(t => {
      const raw = tracks[t.id] || new Array(96).fill(0);
      let sms = smoothData(raw);
      sms = smoothData(sms); // double smooth for extreme aesthetic beauty
      smoothedTracks[t.id] = sms;

      sms.forEach(val => {
        if (val > globalMax) globalMax = val;
      });
    });

    return {
      smoothedTracks,
      globalMax
    };
  }, [joyplotFiltered, activeDonutView, todayStr, last30Dates]);

  // ==========================================
  // SANKEY TIME FLOW DIAGRAM
  // ==========================================
  const sankeyData = useMemo(() => {
    const tags = sankeyFiltered.tags;
    const tasks = sankeyFiltered.tasks;
    const timelineBlocks = sankeyFiltered.timelineBlocks;
    let targetDates = [todayStr];
    if (activeDonutView === 'weekly') {
      targetDates = last30Dates.slice(-7);
    } else if (activeDonutView === 'monthly') {
      targetDates = last30Dates;
    }

    const numDays = targetDates.length;
    
    const minsByTag: Record<string, number> = {};
    tags.forEach(t => { minsByTag[t.id] = 0; });
    
    timelineBlocks.forEach(b => {
      if (targetDates.includes(b.date) && minsByTag[b.tagId] !== undefined) {
        minsByTag[b.tagId] += Math.max(0, b.endTime - b.startTime);
      }
    });

    const loggedMins = Object.values(minsByTag).reduce((sum, v) => sum + v, 0);
    const totalMinsBudget = loggedMins || 1; // Left node value

    const priorityMinsByTag: Record<string, Record<string, number>> = {};
    tags.forEach(t => {
      priorityMinsByTag[t.id] = { High: 0, Med: 0, Low: 0, Routine: 0 };
    });

    const targetTasks = tasks.filter(t => t.completed && t.startTime && targetDates.includes(t.startTime.substring(0, 10)));
    
    targetTasks.forEach(task => {
      if (priorityMinsByTag[task.tagId]) {
        const durMins = Math.round(task.totalSeconds / 60) || 15;
        const prio = (task.priority === 'High' || task.priority === 'Med' || task.priority === 'Low') ? task.priority : 'Low';
        priorityMinsByTag[task.tagId][prio] += durMins;
      }
    });

    tags.forEach(tag => {
      const totalTagLogged = minsByTag[tag.id] || 0;
      const taskSum = priorityMinsByTag[tag.id].High + priorityMinsByTag[tag.id].Med + priorityMinsByTag[tag.id].Low;
      if (totalTagLogged > taskSum) {
        priorityMinsByTag[tag.id].Routine = totalTagLogged - taskSum;
      } else {
        const factor = taskSum > 0 ? totalTagLogged / taskSum : 0;
        priorityMinsByTag[tag.id].High *= factor;
        priorityMinsByTag[tag.id].Med *= factor;
        priorityMinsByTag[tag.id].Low *= factor;
        priorityMinsByTag[tag.id].Routine = 0;
      }
    });

    const height = 300;
    const padding = 12;

    const leftNode = {
      id: 'source_waking',
      label: 'Logged Time',
      value: totalMinsBudget,
      color: '#3b82f6',
      x: 30,
      y: 10,
      h: height - 20
    };

    const middleNodesList = tags.map(t => ({
      id: `tag_${t.id}`,
      label: t.name,
      value: minsByTag[t.id] || 0,
      color: t.color,
    })).filter(n => n.value > 0);

    const middleSum = middleNodesList.reduce((sum, n) => sum + n.value, 0) || 1;
    const availableHeightM = height - (middleNodesList.length - 1) * padding;
    
    let currentY_M = 10;
    const middleNodes = middleNodesList.map(node => {
      const nodeH = (node.value / middleSum) * availableHeightM;
      const n = {
        ...node,
        x: 230,
        y: currentY_M,
        h: Math.max(6, nodeH)
      };
      currentY_M += nodeH + padding;
      return n;
    });

    const prioTotals = { High: 0, Med: 0, Low: 0, Routine: 0 };
    tags.forEach(tag => {
      prioTotals.High += priorityMinsByTag[tag.id].High;
      prioTotals.Med += priorityMinsByTag[tag.id].Med;
      prioTotals.Low += priorityMinsByTag[tag.id].Low;
      prioTotals.Routine += priorityMinsByTag[tag.id].Routine;
    });

    const rightNodesList = [
      { id: 'prio_high', label: 'High Priority Tasks', value: prioTotals.High, color: '#ef4444' },
      { id: 'prio_med', label: 'Medium Priority Tasks', value: prioTotals.Med, color: '#f59e0b' },
      { id: 'prio_low', label: 'Low Priority Tasks', value: prioTotals.Low, color: '#10b981' },
      { id: 'prio_routine', label: 'Ambient/Routine Logs', value: prioTotals.Routine, color: '#6366f1' }
    ].filter(n => n.value > 0);

    const rightSum = rightNodesList.reduce((sum, n) => sum + n.value, 0) || 1;
    const availableHeightR = height - (rightNodesList.length - 1) * padding;
    
    let currentY_R = 10;
    const rightNodes = rightNodesList.map(node => {
      const nodeH = (node.value / rightSum) * availableHeightR;
      const n = {
        ...node,
        x: 430,
        y: currentY_R,
        h: Math.max(6, nodeH)
      };
      currentY_R += nodeH + padding;
      return n;
    });

    let leftOutletY = leftNode.y;
    const middleInletOffsets: Record<string, number> = {};
    middleNodes.forEach(node => {
      middleInletOffsets[node.id] = node.y;
    });

    const links: {
      id: string;
      d: string;
      color: string;
      value: number;
      sourceName: string;
      targetName: string;
    }[] = [];

    middleNodes.forEach(mNode => {
      const val = mNode.value;
      if (val <= 0) return;

      const flowH = (val / totalMinsBudget) * leftNode.h;

      const x1 = leftNode.x + 12;
      const x2 = mNode.x;
      const dx = (x2 - x1) * 0.45;
      const dStr = `M ${x1} ${leftOutletY} C ${x1 + dx} ${leftOutletY}, ${x2 - dx} ${middleInletOffsets[mNode.id]}, ${x2} ${middleInletOffsets[mNode.id]} v ${mNode.h} C ${x2 - dx} ${middleInletOffsets[mNode.id] + mNode.h}, ${x1 + dx} ${leftOutletY + flowH}, ${x1} ${leftOutletY + flowH} Z`;

      links.push({
        id: `flow_L_M_${mNode.id}`,
        d: dStr,
        color: mNode.color,
        value: val,
        sourceName: leftNode.label,
        targetName: mNode.label
      });

      leftOutletY += flowH;
    });

    const middleOutletOffsets: Record<string, number> = {};
    middleNodes.forEach(node => {
      middleOutletOffsets[node.id] = node.y;
    });
    
    const rightInletOffsets: Record<string, number> = {};
    rightNodes.forEach(node => {
      rightInletOffsets[node.id] = node.y;
    });

    middleNodes.forEach(mNode => {
      const tagId = mNode.id.replace('tag_', '');
      const prios = priorityMinsByTag[tagId];
      if (!prios) return;

      ['High', 'Med', 'Low', 'Routine'].forEach(prioKey => {
        const val = prios[prioKey];
        if (val <= 0) return;

        const rId = prioKey === 'High' ? 'prio_high' : prioKey === 'Med' ? 'prio_med' : prioKey === 'Low' ? 'prio_low' : 'prio_routine';
        const rNode = rightNodes.find(n => n.id === rId);
        if (!rNode) return;

        const mFlowH = (val / mNode.value) * mNode.h;
        const rFlowH = (val / rNode.value) * rNode.h;

        const x1 = mNode.x + 12;
        const x2 = rNode.x;
        const dx = (x2 - x1) * 0.45;

        const mY = middleOutletOffsets[mNode.id];
        const rY = rightInletOffsets[rNode.id];

        const dStr = `M ${x1} ${mY} C ${x1 + dx} ${mY}, ${x2 - dx} ${rY}, ${x2} ${rY} v ${rFlowH} C ${x2 - dx} ${rY + rFlowH}, ${x1 + dx} ${mY + mFlowH}, ${x1} ${mY + mFlowH} Z`;

        links.push({
          id: `flow_M_R_${tagId}_${prioKey}`,
          d: dStr,
          color: mNode.color,
          value: val,
          sourceName: mNode.label,
          targetName: rNode.label
        });

        middleOutletOffsets[mNode.id] += mFlowH;
        rightInletOffsets[rNode.id] += rFlowH;
      });
    });

    return {
      leftNode,
      middleNodes,
      rightNodes,
      links
    };
  }, [todayStr, last30Dates, activeDonutView, sankeyFiltered]);

  // ==========================================
  // SUNBURST COMPREHENSIVE CHART
  // ==========================================
  const sunburstData = useMemo(() => {
    const tags = sunburstFiltered.tags;
    const tasks = sunburstFiltered.tasks;
    const timelineBlocks = sunburstFiltered.timelineBlocks;
    let targetDates = [todayStr];
    if (activeDonutView === 'weekly') {
      targetDates = last30Dates.slice(-7);
    } else if (activeDonutView === 'monthly') {
      targetDates = last30Dates;
    }

    const filteredTags = tags.filter(t => !excludedSunburstCategoryIds.includes(t.id));

    const minsByTag: Record<string, number> = {};
    filteredTags.forEach(t => { minsByTag[t.id] = 0; });
    timelineBlocks.forEach(b => {
      if (targetDates.includes(b.date) && minsByTag[b.tagId] !== undefined) {
        minsByTag[b.tagId] += Math.max(0, b.endTime - b.startTime);
      }
    });

    const totalLoggedMins = Object.values(minsByTag).reduce((sum, v) => sum + v, 0) || 1;
    const activeTasks = tasks.filter(t => t.completed && t.startTime && targetDates.includes(t.startTime.substring(0, 10)) && !excludedSunburstCategoryIds.includes(t.tagId));

    const tasksByTagAndPrio: Record<string, Record<string, typeof activeTasks>> = {};
    filteredTags.forEach(t => {
      tasksByTagAndPrio[t.id] = { High: [], Med: [], Low: [], Routine: [] };
    });

    activeTasks.forEach(task => {
      if (tasksByTagAndPrio[task.tagId]) {
        const p = (task.priority === 'High' || task.priority === 'Med' || task.priority === 'Low') ? task.priority : 'Low';
        tasksByTagAndPrio[task.tagId][p].push(task);
      }
    });

    const innerSlices: {
      id: string;
      name: string;
      color: string;
      startAngle: number;
      endAngle: number;
      hours: number;
      percentage: number;
    }[] = [];

    const middleSlices: {
      id: string;
      parentTagId: string;
      name: string;
      color: string;
      startAngle: number;
      endAngle: number;
      hours: number;
      percentage: number;
    }[] = [];

    const outerSlices: {
      id: string;
      parentTagId: string;
      parentPrio: string;
      name: string;
      color: string;
      startAngle: number;
      endAngle: number;
      hours: number;
      percentage: number;
    }[] = [];

    let currentAngle = 0;

    filteredTags.forEach(t => {
      const tMins = minsByTag[t.id] || 0;
      if (tMins <= 0) return;

      const tPct = (tMins / totalLoggedMins) * 100;
      const tAngleSize = (tMins / totalLoggedMins) * 360;

      const startAngle = currentAngle;
      const endAngle = startAngle + tAngleSize;
      currentAngle = endAngle;

      innerSlices.push({
        id: t.id,
        name: t.name,
        color: t.color,
        startAngle,
        endAngle,
        hours: tMins / 60,
        percentage: tPct
      });

      const prioWeights: Record<string, number> = { High: 0, Med: 0, Low: 0, Routine: 0 };
      const tagTasks = tasksByTagAndPrio[t.id];
      
      let tasksSum = 0;
      ['High', 'Med', 'Low'].forEach(prio => {
        const sum = tagTasks[prio].reduce((acc, tk) => acc + (Math.round(tk.totalSeconds / 60) || 15), 0);
        prioWeights[prio] = sum;
        tasksSum += sum;
      });

      if (tMins > tasksSum) {
        prioWeights.Routine = tMins - tasksSum;
      } else {
        const scaling = tasksSum > 0 ? tMins / tasksSum : 0;
        prioWeights.High *= scaling;
        prioWeights.Med *= scaling;
        prioWeights.Low *= scaling;
        prioWeights.Routine = 0;
      }

      let innerCurrentAngle = startAngle;
      const items = ['High', 'Med', 'Low', 'Routine'];

      items.forEach(prioKey => {
        const pMins = prioWeights[prioKey];
        if (pMins <= 0) return;

        const pSize = (pMins / tMins) * tAngleSize;
        const pStart = innerCurrentAngle;
        const pEnd = pStart + pSize;
        innerCurrentAngle = pEnd;

        // Visual Colors for middle slice based on priority
        const prioColor = prioKey === 'High' ? '#ef4444' : prioKey === 'Med' ? '#f59e0b' : prioKey === 'Low' ? '#10b981' : '#6366f1';

        middleSlices.push({
          id: `${t.id}_${prioKey}`,
          parentTagId: t.id,
          name: prioKey === 'Routine' ? 'Ambient Routine' : `${prioKey} Effort`,
          color: prioColor,
          startAngle: pStart,
          endAngle: pEnd,
          hours: pMins / 60,
          percentage: (pMins / totalLoggedMins) * 100
        });

        if (prioKey !== 'Routine') {
          const completedTkList = tagTasks[prioKey];
          if (completedTkList.length > 0) {
            const totalTkSum = completedTkList.reduce((acc, tk) => acc + (Math.round(tk.totalSeconds / 60) || 15), 0) || 1;
            let outerCurrentAngle = pStart;

            completedTkList.forEach((tk) => {
              const tkMins = ((Math.round(tk.totalSeconds / 60) || 15) / totalTkSum) * pMins;
              const tkSize = (tkMins / pMins) * pSize;
              const tkStart = outerCurrentAngle;
              const tkEnd = tkStart + tkSize;
              outerCurrentAngle = tkEnd;

              outerSlices.push({
                id: tk.id,
                parentTagId: t.id,
                parentPrio: prioKey,
                name: tk.title,
                color: t.color, // Ring cohesion using tag colors!
                startAngle: tkStart,
                endAngle: tkEnd,
                hours: tkMins / 60,
                percentage: (tkMins / totalLoggedMins) * 100
              });
            });
          } else {
            outerSlices.push({
              id: `${t.id}_${prioKey}_bg`,
              parentTagId: t.id,
              parentPrio: prioKey,
              name: `${prioKey} Block Logs`,
              color: prioColor,
              startAngle: pStart,
              endAngle: pEnd,
              hours: pMins / 60,
              percentage: (pMins / totalLoggedMins) * 100
            });
          }
        } else {
          outerSlices.push({
            id: `${t.id}_Routine_bg`,
            parentTagId: t.id,
            parentPrio: 'Routine',
            name: `${t.name} Habits & Space`,
            color: prioColor,
            startAngle: pStart,
            endAngle: pEnd,
            hours: pMins / 60,
            percentage: (pMins / totalLoggedMins) * 100
          });
        }
      });
    });

    return {
      innerSlices,
      middleSlices,
      outerSlices,
      totalLoggedHours: totalLoggedMins / 60
    };
  }, [todayStr, last30Dates, activeDonutView, sunburstFiltered, excludedSunburstCategoryIds]);

  // ==========================================
  // PRODUCTIVITY PUNCHCARD
  // ==========================================
  const punchcardData = useMemo(() => {
    const tags = punchcardFiltered.tags;
    const timelineBlocks = punchcardFiltered.timelineBlocks;
    const daysArr = [0, 1, 2, 3, 4, 5, 6];
    const grid: Record<number, Record<number, { minutes: number; tagId: string | null; tagColor: string; label: string }>> = {};

    daysArr.forEach(d => {
      grid[d] = {};
      for (let h = 0; h < 24; h++) {
        grid[d][h] = { minutes: 0, tagId: null, tagColor: '', label: '' };
      }
    });

    const minsByTagAndCell: Record<number, Record<number, Record<string, number>>> = {};
    daysArr.forEach(d => {
      minsByTagAndCell[d] = {};
      for (let h = 0; h < 24; h++) {
        minsByTagAndCell[d][h] = {};
        tags.forEach(t => { minsByTagAndCell[d][h][t.id] = 0; });
      }
    });

    timelineBlocks.forEach(b => {
      const dateObj = parseLocalDate(b.date);
      let dayOfWeek = dateObj.getDay();
      dayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

      if (daysArr.includes(dayOfWeek)) {
        for (let h = 0; h < 24; h++) {
          const hStart = h * 60;
          const hEnd = (h + 1) * 60;
          const overlapStart = Math.max(b.startTime, hStart);
          const overlapEnd = Math.min(b.endTime, hEnd);

          if (overlapStart < overlapEnd) {
            const overlapMins = overlapEnd - overlapStart;
            minsByTagAndCell[dayOfWeek][h][b.tagId] = (minsByTagAndCell[dayOfWeek][h][b.tagId] || 0) + overlapMins;
          }
        }
      }
    });

    let maxMins = 0.0001;
    daysArr.forEach(d => {
      for (let h = 0; h < 24; h++) {
        let cellDominantTagId: string | null = null;
        let cellMaxMins = 0;
        let cellTotalMins = 0;

        Object.entries(minsByTagAndCell[d][h]).forEach(([tId, mins]) => {
          cellTotalMins += mins;
          if (mins > cellMaxMins) {
            cellMaxMins = mins;
            cellDominantTagId = tId;
          }
        });

        const tag = cellDominantTagId ? tags.find(t => t.id === cellDominantTagId) : null;
        grid[d][h] = {
          minutes: cellTotalMins,
          tagId: cellDominantTagId,
          tagColor: tag ? tag.color : 'rgba(148, 163, 184, 0.1)',
          label: tag ? tag.name : 'Ambient'
        };

        if (cellTotalMins > maxMins) maxMins = cellTotalMins;
      }
    });

    return {
      grid,
      maxMins
    };
  }, [punchcardFiltered]);

  const renderZoomButton = (chartId: string) => {
    const isZoomed = zoomedChartId === chartId;
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          setZoomedChartId(isZoomed ? null : chartId);
        }}
        className="p-1 px-[7.5px] text-[10px] font-sans font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-lg shadow-2xs hover:shadow-md transition-all cursor-pointer flex items-center gap-1 shrink-0"
        title={isZoomed ? "Exit Full Screen" : "Full Screen Zoom View"}
      >
        {isZoomed ? <Minimize2 className="h-3 w-3 shrink-0" /> : <Maximize2 className="h-3 w-3 shrink-0" />}
        <span className="hidden sm:inline">{isZoomed ? 'Exit' : 'Zoom'}</span>
      </button>
    );
  };

  // Helper utility to calculate polar arc drawings for SVG Sunburst Slices
  const getSunburstArcPath = (
    cx: number,
    cy: number,
    rInner: number,
    rOuter: number,
    startAngle: number,
    endAngle: number
  ) => {
    let diff = endAngle - startAngle;
    if (diff <= 0) return '';
    if (diff >= 359.95) {
      diff = 359.95;
    }
    const end = startAngle + diff;
    const rad = Math.PI / 180;
    const sRad = (startAngle - 90) * rad;
    const eRad = (end - 90) * rad;

    const xInStart = cx + rInner * Math.cos(sRad);
    const yInStart = cy + rInner * Math.sin(sRad);
    const xInEnd = cx + rInner * Math.cos(eRad);
    const yInEnd = cy + rInner * Math.sin(eRad);

    const xOutStart = cx + rOuter * Math.cos(sRad);
    const yOutStart = cy + rOuter * Math.sin(sRad);
    const xOutEnd = cx + rOuter * Math.cos(eRad);
    const yOutEnd = cy + rOuter * Math.sin(eRad);

    const largeArc = diff > 180 ? 1 : 0;

    return `
      M ${xInStart} ${yInStart}
      L ${xOutStart} ${yOutStart}
      A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${xOutEnd} ${yOutEnd}
      L ${xInEnd} ${yInEnd}
      A ${rInner} ${rInner} 0 ${largeArc} 0 ${xInStart} ${yInStart}
      Z
    `.trim();
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Overview Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 shadow-xs border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <PieChart className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Life Domain Coverage</p>
            <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200 mt-1">{tags.length} Domains</p>
            <p className="text-xs text-slate-500 mt-0.5">Aggregated hourly budgets</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 shadow-xs border border-indigo-100/80 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4 hover:shadow-md transition-all relative">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <label htmlFor="focus-category-select" className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Domain Hours Today</label>
            <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">{focusCategoryHoursToday} hrs</p>
            <select
              id="focus-category-select"
              value={focusCategoryId || (tags[0]?.id || '')}
              onChange={(e) => setFocusCategoryId(e.target.value)}
              className="mt-1 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-indigo-500 rounded-md py-1 px-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
            >
              {tags.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 shadow-xs border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tasks Completed Today</p>
            <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200 mt-1">
              {tasksCompletedToday}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Done queue accomplishments</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 shadow-xs border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <Calendar className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Ritual Consistency</p>
            <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-200 mt-1">
              {timelineBlocks.filter(b => b.type === 'habit' && b.date === todayStr).length} Habits
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Logged completions today</p>
          </div>
        </div>
      </div>

      {/* Bento Grid Layer 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6 border-b border-slate-100 dark:border-slate-800/40">
        
        {/* Chart 1: Domain Distribution */}
        {zoomedChartId === 'donut' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-domain-distribution" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 flex flex-col justify-between transition-all duration-350 ${
          zoomedChartId === 'donut'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50'
            : 'lg:col-span-5'
        }`}>
          <div className={zoomedChartId === 'donut' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'donut' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5">
                  <div className="flex items-center gap-2 min-w-0">
                    <PieChart className="h-5 w-5 text-blue-500 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base truncate">Domain Distribution</h3>
                      <p className="text-slate-400 text-[10px] sm:text-xs mt-0.5 truncate">Percentage breakdown across Universal Tags</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-0.8 rounded-xl shrink-0">
                      {(['daily', 'weekly', 'monthly'] as const).map((view) => (
                        <button
                          key={view}
                          onClick={() => setActiveDonutView(view)}
                          className={`px-2 py-0.8 rounded-md text-[10px] font-bold transition-all capitalize cursor-pointer ${
                            activeDonutView === view
                              ? 'bg-white dark:bg-slate-755 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-405 dark:text-slate-450 hover:text-slate-900'
                          }`}
                        >
                          {view}
                        </button>
                      ))}
                    </div>
                    {renderZoomButton('donut')}
                  </div>
                </div>

                {donutData.segments.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-slate-400">
                    <PieChart className="h-10 w-10 text-slate-300 stroke-1 mb-2 animate-pulse" />
                    <p className="text-sm font-medium">No timeline entries found for the selected viewport</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    {/* SVG Donut Render */}
                    <div className="sm:col-span-6 flex justify-center relative py-2">
                      <svg viewBox="0 0 120 120" className="w-48 h-48 sm:w-56 sm:h-56 transition-all duration-300" style={{ transform: 'rotate(-90deg)' }}>
                        {/* Background track */}
                        <circle cx="60" cy="60" r="50" fill="none" className="stroke-slate-100 dark:stroke-slate-800/40" strokeWidth="8" />
                        
                        {donutCoordinates.map((seg) => {
                          const isHovered = hoveredDonutSegment === seg.id;
                          // Circumference for % segments
                          const strokeDash = 314.159;
                          
                          // Calculate accumulated percentage to create the gap before this segment
                          let accumulatedPercent = 0;
                          for (let i = 0; i < donutCoordinates.length; i++) {
                            if (donutCoordinates[i].id === seg.id) break;
                            accumulatedPercent += donutCoordinates[i].percentage;
                          }

                          const gapBefore = (accumulatedPercent / 100) * strokeDash;
                          const dashLength = (seg.percentage / 100) * strokeDash;

                          return (
                            <circle
                              key={seg.id}
                              cx="60"
                              cy="60"
                              r="50"
                              fill="none"
                              stroke={seg.color}
                              strokeWidth={isHovered ? 12 : 8.5}
                              strokeDasharray={`${dashLength} ${strokeDash}`}
                              strokeDashoffset={-gapBefore}
                              strokeLinecap="round"
                              className="cursor-pointer transition-all duration-350 hover:opacity-95"
                              onMouseEnter={() => setHoveredDonutSegment(seg.id)}
                              onMouseLeave={() => setHoveredDonutSegment(null)}
                            />
                          );
                        })}
                      </svg>
                      
                      {/* Absolute Center Readout */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400">Total hours</p>
                        <p className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 font-mono tracking-tight mt-0.5">
                          {Math.round(donutData.totalHours * 10) / 10}h
                        </p>
                      </div>
                    </div>

                    {/* Right side legends with percentages */}
                    <div className="sm:col-span-6 space-y-3.5 max-h-[360px] overflow-y-auto pr-1">
                      {donutData.segments.map((seg) => (
                        <div
                          key={seg.id}
                          className={`flex items-center justify-between p-2 rounded-xl transition-all ${
                            hoveredDonutSegment === seg.id 
                              ? 'bg-slate-50 dark:bg-slate-800 pl-3 border duration-200' 
                              : 'border border-transparent'
                          }`}
                          style={{ borderColor: hoveredDonutSegment === seg.id ? `${seg.color}33` : 'transparent' }}
                          onMouseEnter={() => setHoveredDonutSegment(seg.id)}
                          onMouseLeave={() => setHoveredDonutSegment(null)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
                            <span className="text-slate-700 dark:text-slate-350 font-semibold text-xs truncate">
                              {seg.name}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                              {Math.round(seg.percentage)}%
                            </span>
                            <span className="text-[10px] text-slate-450 block font-mono">
                              ({Math.round(seg.hours * 10) / 10}h{activeDonutView !== 'daily' && '/avg'})
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {zoomedChartId === 'donut' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('donut')}
              </div>
            )}
          </div>
        </div>
        {/* Chart 2: The "100 Blocks" Waffle Chart */}
        {zoomedChartId === 'waffle' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-waffle-100-blocks" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'waffle'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-7 flex flex-col justify-between'
        }`}>
          <div className={zoomedChartId === 'waffle' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'waffle' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 gap-3 select-none text-left font-sans">
                  <div className="flex items-center gap-2">
                    <Grid3X3 className="h-5 w-5 text-emerald-500" />
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">The "100 Blocks" Waffle Grid</h3>
                      <p className="text-slate-400 text-xs mt-0.5 animate-fade-in">Visualizes 100% of tracked waking categories for selected timeframe</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-0.8 rounded-xl shrink-0">
                      {(['daily', 'weekly', 'monthly'] as const).map((view) => (
                        <button
                          key={view}
                          onClick={() => setActiveWaffleView(view)}
                          className={`px-3 py-1 text-xs font-bold transition-all capitalize cursor-pointer ${
                            activeWaffleView === view
                              ? 'bg-white dark:bg-slate-750 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-405 dark:text-slate-450 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {view}
                        </button>
                      ))}
                    </div>
                    <span className="hidden xs:inline bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-mono px-2 py-0.5 rounded-lg select-none font-bold">1 Block = 1%</span>
                    {renderZoomButton('waffle')}
                  </div>
                </div>

                {waffleBlocks.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-slate-455 text-center">
                    <Grid3X3 className="h-10 w-10 text-slate-350 stroke-1 mb-2 animate-pulse" />
                    <p className="text-xs font-semibold font-sans">Ready to populate 100 cells</p>
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="grid grid-cols-10 gap-1.5 p-1.5 bg-slate-50 dark:bg-slate-900/40 rounded-xl max-w-sm mx-auto shadow-inner border border-slate-100/40 dark:border-slate-800/40 select-none">
                      {waffleBlocks.map((block, bIdx) => {
                        const isHovered = hoveredWaffleBlockIdx === bIdx;
                        return (
                          <div
                            key={bIdx}
                            style={{ backgroundColor: block.color }}
                            className={`aspect-square rounded-[3px] relative cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-transform hover:scale-115 hover:ring-2 hover:ring-slate-400`}
                            onMouseEnter={() => setHoveredWaffleBlockIdx(bIdx)}
                            onMouseLeave={() => setHoveredWaffleBlockIdx(null)}
                          >
                            {isHovered && (
                              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 bg-slate-950 text-white p-2.5 rounded-xl shadow-xl w-36 pointer-events-none text-xxs border border-slate-800 text-center leading-normal font-sans text-xs">
                                <span className="font-extrabold capitalize block pb-0.5" style={{ color: block.color }}>
                                  {block.tagName}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono font-semibold block">1 Block of Waking grid (1%)</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Custom proportional legends below */}
                    <div className="mt-5 flex flex-wrap gap-x-3 gap-y-1.5 justify-center select-none font-sans">
                      {donutData.segments.map(seg => (
                        <div key={seg.id} className="flex items-center gap-1.5 text-[10px] text-slate-505 font-bold font-mono">
                          <span className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: seg.color }} />
                          <span>{seg.name} ({Math.round(seg.percentage)}%)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            {zoomedChartId === 'waffle' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('waffle')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 2 (Heatmap and Area Line) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        


        {/* Chart 4: Category Focus Dynamics (Multi-Line Domain Density Overlays) */}
        {zoomedChartId === 'focus-dynamics' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-audit-density-index" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 flex flex-col justify-between ${
          zoomedChartId === 'focus-dynamics'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50'
            : 'lg:col-span-12'
        }`}>
          <div className={zoomedChartId === 'focus-dynamics' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'focus-dynamics' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-purple-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-lg">Category Focus Dynamics</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Daily time percent allocated across life domains over 14 days</p>
                </div>
              </div>

              {/* Show All Toggle Control */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAllCategories(!showAllCategories);
                    if (showAllCategories && tags.length > 0) {
                      setSelectedCategoryTrendId(tags[0].id);
                    }
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer select-none ${
                    showAllCategories
                      ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/20 dark:text-purple-400 dark:border-purple-800/60'
                      : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${showAllCategories ? 'bg-purple-600 animate-pulse' : 'bg-slate-400'}`} />
                  Show All Categories
                </button>
                {renderZoomButton('focus-dynamics')}
              </div>
            </div>

            {timelineBlocks.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-center">
                <Percent className="h-10 w-10 text-slate-350 stroke-1 animate-pulse mb-1" />
                <p className="text-sm font-semibold">Not enough data pooled yet</p>
              </div>
            ) : (
              <div className="relative pt-2 pb-4">
                {/* Visual Line Chart Container */}
                <div className="h-72 w-full relative">
                  <svg viewBox="0 0 1000 350" className="w-full h-full" preserveAspectRatio="none">
                    {/* SVG Filters definitions for shadows/gradients */}
                    <defs>
                      {tags.map((tag) => (
                        <linearGradient key={`grad-${tag.id}`} id={`grad-${tag.id}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={tag.color} stopOpacity="0.22" />
                          <stop offset="100%" stopColor={tag.color} stopOpacity="0.00" />
                        </linearGradient>
                      ))}
                    </defs>

                    {/* Horizontal Dotted Reference Scales */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                      const y = 310 - ratio * 280;
                      const pctValue = (ratio * maxPctInTrend).toFixed(1);
                      return (
                        <g key={ratio} className="opacity-60">
                          <line
                            x1="60"
                            y1={y}
                            x2="950"
                            y2={y}
                            className="stroke-slate-105 dark:stroke-slate-800/60"
                            strokeWidth="0.8"
                            strokeDasharray="4,6"
                          />
                          <text
                            x="15"
                            y={y + 3}
                            className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px] font-bold"
                          >
                            {pctValue}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Vertical Grid Dates Columns */}
                    {categoryTrendData.map((d, idx) => {
                      const x = 60 + (idx / 13) * 890;
                      return (
                        <g key={`v-grid-${d.date}`}>
                          <line
                            x1={x}
                            y1="30"
                            x2={x}
                            y2="310"
                            className="stroke-slate-100 dark:stroke-slate-850/60"
                            strokeWidth="0.8"
                          />
                          <text
                            x={x}
                            y="332"
                            textAnchor="middle"
                            className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px] font-semibold"
                          >
                            {d.label.split(' ')[1]}
                          </text>
                        </g>
                      );
                    })}

                    {/* Draw Paths (Areas & Polyline strokes for active categories) */}
                    {tags.map((tag) => {
                      const isSelected = selectedCategoryTrendId === tag.id;
                      const isActive = showAllCategories || isSelected;
                      if (!isActive) return null;

                      // Calculate points
                      const points = categoryTrendData.map((d, idx) => {
                        const x = 60 + (idx / 13) * 890;
                        const pct = d.percentages[tag.id] || 0;
                        const y = 310 - (pct / maxPctInTrend) * 280;
                        return { x, y };
                      });

                      const pathD = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                      const areaD = `
                        ${pathD}
                        L ${points[points.length - 1].x} 310
                        L ${points[0].x} 310
                        Z
                      `;

                      const isHighlighted = highlightedTagId === null || highlightedTagId === tag.id;
                      const opacity = isHighlighted ? 0.85 : 0.08;
                      const areaOpacity = isHighlighted ? 0.6 : 0.02;
                      const strokeWidth = highlightedTagId === tag.id ? 3.5 : 2.2;

                      return (
                        <g key={`geom-${tag.id}`} className="transition-all duration-300">
                          {/* Filled semi-transparent area */}
                          <path
                            d={areaD}
                            fill={`url(#grad-${tag.id})`}
                            className="transition-all duration-300 pointer-events-none"
                            style={{ opacity: areaOpacity }}
                          />

                          {/* Line Path */}
                          <path
                            d={pathD}
                            fill="none"
                            stroke={tag.color}
                            strokeWidth={strokeWidth}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="transition-all duration-300 pointer-events-none"
                            style={{ opacity }}
                          />

                          {/* Render visual touch indicators & hover targets on top */}
                          {points.map((p, idx) => {
                            const d = categoryTrendData[idx];
                            const pct = d.percentages[tag.id] || 0;
                            const hours = (d.minutesByTag[tag.id] || 0) / 60;
                            const isPointHovered = hoveredTrendPoint?.tagId === tag.id && hoveredTrendPoint?.date === d.date;

                            return (
                              <g key={`pt-${tag.id}-${d.date}`}>
                                {/* Highlight line when point is hovered */}
                                {isPointHovered && (
                                  <line
                                    x1={p.x}
                                    y1="30"
                                    x2={p.x}
                                    y2="310"
                                    className="stroke-slate-205 dark:stroke-slate-700/60"
                                    strokeWidth="1"
                                    strokeDasharray="2,2"
                                  />
                                )}
                                {/* Invisible wide touchtarget circle (silky interactions) */}
                                <circle
                                  cx={p.x}
                                  cy={p.y}
                                  r="13"
                                  fill="transparent"
                                  className="cursor-pointer"
                                  onMouseEnter={() => {
                                    setHoveredTrendPoint({
                                      tagId: tag.id,
                                      tagName: tag.name,
                                      color: tag.color,
                                      date: d.date,
                                      label: d.label,
                                      pct,
                                      hours,
                                      x: p.x,
                                      y: p.y
                                    });
                                    setHighlightedTagId(tag.id);
                                  }}
                                  onMouseLeave={() => {
                                    setHoveredTrendPoint(null);
                                    setHighlightedTagId(null);
                                  }}
                                />
                                {/* Visible touch indicator */}
                                <circle
                                  cx={p.x}
                                  cy={p.y}
                                  r={isPointHovered ? 5.5 : 2.5}
                                  fill={tag.color}
                                  className="transition-all duration-150 pointer-events-none stroke-white dark:stroke-slate-900"
                                  strokeWidth={isPointHovered ? 1.5 : 0.8}
                                  style={{ opacity }}
                                />
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}
                  </svg>

                  {/* Responsive Absolute Float Overlays */}
                  {hoveredTrendPoint && (
                    <div
                      style={{
                        left: `${(hoveredTrendPoint.x / 1000) * 100}%`,
                        top: `${(hoveredTrendPoint.y / 350) * 100 - 8}%`
                      }}
                      className="absolute -translate-x-1/2 -translate-y-full z-25 bg-slate-900 border border-slate-800 text-white p-3 rounded-xl shadow-xl w-44 pointer-events-none transition-all duration-100"
                    >
                      <div className="flex items-center gap-1.5 pb-1 border-b border-slate-800/80">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredTrendPoint.color }} />
                        <span className="font-extrabold text-[12px] text-slate-100 truncate pb-0.5">
                          {hoveredTrendPoint.tagName}
                        </span>
                      </div>
                      <div className="mt-2 space-y-1 text-left">
                        <p className="text-[10px] text-slate-400 font-bold font-mono uppercase tracking-wider">
                          {hoveredTrendPoint.label}
                        </p>
                        <div className="flex justify-between items-baseline mt-1">
                          <span className="text-[10px] text-slate-400 font-mono">Allocation:</span>
                          <span className="text-sm font-black font-mono text-white">
                            {hoveredTrendPoint.pct}%
                          </span>
                        </div>
                        <div className="flex justify-between items-baseline">
                          <span className="text-[10px] text-slate-400 font-mono">Audited time:</span>
                          <span className="text-[11px] font-bold font-mono text-emerald-400">
                            {hoveredTrendPoint.hours.toFixed(1)} hrs
                          </span>
                        </div>
                      </div>
                      {/* Down-pointing arrow */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-0.5 border-4 border-transparent border-t-slate-900" />
                    </div>
                  )}
                </div>

                {/* X-Axis Range Label Helper */}
                <div className="flex justify-between items-center text-[10px] text-slate-400 font-extrabold uppercase font-mono px-2 select-none">
                  <span>14 Days Ago</span>
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-pulse" />
                    Today
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Selectable Category Legend Chips */}
            {tags.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/40 flex flex-wrap gap-2 justify-center">
                {tags.map((tag) => {
                  const isSelected = selectedCategoryTrendId === tag.id;
                  const isHighlighted = highlightedTagId === tag.id;
                  
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => {
                        setSelectedCategoryTrendId(tag.id);
                        if (showAllCategories) {
                          setShowAllCategories(false);
                        }
                      }}
                      onMouseEnter={() => setHighlightedTagId(tag.id)}
                      onMouseLeave={() => setHighlightedTagId(null)}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all border cursor-pointer select-none ${
                        (!showAllCategories && isSelected)
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-white shadow-sm scale-102'
                          : (showAllCategories || isSelected)
                            ? 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 dark:bg-slate-800/40 dark:text-slate-300 dark:border-slate-800'
                            : 'bg-transparent text-slate-400 border-transparent hover:border-slate-100 hover:bg-slate-50/50 dark:hover:bg-slate-850/50'
                      }`}
                      style={{
                        boxShadow: isHighlighted ? `0 0 0 2px ${tag.color}44` : undefined,
                        borderColor: isHighlighted ? tag.color : undefined
                      }}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-200"
                        style={{
                          backgroundColor: tag.color,
                          transform: isHighlighted ? 'scale(1.2)' : 'none'
                        }}
                      />
                      <span>{tag.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 dark:border-slate-800/20 flex items-center justify-end text-[11px] text-slate-400 font-medium font-sans select-none">
            <span className="hidden xs:block font-mono text-[9px] font-bold text-slate-450 tracking-wider">MULTIVARIATE TIMELINE TRACKING ACTIVE</span>
          </div>
            </div>
            {zoomedChartId === 'focus-dynamics' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('focus-dynamics')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 3: Life Balance Radar Matrix & Sunburst Deep-Dive Focus Wheel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        
        {/* Chart 5: "Life Balance" Radar Spider Matrix */}
        {zoomedChartId === 'radar' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-life-balance-radar" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'radar'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-5 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'radar' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'radar' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 select-none text-left">
              <div className="flex items-center gap-2">
                <Sliders className="h-5 w-5 text-indigo-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">"Life Balance" Matrix</h3>
                  <p className="text-slate-400 text-xs mt-0.5">Symmetry assessment of time metrics per category</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {renderZoomButton('radar')}
              </div>
            </div>

            {radarData.items.length === 0 || radarData.totalHours === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-center">
                <Sliders className="h-10 w-10 text-slate-300 stroke-1 mb-2 animate-pulse" />
                <p className="text-xs font-semibold">No category logs found here</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center">
                <div className="relative w-44 h-44 my-2 select-none">
                  {/* SVG Spider Render */}
                  <svg viewBox="0 0 200 200" className="w-full h-full">
                    {/* Background nested rings */}
                    {[0.25, 0.5, 0.75, 1.0].map((scale, sIdx) => {
                      const r = 80 * scale;
                      return (
                        <circle
                          key={sIdx}
                          cx="100"
                          cy="100"
                          r={r}
                          fill="none"
                          className="stroke-slate-100 dark:stroke-slate-800/60"
                          strokeWidth="1"
                          strokeDasharray={sIdx === 3 ? "none" : "2,3"}
                        />
                      );
                    })}

                    {/* Spider Axis spokes */}
                    {radarData.items.map((item, idx) => {
                      const angle = (2 * Math.PI * idx) / radarData.items.length - Math.PI / 2;
                      const x2 = 100 + 80 * Math.cos(angle);
                      const y2 = 100 + 80 * Math.sin(angle);
                      return (
                        <line
                          key={item.id}
                          x1="100"
                          y1="100"
                          x2={x2}
                          y2={y2}
                          className="stroke-slate-100 dark:stroke-slate-800/40"
                          strokeWidth="1"
                        />
                      );
                    })}

                    {/* Main filled polygon web */}
                    {(() => {
                      const polyPoints = radarData.items.map((item, idx) => {
                        const angle = (2 * Math.PI * idx) / radarData.items.length - Math.PI / 2;
                        const factor = radarData.maxHours > 0 ? item.hours / radarData.maxHours : 0;
                        const r = 80 * factor;
                        const x = 100 + r * Math.cos(angle);
                        const y = 100 + r * Math.sin(angle);
                        return `${x},${y}`;
                      }).join(' ');

                      return (
                        <polygon
                          points={polyPoints}
                          className="fill-indigo-500/15 stroke-indigo-500 dark:fill-indigo-500/20"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                      );
                    })()}

                    {/* Active nodes */}
                    {radarData.items.map((item, idx) => {
                      const angle = (2 * Math.PI * idx) / radarData.items.length - Math.PI / 2;
                      const factor = radarData.maxHours > 0 ? item.hours / radarData.maxHours : 0;
                      const r = 80 * factor;
                      const x = 100 + r * Math.cos(angle);
                      const y = 100 + r * Math.sin(angle);
                      const isHovered = hoveredRadarSegment === idx;

                      return (
                        <g key={item.id} className="cursor-pointer">
                          <circle
                            cx={x}
                            cy={y}
                            r={isHovered ? 7 : 4.5}
                            fill={item.color}
                            className="transition-all stroke-white dark:stroke-slate-900 duration-150 shadow-sm"
                            strokeWidth={isHovered ? 1.8 : 1}
                            onMouseEnter={() => setHoveredRadarSegment(idx)}
                            onMouseLeave={() => setHoveredRadarSegment(null)}
                          />
                        </g>
                      );
                    })}
                  </svg>

                  {/* Absolute Center Readout */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-1">
                    {hoveredRadarSegment !== null ? (
                      <div className="text-center">
                        <p className="text-[9px] font-black uppercase text-slate-450 truncate max-w-[80px]" style={{ color: radarData.items[hoveredRadarSegment].color }}>
                          {radarData.items[hoveredRadarSegment].name}
                        </p>
                        <p className="text-base font-black font-mono mt-0.5 text-slate-800 dark:text-slate-100">
                          {radarData.items[hoveredRadarSegment].hours.toFixed(1)}h
                        </p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <p className="text-[8px] font-bold uppercase tracking-wider text-slate-400">Balance</p>
                        <p className="text-xs font-black font-sans leading-tight text-slate-750 dark:text-slate-205 mt-0.5">Symmetric</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Legend & Interactive selector layout */}
                <div className="w-full mt-4 select-none text-left">
                  <p className="text-[10px] font-extrabold text-slate-404 dark:text-slate-500 uppercase tracking-wider mb-2 text-center">
                    Click to include/exclude category:
                  </p>
                  <div className="flex flex-wrap gap-1.5 justify-center">
                    {tags.map((tag) => {
                      const isExcluded = excludedRadarCategoryIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          onClick={() => {
                            if (isExcluded) {
                              setExcludedRadarCategoryIds(prev => prev.filter(id => id !== tag.id));
                            } else {
                              setExcludedRadarCategoryIds(prev => [...prev, tag.id]);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold transition-all border cursor-pointer ${
                            isExcluded
                              ? 'border-slate-100 dark:border-slate-800 text-slate-400 bg-transparent opacity-60'
                              : 'shadow-2xs'
                          }`}
                          style={{
                            borderColor: isExcluded ? undefined : `${tag.color}40`,
                            backgroundColor: isExcluded ? undefined : `${tag.color}12`,
                            color: isExcluded ? undefined : tag.color,
                          }}
                        >
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: isExcluded ? '#94a3b8' : tag.color }} />
                          <span className="truncate max-w-[80px]">{tag.name}</span>
                          <span className="text-[9px] font-black">{isExcluded ? '+' : '×'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
              </div>
            </div>
            {zoomedChartId === 'radar' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('radar')}
              </div>
            )}
          </div>
        </div>

        {/* Chart 6: Sunburst Deep-Dive focus wheel */}
        {zoomedChartId === 'sunburst' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-sunburst-deep-dive" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'sunburst'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-7 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'sunburst' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'sunburst' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 select-none text-left">
              <div className="flex items-center gap-2">
                <Sun className="h-5 w-5 text-amber-500 animate-spin-slow" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Deep-Dive Sunburst Wheel</h3>
                  <p className="text-slate-404 text-xs mt-0.5">Hierarchical breakdown of Domain ➔ Priority ➔ Specific Task title</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {renderZoomButton('sunburst')}
              </div>
            </div>

            {sunburstData.innerSlices.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-400 text-center">
                <Sun className="h-10 w-10 text-slate-300 stroke-1 mb-2 animate-pulse" />
                <p className="text-xs font-semibold">No hierarchical logs found here</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                {/* SVG Dial */}
                <div className="md:col-span-7 flex justify-center relative select-none">
                  <div className="relative w-52 h-52">
                    <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible">
                      <defs>
                        <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
                          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodOpacity="0.15" />
                        </filter>
                      </defs>

                      {/* Inner Ring Slices */}
                      {sunburstData.innerSlices.map((slice) => {
                        const pathD = getSunburstArcPath(120, 120, 36, 58, slice.startAngle, slice.endAngle);
                        return (
                          <path
                            key={slice.id}
                            d={pathD}
                            fill={slice.color}
                            className="transition-all duration-150 cursor-pointer opacity-90 hover:opacity-100 hover:filter-[url(#shadow)]"
                            onMouseEnter={() => setHoveredSunburstItem({
                              id: slice.id,
                              name: slice.name,
                              level: 'inner',
                              color: slice.color,
                              hours: slice.hours,
                              pct: slice.percentage
                            })}
                            onMouseLeave={() => setHoveredSunburstItem(null)}
                          />
                        );
                      })}

                      {/* Middle Ring Slices (Priorities) */}
                      {sunburstData.middleSlices.map((slice) => {
                        const pathD = getSunburstArcPath(120, 120, 62, 84, slice.startAngle, slice.endAngle);
                        return (
                          <path
                            key={slice.id}
                            d={pathD}
                            fill={slice.color}
                            className="transition-all duration-150 cursor-pointer opacity-80 hover:opacity-100 hover:filter-[url(#shadow)]"
                            onMouseEnter={() => {
                              const parent = sunburstData.innerSlices.find(s => s.id === slice.parentTagId);
                              setHoveredSunburstItem({
                                id: slice.id,
                                name: slice.name,
                                level: 'middle',
                                color: slice.color,
                                hours: slice.hours,
                                pct: slice.percentage,
                                parentName: parent?.name
                              });
                            }}
                            onMouseLeave={() => setHoveredSunburstItem(null)}
                          />
                        );
                      })}

                      {/* Outer Ring Slices (Task Titles) */}
                      {sunburstData.outerSlices.map((slice) => {
                        const pathD = getSunburstArcPath(120, 120, 88, 110, slice.startAngle, slice.endAngle);
                        return (
                          <path
                            key={slice.id}
                            d={pathD}
                            fill={slice.color}
                            className="transition-all duration-150 cursor-pointer opacity-60 hover:opacity-100 hover:filter-[url(#shadow)]"
                            onMouseEnter={() => {
                              const parent = sunburstData.innerSlices.find(s => s.id === slice.parentTagId);
                              setHoveredSunburstItem({
                                id: slice.id,
                                name: slice.name,
                                level: 'outer',
                                color: slice.color,
                                hours: slice.hours,
                                pct: slice.percentage,
                                parentName: `${parent?.name} ➔ ${slice.parentPrio}`
                              });
                            }}
                            onMouseLeave={() => setHoveredSunburstItem(null)}
                          />
                        );
                      })}
                    </svg>

                    {/* Hover text displays in dead center circle */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4 rounded-full mt-1">
                      {hoveredSunburstItem ? (
                        <div className="text-center">
                          <p className="text-[12px] font-extrabold font-mono text-slate-800 dark:text-slate-100">
                            {hoveredSunburstItem.hours.toFixed(1)}h
                          </p>
                          <p className="text-[8px] font-black uppercase text-slate-450 mt-0.5">
                            {hoveredSunburstItem.pct.toFixed(0)}% SHARE
                          </p>
                        </div>
                      ) : (
                        <div className="text-center">
                          <p className="text-[10px] font-black text-slate-800 dark:text-slate-100">
                            {sunburstData.totalLoggedHours.toFixed(1)}h
                          </p>
                          <p className="text-[8px] font-extrabold tracking-wider text-slate-400 uppercase mt-0.5">Tracked</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Info Display reading out selections */}
                <div className="md:col-span-12 lg:col-span-5 h-[155px] flex flex-col justify-center bg-slate-50 dark:bg-slate-950/60 p-4 border border-slate-100 dark:border-slate-800/40 rounded-xl select-none text-left overflow-hidden">
                  {hoveredSunburstItem ? (
                    <div>
                      <p className="text-[8.5px] font-black tracking-normal uppercase px-1.8 py-0.5 rounded-full inline-block font-mono text-white mb-1.5" style={{ backgroundColor: hoveredSunburstItem.color }}>
                        {hoveredSunburstItem.level === 'inner' ? 'Broad Domain' : hoveredSunburstItem.level === 'middle' ? 'Effort Priority' : 'Target Task'}
                      </p>
                      {hoveredSunburstItem.parentName && (
                        <p className="text-[8px] text-slate-400 font-bold font-mono tracking-wide truncate mb-0.5 uppercase">
                          {hoveredSunburstItem.parentName}
                        </p>
                      )}
                      <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate leading-tight mb-2">
                        {hoveredSunburstItem.name}
                      </h4>
                      <div className="flex gap-4 border-t border-slate-150/40 dark:border-slate-800/40 pt-1.5 font-mono">
                        <div>
                          <span className="text-[8.5px] text-slate-400 block font-bold">HOURS</span>
                          <span className="text-xs font-black text-slate-800 dark:text-slate-250 leading-none">{hoveredSunburstItem.hours.toFixed(1)}h</span>
                        </div>
                        <div>
                          <span className="text-[8.5px] text-slate-400 block font-bold">PERCENT</span>
                          <span className="text-xs font-black text-slate-800 dark:text-slate-250 leading-none">{hoveredSunburstItem.pct.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1 py-1">
                      <p className="text-[9.5px] text-slate-550 dark:text-slate-400 font-semibold leading-relaxed">
                        Hover focus wheel to trace task tiers:
                      </p>
                      <div className="flex flex-col gap-0.5 text-[8.5px] font-bold font-mono text-slate-450 mt-1">
                        <p className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-350 dark:bg-slate-650" /> INNER LAYER ➔ Domain classes</p>
                        <p className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-350 dark:bg-slate-650" /> MID LAYER ➔ Activity priorities</p>
                        <p className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-350 dark:bg-slate-650" /> OUT LAYER ➔ Specific task titles</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Legend & Interactive selector layout for Sunburst */}
              <div className="w-full mt-4 select-none text-left border-t border-slate-100 dark:border-slate-800/40 pt-4">
                <p className="text-[10px] font-extrabold text-slate-404 dark:text-slate-500 uppercase tracking-wider mb-2 text-center">
                  Click to include/exclude category for Sunburst:
                </p>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {tags.map((tag) => {
                    const isExcluded = excludedSunburstCategoryIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        onClick={() => {
                          if (isExcluded) {
                            setExcludedSunburstCategoryIds(prev => prev.filter(id => id !== tag.id));
                          } else {
                            setExcludedSunburstCategoryIds(prev => [...prev, tag.id]);
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-bold transition-all border cursor-pointer ${
                          isExcluded
                            ? 'border-slate-100 dark:border-slate-800 text-slate-400 bg-transparent opacity-60'
                            : 'shadow-2xs'
                        }`}
                        style={{
                          borderColor: isExcluded ? undefined : `${tag.color}40`,
                          backgroundColor: isExcluded ? undefined : `${tag.color}12`,
                          color: isExcluded ? undefined : tag.color,
                        }}
                      >
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: isExcluded ? '#94a3b8' : tag.color }} />
                        <span className="truncate max-w-[80px]">{tag.name}</span>
                        <span className="text-[9px] font-black">{isExcluded ? '+' : '×'}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
              </div>
            </div>
            {zoomedChartId === 'sunburst' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('sunburst')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 4: 15-Minute Grid Heatmap Timeline Ribbon */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        
        {zoomedChartId === 'chronotype' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-15-minute-chronotype-ribbon" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'chronotype'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-12 flex flex-col justify-between'
        }`}>
          <div className={zoomedChartId === 'chronotype' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'chronotype' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 select-none text-left">
              <div className="flex items-center gap-2">
                <Grid3X3 className="h-5 w-5 text-emerald-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">The 15-Minute Grid Heatmap</h3>
                  <p className="text-slate-404 text-xs mt-0.5">Weekday-pooled analysis of 15-minute intervals representing dominant audited categories</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {renderZoomButton('chronotype')}
              </div>
            </div>

            {timelineBlocks.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-slate-455 text-center font-sans">
                <Grid3X3 className="h-10 w-10 text-slate-300 stroke-1 mb-2 animate-pulse" />
                <p className="text-xs font-bold font-sans">Ready to structure intervals grid</p>
              </div>
            ) : (
              <div className="py-2">
                <div className="overflow-x-auto select-none custom-scrollbar pb-3 font-sans">
                  <div className="min-w-[760px] space-y-1.5 pr-2">
                    {/* Time Header slots helper ticks */}
                    <div className="flex items-center gap-[4px] text-[8px] font-mono font-bold text-slate-400 select-none pb-1">
                      <div className="w-12 shrink-0 text-left">Day</div>
                      <div className="flex flex-1 justify-between select-none font-mono">
                        <span>12 AM</span>
                        <span>4 AM</span>
                        <span>8 AM</span>
                        <span>12 PM</span>
                        <span>4 PM</span>
                        <span>8 PM</span>
                        <span>11:45 PM</span>
                      </div>
                    </div>

                    {/* Heatmap Row mon to sun */}
                    {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
                      const dayLabel = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][dayIdx];
                      return (
                        <div key={dayIdx} className="flex items-center gap-[4.5px]">
                          {/* Day tag label */}
                          <div className="w-12 shrink-0 text-[10px] font-bold text-slate-450 text-left font-mono">{dayLabel}</div>
                          
                          {/* 96 blocks represent 15 minutes of 24h day */}
                          <div className="flex flex-1 items-center gap-[3px]">
                            {Array.from({ length: 96 }).map((_, slotIdx) => {
                              const cell = fifteenMinGridData[dayIdx]?.[slotIdx];
                              const cellColor = cell?.color || 'transparent';
                              const activeHovered = hovered15MinSlot?.dayIdx === dayIdx && hovered15MinSlot?.slot === slotIdx;

                              return (
                                <div
                                  key={slotIdx}
                                  style={{ backgroundColor: cellColor }}
                                  className={`h-4.5 rounded-[1.5px] cursor-pointer flex-1 relative transition-all duration-100 ${
                                    cellColor === 'transparent' ? 'bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-805/20' : 'hover:scale-y-125 hover:opacity-95'
                                  }`}
                                  onMouseEnter={() => setHovered15MinSlot({ dayIdx, slot: slotIdx })}
                                  onMouseLeave={() => setHovered15MinSlot(null)}
                                >
                                  {activeHovered && cell?.tagName && (
                                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 bg-slate-950 text-white p-2 rounded-lg border border-slate-800 shadow-xl w-36 pointer-events-none text-xxs font-sans leading-normal text-left">
                                      <p className="font-extrabold capitalize text-slate-205" style={{ color: cell.color || undefined }}>
                                        {cell.tagName}
                                      </p>
                                      <p className="text-[9px] text-slate-450 font-mono mt-0.5">
                                        {(() => {
                                          const h = Math.floor((slotIdx * 15) / 60);
                                          const m = (slotIdx * 15) % 60;
                                          const hEnd = Math.floor(((slotIdx + 1) * 15) / 60);
                                          const mEnd = ((slotIdx + 1) * 15) % 60;
                                          return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} - ${hEnd.toString().padStart(2, '0')}:${mEnd.toString().padStart(2, '0')}`;
                                        })()}
                                      </p>
                                      <p className="text-[8px] text-slate-400 font-mono mt-0.5">Domain dominant slot</p>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Custom tags legends for interval ribbon */}
                <div className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1.5 select-none text-left">
                  <span className="text-[10px] text-slate-400 font-bold font-mono tracking-wider">DOMAINS ACTIVE:</span>
                  {tags.map(t => (
                    <div key={t.id} className="flex items-center gap-1 text-[10px] font-bold text-slate-505 font-mono">
                      <span className="w-2.5 h-2.5 rounded-[1.5px]" style={{ backgroundColor: t.color }} />
                      <span>{t.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
              </div>
            </div>
            {zoomedChartId === 'chronotype' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('chronotype')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 5: GitHub consistency Heatmap with Custom timeframes filter and Task Execution coordinates Scatter Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 mb-6">
        
        {/* Chart 7: Habit Consistency (GitHub-Style Grid) */}
        {zoomedChartId === 'habit' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-habit-consistency" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'habit'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-12 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'habit' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'habit' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-4 gap-3 select-none text-left">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-600" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Habits Consistency Index</h3>
                  <p className="text-slate-404 text-xs mt-0.5 font-sans">Compliancy grid tracking daily habit completion</p>
                </div>
              </div>

              {/* Timeframes controls */}
              <div className="flex items-center gap-2">
                <div className="flex bg-slate-55 bg-slate-50 dark:bg-slate-800 p-0.8 rounded-xl shrink-0 border border-slate-150 border-slate-100 dark:border-slate-750/30 font-sans">
                  {([
                    { id: 'week', label: '1W' },
                    { id: 'two-weeks', label: '2W' },
                    { id: 'month', label: '1M' },
                    { id: 'three-months', label: '3M' },
                    { id: 'year', label: 'Year' }
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHabitTimeframe(opt.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
                        habitTimeframe === opt.id
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs font-bold'
                          : 'text-slate-450 dark:text-slate-450 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {renderZoomButton('habit')}
              </div>
            </div>

            {/* Calendar Grid rendering */}
            <div className="relative mt-2 font-sans">
              <div className="overflow-x-auto overflow-y-hidden py-1.5 select-none custom-scrollbar pb-3">
                <div className="flex flex-col gap-1 pr-1.5">
                  {/* Grid Weekday Rows mon-wed-fri */}
                  {[0, 1, 2, 3, 4, 5, 6].map((rIdx) => {
                    const rowLabel = 
                      rIdx === 1 ? 'Mon' :
                      rIdx === 3 ? 'Wed' :
                      rIdx === 5 ? 'Fri' : '';

                    return (
                      <div key={rIdx} className="flex items-center gap-1.5 h-[13px]">
                        {/* Mon, Wed, Fri label */}
                        <div className="w-5 shrink-0 text-[8px] font-mono font-black uppercase text-slate-450 text-left select-none relative">
                          {rowLabel}
                        </div>

                        {/* Week slots cells */}
                        <div className="flex items-center gap-[3px]">
                          {habitGridFiltered.map((week, wIdx) => {
                            const cell = week[rIdx];
                            if (!cell) return null;
                            const isHovered = hoveredHabitDay?.dateStr === cell.dateStr;

                            return (
                              <div
                                key={wIdx}
                                className={`w-[13px] h-[13px] rounded-sm cursor-pointer transition-all duration-150 hover:ring-2 hover:ring-slate-450 shrink-0 ${getHabitGridColorClass(
                                  cell.count
                                )}`}
                                onMouseEnter={() => setHoveredHabitDay({ date: cell.date, count: cell.count, dateStr: cell.dateStr })}
                                onMouseLeave={() => setHoveredHabitDay(null)}
                              >
                                {isHovered && (
                                  <div className="absolute bottom-16 z-20 w-44 bg-slate-950 text-white p-2.5 rounded-xl shadow-xl pointer-events-none text-left text-xxs leading-relaxed font-sans leading-normal">
                                    <p className="font-extrabold font-mono text-slate-205 text-slate-200 border-b border-slate-800 pb-1">
                                      {cell.date}
                                    </p>
                                    <p className="mt-1.5 text-[10px] font-black text-emerald-400">
                                      {cell.count === 0 ? 'No' : cell.count}{' '}
                                      habit{cell.count !== 1 ? 's' : ''} completed
                                    </p>
                                    <p className="text-[8px] text-slate-450 font-semibold font-mono mt-0.5">Tracked via Timeline completions.</p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* Month header dynamic labels */}
                  <div className="flex items-center gap-1 font-mono text-[8.5px] font-black text-slate-405 select-none pt-4 h-5 relative">
                    <div className="w-5 shrink-0" />
                    <div className="flex flex-1 relative font-mono">
                      {dynamicMonthLabels.map((lbl, idx) => {
                        const stepPercent = habitGridFiltered.length > 0 ? (lbl.weekIdx / habitGridFiltered.length) * 100 : 0;
                        return (
                          <span key={idx} className="absolute text-[8px] uppercase tracking-wide text-slate-400 font-bold font-sans" style={{ left: `calc(${stepPercent}% + 4px)` }}>
                            {lbl.text}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-3 border-t border-slate-50 dark:border-slate-800/40 flex items-center justify-between text-[11px] text-slate-405 shrink-0 select-none text-left">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-bold uppercase font-mono text-[9px]">Empty</span>
              <div className="flex gap-[3px]">
                <span className="w-3 h-3 rounded-sm bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-850/50" />
                <span className="w-3 h-3 rounded-sm bg-emerald-100 dark:bg-emerald-950/20" />
                <span className="w-3 h-3 rounded-sm bg-emerald-300 dark:bg-emerald-800/40" />
                <span className="w-3 h-3 rounded-sm bg-emerald-500 dark:bg-emerald-600/70" />
                <span className="w-3 h-3 rounded-sm bg-emerald-700 dark:bg-emerald-505/90" />
              </div>
              <span className="text-slate-400 font-bold uppercase font-mono text-[9px]">Completed</span>
            </div>
            <p className="hidden xs:block">Audited compliance index across chosen timeline grid.</p>
          </div>
            </div>
            {zoomedChartId === 'habit' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('habit')}
              </div>
            )}
          </div>
        </div>



      </div>

      {/* Bento Grid Layer 6: Time-Flow Sankey Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        
        {/* Chart 8: Time-Flow Sankey Ribbon Pathways */}
        {zoomedChartId === 'sankey' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-sankey-flow" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'sankey'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-12 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'sankey' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'sankey' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 select-none text-left">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5 text-blue-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Time-Flow Pathway Routing</h3>
                  <p className="text-slate-404 text-xs mt-0.5">Sankey diagram showing waking budget split into Broad Domains ➔ Task Priorities</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {renderZoomButton('sankey')}
              </div>
            </div>

            <div className="relative mt-2 flex justify-center overflow-x-auto overflow-y-visible py-2 select-none">
              <div className="relative w-[840px] h-[520px] shrink-0">
                <svg viewBox="0 0 480 310" className="w-full h-full overflow-visible">
                  {/* Flow Links */}
                  {sankeyData.links.map((link) => {
                    const isHovered = hoveredSankeyLink?.id === link.id;
                    return (
                      <path
                        key={link.id}
                        d={link.d}
                        fill={link.color}
                        fillOpacity={isHovered ? 0.35 : 0.16}
                        className="transition-all duration-150 cursor-pointer"
                        onMouseEnter={() => setHoveredSankeyLink({
                          id: link.id,
                          sourceName: link.sourceName,
                          targetName: link.targetName,
                          hours: link.value / 60
                        })}
                        onMouseLeave={() => setHoveredSankeyLink(null)}
                      />
                    );
                  })}

                  {/* Left Column Waking Limit node */}
                  <g className="cursor-default">
                    <rect
                      x={sankeyData.leftNode.x}
                      y={sankeyData.leftNode.y}
                      width={12}
                      height={sankeyData.leftNode.h}
                      rx={3}
                      fill={sankeyData.leftNode.color}
                      className="opacity-95"
                    />
                    <text
                      x={sankeyData.leftNode.x - 8}
                      y={sankeyData.leftNode.y + sankeyData.leftNode.h / 2}
                      fontFamily="sans-serif"
                      fontSize={10}
                      fontWeight="bold"
                      textAnchor="end"
                      alignmentBaseline="middle"
                      className="fill-slate-500 dark:fill-slate-400 font-mono tracking-tight uppercase"
                    >
                      {sankeyData.leftNode.label}
                    </text>
                  </g>

                  {/* Middle Column Tag Nodes */}
                  {sankeyData.middleNodes.map((node) => (
                    <g key={node.id} className="cursor-default">
                      <rect
                        x={node.x}
                        y={node.y}
                        width={12}
                        height={node.h}
                        rx={3}
                        fill={node.color}
                        className="opacity-95"
                      />
                      <text
                        x={node.x + 18}
                        y={node.y + node.h / 2}
                        fontFamily="sans-serif"
                        fontSize={9}
                        fontWeight="bold"
                        textAnchor="start"
                        alignmentBaseline="middle"
                        className="fill-slate-500 dark:fill-slate-400 font-sans tracking-tight"
                      >
                        {node.label}
                      </text>
                    </g>
                  ))}

                  {/* Right Column Priority Nodes */}
                  {sankeyData.rightNodes.map((node) => (
                    <g key={node.id} className="cursor-default">
                      <rect
                        x={node.x}
                        y={node.y}
                        width={12}
                        height={node.h}
                        rx={3}
                        fill={node.color}
                        className="opacity-95"
                      />
                      <text
                        x={node.x + 18}
                        y={node.y + node.h / 2}
                        fontFamily="sans-serif"
                        fontSize={8.5}
                        fontWeight="bold"
                        textAnchor="start"
                        alignmentBaseline="middle"
                        className="fill-slate-400 dark:fill-slate-550 font-sans tracking-tight"
                      >
                        {node.label}
                      </text>
                    </g>
                  ))}
                </svg>

                {/* Flow Readout Display */}
                {hoveredSankeyLink && (
                  <div className="absolute bottom-1 right-2 bg-slate-950 text-white font-sans text-xxs p-2 rounded-xl border border-slate-800 shadow-xl pointer-events-none text-left w-52 leading-tight">
                    <p className="font-extrabold text-blue-400 uppercase tracking-wide text-[8px] font-mono leading-none">STREAM CONNECTION</p>
                    <p className="mt-1 font-extrabold text-slate-100 truncate">{hoveredSankeyLink.sourceName} ➔ {hoveredSankeyLink.targetName}</p>
                    <p className="mt-1 font-bold text-slate-300 font-mono text-[9px]">{hoveredSankeyLink.hours.toFixed(1)} hours tracking overlap</p>
                  </div>
                )}
              </div>
            </div>
              </div>
            </div>
            {zoomedChartId === 'sankey' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('sankey')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 6.5: Productivity Punchcard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Chart 9: Productivity Punchcard Daily Spark heatmap */}
        {zoomedChartId === 'punchcard' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-productivity-punchcard" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'punchcard'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-12 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'punchcard' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'punchcard' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 select-none text-left">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-red-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">Productivity Punchcard</h3>
                  <p className="text-slate-404 text-xs mt-0.5">Activity frequency heat map plotting exact weekdays vs hours of the day</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {renderZoomButton('punchcard')}
              </div>
            </div>

            <div className="relative mt-2 flex justify-center select-none overflow-x-auto sm:overflow-visible">
              <div className="relative w-full h-[220px] shrink-0 min-w-[280px]">
                <svg viewBox="0 0 340 180" className="w-full h-full overflow-visible">
                  {/* Grid lines */}
                  {Array.from({ length: 7 }).map((_, dIdx) => (
                    <line
                      key={`yline-${dIdx}`}
                      x1={30}
                      y1={15 + dIdx * 22}
                      x2={325}
                      y2={15 + dIdx * 22}
                      className="stroke-slate-100 dark:stroke-slate-800/40"
                      strokeWidth={0.6}
                    />
                  ))}

                  {/* Day labels on Left */}
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, dIdx) => (
                    <text
                      key={dIdx}
                      x={16}
                      y={15 + dIdx * 22}
                      alignmentBaseline="middle"
                      textAnchor="middle"
                      fontFamily="monospace"
                      fontSize={8.5}
                      className="fill-slate-404 text-[10px] font-black"
                    >
                      {day}
                    </text>
                  ))}

                  {/* Matrix items */}
                  {Array.from({ length: 7 }).map((_, dIdx) => 
                    Array.from({ length: 24 }).map((__, hIdx) => {
                      const cell = punchcardData.grid[dIdx]?.[hIdx] || { minutes: 0, tagColor: '', label: '' };
                      if (cell.minutes <= 0) return null;

                      // Sizing
                      const fraction = cell.minutes / punchcardData.maxMins;
                      const rad = 2 + Math.sqrt(fraction) * 8.5; // beautiful circle size scaled non-linearly
                      const cx = 36 + hIdx * 12.2;
                      const cy = 15 + dIdx * 22;

                      const isHovered = hoveredPunchCell?.dayIdx === dIdx && hoveredPunchCell?.hour === hIdx;

                      return (
                        <circle
                          key={`${dIdx}-${hIdx}`}
                          cx={cx}
                          cy={cy}
                          r={isHovered ? rad + 2.5 : rad}
                          fill={cell.tagColor}
                          className="transition-all duration-100 cursor-pointer opacity-80 hover:opacity-100"
                          onMouseEnter={() => setHoveredPunchCell({
                            dayIdx: dIdx,
                            hour: hIdx,
                            minutes: cell.minutes,
                            label: cell.label,
                            tagColor: cell.tagColor
                          })}
                          onMouseLeave={() => setHoveredPunchCell(null)}
                        />
                      );
                    })
                  )}

                  {/* Hour tick marks at the bottom */}
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const hour = idx * 4;
                    const x = 36 + hour * 12.2;
                    return (
                      <g key={idx}>
                        <text
                          x={x}
                          y={172}
                          textAnchor="middle"
                          fontFamily="monospace"
                          fontSize={8}
                          className="fill-slate-400 dark:fill-slate-500 font-bold"
                        >
                          {hour === 0 ? '12a' : hour === 12 ? '12p' : hour > 12 ? `${hour - 12}p` : `${hour}a`}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {/* Punch tooltip Display */}
                {hoveredPunchCell && (
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950 text-white font-sans text-xxs p-3 rounded-xl border border-slate-800 shadow-xl pointer-events-none text-left w-44 leading-normal">
                    <p className="font-extrabold text-[8px] font-mono leading-none tracking-wider uppercase" style={{ color: hoveredPunchCell.tagColor }}>
                      {hoveredPunchCell.label} Hotspot
                    </p>
                    <p className="mt-1.5 font-bold text-slate-100">
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][hoveredPunchCell.dayIdx]} at {hoveredPunchCell.hour.toString().padStart(2, '0')}:00
                    </p>
                    <p className="text-[10px] font-black text-slate-300 font-mono mt-1">
                      {hoveredPunchCell.minutes} minutes tracked
                    </p>
                  </div>
                )}
              </div>
            </div>
              </div>
            </div>
            {zoomedChartId === 'punchcard' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('punchcard')}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Bento Grid Layer 7: Category Wave (Joylines Plot) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 mb-6">
        
        {/* Chart 10: "Category Wave" Joylines ridge plot */}
        {zoomedChartId === 'joylines' && (
          <div className="fixed inset-0 z-40 bg-slate-950/45 backdrop-blur-xs cursor-zoom-out" onClick={() => setZoomedChartId(null)} />
        )}
        <div id="chart-category-wave-joyplot" className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 shadow-sm rounded-2xl p-6 transition-all duration-350 font-sans ${
          zoomedChartId === 'joylines'
            ? 'fixed inset-2 sm:inset-6 md:inset-8 lg:inset-10 z-50 overflow-y-auto max-h-[96vh] shadow-2xl border-indigo-200 dark:border-indigo-950/50 flex flex-col justify-between'
            : 'lg:col-span-12 flex flex-col justify-between font-sans'
        }`}>
          <div className={zoomedChartId === 'joylines' ? "grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch" : ""}>
            <div className={zoomedChartId === 'joylines' ? "col-span-12 lg:col-span-8 flex flex-col justify-between h-full" : "w-full flex flex-col justify-between"}>
              <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4 mb-5 gap-3 select-none text-left">
              <div className="flex items-center gap-2">
                <Waves className="h-5 w-5 text-cyan-500" />
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-100 text-base">The "Category Wave" Joyplot</h3>
                  <p className="text-slate-404 text-xs mt-0.5">Mountain range visual pooling {activeDonutView === 'daily' ? '1 day' : activeDonutView === 'weekly' ? '7 days' : '30 days'} of data in 15-minute intervals showing behavioral shifts</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.8 rounded-xl shrink-0">
                  {(['daily', 'weekly', 'monthly'] as const).map((view) => (
                    <button
                      key={view}
                      onClick={() => setActiveDonutView(view)}
                      className={`px-2 py-0.8 rounded-md text-[10px] font-bold transition-all capitalize cursor-pointer ${
                        activeDonutView === view
                          ? 'bg-white dark:bg-slate-755 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-405 dark:text-slate-450 hover:text-slate-900'
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
                {renderZoomButton('joylines')}
              </div>
            </div>

            {joyplotFiltered.tags.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-center select-none">
                <Waves className="h-10 w-10 text-slate-300 stroke-1 mb-2 animate-pulse" />
                <p className="text-xs font-semibold">No category ridges to map</p>
              </div>
            ) : (
              <div className="relative mt-2 overflow-x-auto py-2 select-none font-sans">
                <div className="relative w-full h-[280px] shrink-0 min-w-[750px]">
                  <svg viewBox="0 0 850 280" className="w-full h-full overflow-visible">
                    {/* Hour Vertical grid markers */}
                    {Array.from({ length: 9 }).map((_, idx) => {
                      const hour = idx * 3;
                      const x = 50 + hour * (750 / 24);
                      return (
                        <g key={idx}>
                          <line
                            x1={x}
                            y1={30}
                            x2={x}
                            y2={250}
                            className="stroke-slate-100 dark:stroke-slate-800/30"
                            strokeWidth={0.8}
                            strokeDasharray="3,4"
                          />
                          <text
                            x={x}
                            y={262}
                            textAnchor="middle"
                            fontFamily="monospace"
                            fontSize={9}
                            className="fill-slate-400 dark:fill-slate-550 font-bold"
                          >
                            {hour === 0 ? 'Midnight' : hour === 12 ? 'Noon' : `${hour}:00`}
                          </text>
                        </g>
                      );
                    })}

                    {/* Stacked Ridge paths loops */}
                    {joyplotFiltered.tags.map((tag, idx) => {
                      const track = joyData.smoothedTracks[tag.id];
                      if (!track) return null;

                      // Stacking properties
                      const step = joyplotFiltered.tags.length > 1 ? 160 / (joyplotFiltered.tags.length - 1) : 0;
                      const baseY = 55 + idx * step;

                      // Draw baseline
                      const isHovered = hoveredJoySlot?.tagId === tag.id;

                      // Build spline/polygon points
                      const points: string[] = [];
                      for (let s = 0; s < 96; s++) {
                        const val = track[s] || 0;
                        const x = 50 + s * (750 / 95);
                        const y = baseY - (val / joyData.globalMax) * 65;
                        points.push(`${x},${y}`);
                      }

                      const pathD = `M 50 ${baseY} L ${points.map(p => p.replace(',', ' ')).join(' L ')} L 800 ${baseY} Z`;

                      return (
                        <g
                          key={tag.id}
                          className="transition-all duration-150 cursor-pointer"
                          onMouseLeave={() => setHoveredJoySlot(null)}
                        >
                          {/* Shaded Area mountain */}
                          <path
                            d={pathD}
                            fill={tag.color}
                            fillOpacity={isHovered ? 0.28 : 0.12}
                            stroke={tag.color}
                            strokeWidth={isHovered ? 2.2 : 1.2}
                            onMouseEnter={() => setHoveredJoySlot({
                              tagId: tag.id,
                              tagName: tag.name,
                              hour: 12,
                              pct: 0
                            })}
                            className="transition-all duration-150"
                          />

                          {/* Ridge horizontal baseline reference */}
                          <line
                            x1={50}
                            y1={baseY}
                            x2={800}
                            y2={baseY}
                            className="stroke-slate-200/50 dark:stroke-slate-800/80"
                            strokeWidth={0.8}
                          />

                          {/* Tag Identity Label inside mountain valley */}
                          <text
                            x={42}
                            y={baseY - 2.5}
                            textAnchor="end"
                            fontFamily="sans-serif"
                            fontSize={9.5}
                            fontWeight="bold"
                            style={{ fill: tag.color }}
                            className="font-mono tracking-tight uppercase"
                          >
                            {tag.name}
                          </text>
                        </g>
                      );
                    })}
                  </svg>

                  {/* Tooltip detail Display */}
                  {hoveredJoySlot && (
                    <div className="absolute top-1 px-4 py-2 right-12 bg-slate-950 font-sans text-xxs rounded-xl border border-slate-800 shadow-xl pointer-events-none text-left leading-normal w-56">
                      <p className="font-extrabold text-[8.5px] font-mono tracking-wider text-blue-400 uppercase">WAVE PROFILE</p>
                      <p className="mt-1 font-bold text-slate-100">{hoveredJoySlot.tagName} Mountain Range</p>
                      <p className="text-[10px] text-slate-400 font-semibold leading-relaxed mt-1">
                        Peak slopes indicate the highest density patterns of {hoveredJoySlot.tagName} activity during average days.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
              </div>
            </div>
            {zoomedChartId === 'joylines' && (
              <div className="col-span-12 lg:col-span-4 h-full">
                {renderZoomControlPanel('joylines')}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
