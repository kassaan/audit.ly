/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Habit streak logic — single source of truth.
 *
 * Rules:
 *  - A habit is "completed today" iff its lastCheckedDate equals today.
 *  - Completing on a new day: streak = streak+1 if lastCheckedDate was
 *    yesterday (continuity), otherwise streak = 1 (gap or first time).
 *  - Un-completing today reverts that same day's increment (streak-1, but
 *    never below 0) and clears lastCheckedDate — without affecting past days.
 *  - Across a day boundary the displayed "completedToday" auto-resets because
 *    lastCheckedDate no longer matches today.
 */

import { Habit } from '../types';
import { daysBetween, getLocalDateString } from './time';

/** Live "completed today" derived from lastCheckedDate (never trusts the stale boolean). */
export function isCompletedToday(habit: Habit): boolean {
  return !!habit.lastCheckedDate && habit.lastCheckedDate === getLocalDateString();
}

/**
 * New streak when the user completes the habit today.
 * Idempotent: completing again on the same day keeps the streak unchanged.
 */
export function streakOnComplete(habit: Habit): number {
  const today = getLocalDateString();
  if (habit.lastCheckedDate === today) {
    return habit.streak; // already counted today
  }
  const gap = habit.lastCheckedDate ? daysBetween(today, habit.lastCheckedDate) : Infinity;
  if (gap === 1) {
    // Continuity: last check was exactly yesterday → keep building.
    return habit.streak + 1;
  }
  // Gap (or never tracked) → fresh streak.
  return 1;
}

/**
 * New streak when the user un-completes today's check.
 * Reverts today's increment if it was added, never going below 0.
 */
export function streakOnUncomplete(habit: Habit): number {
  const today = getLocalDateString();
  if (habit.lastCheckedDate === today) {
    // Today's check is being removed → undo this day's contribution.
    return Math.max(0, habit.streak - 1);
  }
  // Not completed today → nothing to revert.
  return habit.streak;
}
