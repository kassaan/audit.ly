/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Tag {
  id: string;
  name: string;
  color: string; // Tailwind bg-class or Hex code (we'll use hex colors for smooth rendering)
  description?: string; // summary of the category
}

export interface Subtask {
  id: string;
  title: string;
  instructions?: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  tagId: string;
  priority: 'High' | 'Med' | 'Low';
  estimatedMinutes?: number;
  instructions?: string;
  subtasks: Subtask[];
  totalSeconds: number;
  status: 'idle' | 'running' | 'paused' | 'pending' | 'active' | 'completed';
  completed: boolean;
  prePsychState?: string;
  postPsychState?: string;
  scheduledDate?: string;
  order?: number;
  createdAt?: string;
  startTime?: string; // ISO String
  endTime?: string; // ISO String
  createdAt?: string; // ISO date string for aging indicator
}

export interface Habit {
  id: string;
  title: string;
  tagId: string;
  streak: number;
  allTimeStreak?: number; // max streak achieved
  lastCheckedDate?: string; // YYYY-MM-DD to track daily streaks
  completedToday: boolean;
  description?: string;
}

export interface Idea {
  id: string;
  title: string;
  content?: string;
  tagId: string | null; // null represents unassigned "Inbox"
  taskId?: string; // Optional links to pending tasks
  status: 'inbox' | 'assigned' | 'converted';
  createdAt: string;
  checklists?: { id: string; text: string; checked: boolean }[];
}

export interface TimelineBlock {
  id: string;
  title: string;
  type: 'task' | 'habit' | 'manual';
  referenceId?: string; // ID of the task or habit
  tagId: string;
  startTime: number; // minutes from midnight (0 to 1440)
  endTime: number; // minutes from midnight (0 to 1440)
  date: string; // YYYY-MM-DD
  
  // Reflection context (saved from tasks or habits inside the block for direct timeline display)
  prePsychState?: string;
  postPsychState?: string;
}

// ---------------------------------------------------------------------------
// Notebook (Knowledge-Management) — offline-first, IndexedDB-backed feature.
// Hybrid-tree: Categories (containers) can hold subcategories AND notes (leaves).
// ---------------------------------------------------------------------------

export type NotebookNoteStatus = 'unread' | 'in-progress' | 'completed';

/** Container node. Can hold child categories and notes simultaneously. */
export interface NotebookCategory {
  id: string;
  name: string;
  parentId: string | null; // null = root
  order: number;
  createdAt: string;
  updatedAt: string;
}

/** Leaf node holding the actual markdown content + reading metadata. */
export interface NotebookNote {
  id: string;
  title: string;
  content: string; // markdown-formatted string
  categoryId: string | null; // null = root
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
  readProgress: number; // 0-100 scroll percentage
  status: NotebookNoteStatus;
  wordCount: number;
}

export interface AppState {
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  ideas: Idea[];
  timelineBlocks: TimelineBlock[];
  activeTaskTimer: {
    taskId: string;
    startEpoch: number; // ms
    elapsedSeconds: number;
  } | null;
  activeHabitTimer: {
    habitId: string;
    startEpoch: number; // ms
    elapsedSeconds: number;
  } | null;
}
