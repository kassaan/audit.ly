/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Tag, Task, Habit, Idea, TimelineBlock } from '../types';
import { getLocalDateString } from './time';

const DEFAULT_TAGS: Tag[] = [
  { id: 'tag-work', name: 'Work', color: '#f97316' }, // Orange
  { id: 'tag-family', name: 'Family', color: '#eab308' }, // Yellow
  { id: 'tag-leisure', name: 'Leisure', color: '#10b981' }, // Emerald
  { id: 'tag-health', name: 'Health', color: '#3b82f6' }, // Blue
  { id: 'tag-admin', name: 'Admin', color: '#8b5cf6' }, // Purple
  { id: 'tag-wasted', name: 'Wasted', color: '#f43f5e' }, // Rose
];

const DEFAULT_TASKS: Task[] = [];

const DEFAULT_HABITS: Habit[] = [];

const DEFAULT_IDEAS: Idea[] = [];

// Let's seed preloaded timeline blocks for today so the 24-hour review timeline looks populated and wonderful!
const todayStr = getLocalDateString();
const DEFAULT_TIMELINE_BLOCKS: TimelineBlock[] = [];

export interface StorageData {
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  ideas: Idea[];
  timelineBlocks: TimelineBlock[];
}

export function loadAppState(): StorageData {
  try {
    const data = localStorage.getItem('personal_reflection_store_v1');
    if (data) {
      const parsed = JSON.parse(data);
      // Ensure all keys exist
      return {
        tags: parsed.tags || DEFAULT_TAGS,
        tasks: parsed.tasks || DEFAULT_TASKS,
        habits: parsed.habits || DEFAULT_HABITS,
        ideas: parsed.ideas || DEFAULT_IDEAS,
        timelineBlocks: parsed.timelineBlocks || DEFAULT_TIMELINE_BLOCKS,
      };
    }
  } catch (err) {
    console.error('Failed to load storage data:', err);
  }
  return {
    tags: DEFAULT_TAGS,
    tasks: DEFAULT_TASKS,
    habits: DEFAULT_HABITS,
    ideas: DEFAULT_IDEAS,
    timelineBlocks: DEFAULT_TIMELINE_BLOCKS,
  };
}

export function saveAppState(data: StorageData): void {
  try {
    localStorage.setItem('personal_reflection_store_v1', JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save storage data:', err);
  }
}
