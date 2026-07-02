/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from 'react';
import { Tag, Task, Habit, Idea, TimelineBlock, AppState } from './types';
import { loadAppState, saveAppState } from './utils/storage';
import { motion, AnimatePresence } from 'motion/react';
import { getLocalDateString, epochToSnappedMinutes } from './utils/time';
import { isCompletedToday, streakOnComplete, streakOnUncomplete } from './utils/habits';
import { 
  BarChart3, 
  CheckSquare, 
  Clock, 
  Flame, 
  Lightbulb, 
  Cpu, 
  Menu, 
  X, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  LogIn,
  LogOut,
  RefreshCw,
  User as UserIcon,
  BookOpen
} from 'lucide-react';

import Dashboard from './components/Dashboard';
import ChartsView from './components/ChartsView';
import TaskEngine from './components/TaskEngine';
import TimelineReview from './components/TimelineReview';
import HabitTracker from './components/HabitTracker';
import IdeasBoard from './components/IdeasBoard';
import Notebook from './components/notebook/Notebook';

import AIAnalyst from './components/AIAnalyst';
import CloudProfile from './components/CloudProfile';
import QuickIdeaButton from './components/QuickIdeaButton';

import { 
  auth, 
  db, 
  signInWithGoogle, 
  logOut, 
  handleFirestoreError, 
  OperationType 
} from './utils/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, doc, setDoc, deleteDoc, updateDoc, onSnapshot, getDocs, getDocFromServer } from 'firebase/firestore';

/**
 * Snaps the REAL session start/end times (passed as epoch ms) to the nearest
 * 15-minute interval and resolves overlaps by the smallest possible nudge.
 *
 * Example: start 15:06 → 15:00, end 17:33 → 17:30. If that block collides
 * with an existing one, it is pushed forward/back in 15-min steps only as far
 * as is required to become conflict-free — never to midnight unless truly
 * necessary. Falls back to a 15-min slot at the preferred end on degenerate
 * input (e.g. instant finish).
 */
function resolveSessionSlot(
  startEpoch: number | null | undefined,
  endEpoch: number,
  existingBlocks: TimelineBlock[],
  dateStr: string
): { start: number; end: number } {
  const sameDay = (b: TimelineBlock) => b.date === dateStr;

  let endMin = epochToSnappedMinutes(endEpoch);
  let startMin: number;
  if (startEpoch) {
    startMin = epochToSnappedMinutes(startEpoch);
  } else {
    // Degenerate (instant) session — keep a 15-min block at the snapped time.
    startMin = endMin;
  }

  // Guarantee a valid 15-min minimum duration. If start == end (instant),
  // or the snapped interval collapsed to zero, extend the end forward.
  if (endMin <= startMin) {
    endMin = Math.min(1440, startMin + 15);
    if (endMin === startMin) {
      // Day-boundary edge case — shift the start back instead.
      startMin = Math.max(0, endMin - 15);
    }
  }

  const overlaps = (s: number, e: number) =>
    existingBlocks.some(b => sameDay(b) && b.startTime < e && s < b.endTime);

  // First try the real, snapped times unchanged.
  if (!overlaps(startMin, endMin)) {
    return { start: startMin, end: endMin };
  }

  const duration = endMin - startMin;

  // Try nudging forward (preferred — preserves the start time), then backward,
  // expanding the search radius one 15-min step at a time.
  for (let step = 1; step * 15 + duration <= 1440; step++) {
    // Forward: keep start, push end out.
    const fStart = startMin;
    const fEnd = Math.min(1440, endMin + step * 15);
    if (fEnd > fStart && !overlaps(fStart, fEnd)) return { start: fStart, end: fEnd };

    // Backward: keep end, pull start earlier.
    const bStart = Math.max(0, startMin - step * 15);
    const bEnd = endMin;
    if (bEnd > bStart && !overlaps(bStart, bEnd)) return { start: bStart, end: bEnd };

    // Shift the whole window later.
    const sShiftStart = Math.min(1440 - duration, startMin + step * 15);
    if (sShiftStart + duration <= 1440 && !overlaps(sShiftStart, sShiftStart + duration)) {
      return { start: sShiftStart, end: sShiftStart + duration };
    }

    // Shift the whole window earlier.
    const eShiftStart = Math.max(0, startMin - step * 15);
    if (eShiftStart + duration <= 1440 && !overlaps(eShiftStart, eShiftStart + duration)) {
      return { start: eShiftStart, end: eShiftStart + duration };
    }
  }

  // Last resort: original snapped times even if overlapping — preserves truth.
  return { start: startMin, end: endMin };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const initialSyncDone = useRef(false);

  const [state, setState] = useState<AppState>(() => {
    const loaded = loadAppState();
    return {
      tags: loaded.tags,
      tasks: loaded.tasks,
      habits: loaded.habits,
      ideas: loaded.ideas,
      timelineBlocks: loaded.timelineBlocks,
      activeTaskTimer: null,
      activeHabitTimer: null
    };
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Daily reset: clear stale `completedToday` flags whenever the app boots on a
  // new day, and re-check at midnight. The canonical truth is lastCheckedDate;
  // this keeps the persisted boolean honest so the UI and offline store agree.
  useEffect(() => {
    const today = getLocalDateString();
    setState(prev => {
      if (!prev.habits.some(h => h.completedToday && h.lastCheckedDate !== today)) {
        return prev; // nothing stale
      }
      const habits = prev.habits.map(h =>
        (h.completedToday && h.lastCheckedDate !== today)
          ? { ...h, completedToday: false }
          : h
      );
      return { ...prev, habits };
    });

    // Schedule a reset at the next midnight.
    const msUntilMidnight = (() => {
      const now = new Date();
      const next = new Date(now);
      next.setHours(24, 0, 5, 0); // 00:00:05 tomorrow
      return next.getTime() - now.getTime();
    })();
    const t = setTimeout(() => {
      setState(prev => ({
        ...prev,
        habits: prev.habits.map(h => ({ ...h, completedToday: false }))
      }));
    }, msUntilMidnight);
    return () => clearTimeout(t);
  }, []);

  // Validate Connection on Boot as requested by the skill
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  // Listen to Auth State
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setIsAuthLoading(false);
    });
    return unsub;
  }, []);

  // Sync state with localstorage when persistence-critical vectors mutate (ONLY when NOT logged in!)
  useEffect(() => {
    if (!user) {
      saveAppState({
        tags: state.tags,
        tasks: state.tasks,
        habits: state.habits,
        ideas: state.ideas,
        timelineBlocks: state.timelineBlocks
      });
    }
  }, [state.tags, state.tasks, state.habits, state.ideas, state.timelineBlocks, user]);

  // Real-time bidirectional synchronization with Firestore when user is authenticated
  useEffect(() => {
    if (!user) {
      initialSyncDone.current = false;
      return;
    }

    const userId = user.uid;
    setIsSyncing(true);

    const checkAndMigrate = async () => {
      try {
        // Quick check to see if tags exist
        const tagsRef = collection(db, 'users', userId, 'tags');
        const tagsSnap = await getDocs(tagsRef);
        
        if (tagsSnap.empty) {
          // New user profile: migrate local state to Firestore
          console.log("Empty profile detected. Migrating local data to cloud database...");
          
          const batchWrites: Promise<void>[] = [];
          
          state.tags.forEach(t => {
            batchWrites.push(setDoc(doc(db, 'users', userId, 'tags', t.id), t));
          });
          state.tasks.forEach(t => {
            batchWrites.push(setDoc(doc(db, 'users', userId, 'tasks', t.id), t));
          });
          state.habits.forEach(h => {
            batchWrites.push(setDoc(doc(db, 'users', userId, 'habits', h.id), h));
          });
          state.ideas.forEach(i => {
            batchWrites.push(setDoc(doc(db, 'users', userId, 'ideas', i.id), i));
          });
          state.timelineBlocks.forEach(b => {
            batchWrites.push(setDoc(doc(db, 'users', userId, 'timelineBlocks', b.id), b));
          });

          await Promise.all(batchWrites);
          console.log("Migration complete.");
        }
      } catch (err) {
        console.error("Error checking or migrating local state: ", err);
      } finally {
        setIsSyncing(false);
        initialSyncDone.current = true;
      }
    };

    checkAndMigrate();

    // Subscribe to each collection real-time
    const unsubscribes: (() => void)[] = [];
    const collections = ['tags', 'tasks', 'habits', 'ideas', 'timelineBlocks'] as const;

    collections.forEach((colName) => {
      const colRef = collection(db, 'users', userId, colName);
      const unsub = onSnapshot(colRef, (snapshot) => {
        const items = snapshot.docs.map(doc => doc.data()) as any[];
        setState((current) => ({
          ...current,
          [colName]: items
        }));
      }, (err) => {
        handleFirestoreError(err, OperationType.LIST, `users/${userId}/${colName}`);
      });
      unsubscribes.push(unsub);
    });

    return () => {
      unsubscribes.forEach(u => u());
    };
  }, [user]);

  // Global ticked timing ticker (1Hz resolution)
  useEffect(() => {
    let interval: any = null;
    if (state.activeTaskTimer || state.activeHabitTimer) {
      interval = setInterval(() => {
        setState((prev) => {
          const next = { ...prev };
          if (next.activeTaskTimer) {
            next.activeTaskTimer = {
              ...next.activeTaskTimer,
              elapsedSeconds: Math.floor((Date.now() - next.activeTaskTimer.startEpoch) / 1000)
            };
          }
          if (next.activeHabitTimer) {
            next.activeHabitTimer = {
              ...next.activeHabitTimer,
              elapsedSeconds: Math.floor((Date.now() - next.activeHabitTimer.startEpoch) / 1000)
            };
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [state.activeTaskTimer !== null, state.activeHabitTimer !== null]);

  // Task Engine events
  const handleAddTask = async (taskData: Omit<Task, 'id' | 'totalSeconds' | 'status' | 'completed'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
      status: 'pending',
      completed: false,
      totalSeconds: 0,
      subtasks: taskData.subtasks || [],
      createdAt: new Date().toISOString()
    };
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'tasks', newTask.id), newTask);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/tasks/${newTask.id}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: [newTask, ...prev.tasks]
      }));
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'tasks', taskId));
        setState(prev => ({
          ...prev,
          activeTaskTimer: prev.activeTaskTimer?.taskId === taskId ? null : prev.activeTaskTimer
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.filter(t => t.id !== taskId),
        activeTaskTimer: prev.activeTaskTimer?.taskId === taskId ? null : prev.activeTaskTimer
      }));
    }
  };

  const handleStartTaskTimer = async (task: Task, prePsych: string) => {
    const startTimeStr = new Date().toISOString();
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', task.id), {
          status: 'active',
          prePsychState: prePsych,
          startTime: startTimeStr
        });
        setState(prev => ({
          ...prev,
          activeTaskTimer: {
            taskId: task.id,
            startEpoch: Date.now(),
            elapsedSeconds: 0
          }
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${task.id}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => {
          if (t.id === task.id) {
            return {
              ...t,
              status: 'active',
              prePsychState: prePsych,
              startTime: startTimeStr
            };
          }
          return t;
        }),
        activeTaskTimer: {
          taskId: task.id,
          startEpoch: Date.now(),
          elapsedSeconds: 0
        }
      }));
    }
  };

  const handleFinishTaskTimer = async (task: Task, postPsych: string) => {
    const timer = state.activeTaskTimer;
    if (!timer || timer.taskId !== task.id) return;
    
    const todayStr = getLocalDateString();
    const { start, end } = resolveSessionSlot(timer.startEpoch, Date.now(), state.timelineBlocks, todayStr);
    
    const newBlock: TimelineBlock = {
      id: `block-${Date.now()}`,
      title: task.title,
      type: 'task',
      referenceId: task.id,
      tagId: task.tagId,
      startTime: start,
      endTime: end,
      date: todayStr,
      prePsychState: task.prePsychState || '',
      postPsychState: postPsych
    };

    const allSubtasksDone = task.subtasks.length === 0 || task.subtasks.every(s => s.completed);
    const updatedTaskFields = {
      completed: allSubtasksDone,
      status: (allSubtasksDone ? 'completed' : 'pending') as 'completed' | 'pending' | 'active',
      postPsychState: postPsych,
      endTime: allSubtasksDone ? new Date().toISOString() : '',
      totalSeconds: task.totalSeconds + timer.elapsedSeconds
    };

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'timelineBlocks', newBlock.id), newBlock);
        await updateDoc(doc(db, 'users', user.uid, 'tasks', task.id), updatedTaskFields);
        setState(prev => ({ ...prev, activeTaskTimer: null }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks/${newBlock.id}`);
      }
    } else {
      setState(prev => {
        const updatedTasks = prev.tasks.map(t => {
          if (t.id === task.id) {
            return {
              ...t,
              ...updatedTaskFields,
              endTime: allSubtasksDone ? new Date().toISOString() : undefined
            };
          }
          return t;
        });
        
        return {
          ...prev,
          tasks: updatedTasks,
          timelineBlocks: [...prev.timelineBlocks, newBlock],
          activeTaskTimer: null
        };
      });
    }
  };

  const handleCancelActiveTimer = async () => {
    const timer = state.activeTaskTimer;
    if (!timer) return;
    
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', timer.taskId), {
          status: 'pending'
        });
        setState(prev => ({ ...prev, activeTaskTimer: null }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${timer.taskId}`);
      }
    } else {
      setState(prev => {
        const timer = prev.activeTaskTimer;
        if (!timer) return prev;
        return {
          ...prev,
          tasks: prev.tasks.map(t => {
            if (t.id === timer.taskId) {
              return { ...t, status: 'pending' };
            }
            return t;
          }),
          activeTaskTimer: null
        };
      });
    }
  };

  const handleAddSubtask = async (taskId: string, subtaskTitle: string) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const newSubtask = {
      id: `sub-${Date.now()}`,
      title: subtaskTitle,
      completed: false
    };

    const updatedSubtasks = [...task.subtasks, newSubtask];

    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
          subtasks: updatedSubtasks
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => {
          if (t.id === taskId) {
            return {
              ...t,
              subtasks: updatedSubtasks
            };
          }
          return t;
        })
      }));
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedSubtasks = task.subtasks.map(sub => sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub);

    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
          subtasks: updatedSubtasks
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => {
          if (t.id === taskId) {
            return {
              ...t,
              subtasks: updatedSubtasks
            };
          }
          return t;
        })
      }));
    }
  };

  const handleUpdateSubtaskInstructions = async (taskId: string, subtaskId: string, instructions: string) => {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedSubtasks = task.subtasks.map(sub => sub.id === subtaskId ? { ...sub, instructions: instructions.trim() || '' } : sub);

    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
          subtasks: updatedSubtasks
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => {
          if (t.id === taskId) {
            return {
              ...t,
              subtasks: task.subtasks.map(sub => sub.id === subtaskId ? { ...sub, instructions: instructions.trim() || undefined } : sub)
            };
          }
          return t;
        })
      }));
    }
  };

  const handleUpdateTaskSchedule = async (taskId: string, scheduledDate: string | undefined) => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'tasks', taskId), {
          scheduledDate: scheduledDate || ''
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/${taskId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => t.id === taskId ? { ...t, scheduledDate } : t)
      }));
    }
  };

  const handleReorderTasks = async (reorderedIds: string[]) => {
    if (user) {
      try {
        const batch: Promise<void>[] = reorderedIds.map((id, index) =>
          updateDoc(doc(db, 'users', user.uid, 'tasks', id), { order: index })
        );
        await Promise.all(batch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/tasks/reorder`);
      }
    } else {
      setState(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => {
          const idx = reorderedIds.indexOf(t.id);
          return idx !== -1 ? { ...t, order: idx } : t;
        })
      }));
    }
  };

  // Habits management events
  const handleAddHabit = async (title: string, tagId: string, description?: string) => {
    const newHabit: Habit = {
      id: `habit-${Date.now()}`,
      title,
      tagId,
      streak: 0,
      allTimeStreak: 0,
      completedToday: false,
      description: description || ''
    };
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'habits', newHabit.id), newHabit);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/habits/${newHabit.id}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        habits: [...prev.habits, newHabit]
      }));
    }
  };

  const handleDeleteHabit = async (habitId: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'habits', habitId));
        setState(prev => ({
          ...prev,
          activeHabitTimer: prev.activeHabitTimer?.habitId === habitId ? null : prev.activeHabitTimer
        }));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/habits/${habitId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        habits: prev.habits.filter(h => h.id !== habitId),
        activeHabitTimer: prev.activeHabitTimer?.habitId === habitId ? null : prev.activeHabitTimer
      }));
    }
  };

  const handleToggleCheckHabit = async (habitId: string, increaseStreak: boolean) => {
    const h = state.habits.find(habit => habit.id === habitId);
    if (!h) return;

    const todayStr = getLocalDateString();
    const wasCompletedToday = isCompletedToday(h);
    const nowCompletedToday = !wasCompletedToday;

    let streak = h.streak;
    let lastCheckedDate = h.lastCheckedDate;
    let allTimeStreak = h.allTimeStreak || h.streak || 0;

    if (nowCompletedToday) {
      // Fresh completion for today.
      streak = increaseStreak ? streakOnComplete(h) : h.streak;
      lastCheckedDate = todayStr;
      if (streak > allTimeStreak) {
        allTimeStreak = streak;
      }
    } else {
      // Reverting today's check.
      streak = increaseStreak ? streakOnUncomplete(h) : h.streak;
      lastCheckedDate = h.lastCheckedDate === todayStr ? undefined : h.lastCheckedDate;
    }

    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'habits', habitId), {
          completedToday: nowCompletedToday,
          streak,
          allTimeStreak,
          lastCheckedDate: lastCheckedDate || null
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/habits/${habitId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        habits: prev.habits.map(habit => habit.id === habitId ? { ...habit, completedToday: nowCompletedToday, streak, allTimeStreak, lastCheckedDate } : habit)
      }));
    }
  };

  const handleUpdateHabitDesc = async (habitId: string, description: string) => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'habits', habitId), {
          description
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/habits/${habitId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        habits: prev.habits.map(habit => habit.id === habitId ? { ...habit, description } : habit)
      }));
    }
  };

  const handleStartHabitTimer = (habitId: string) => {
    setState(prev => ({
      ...prev,
      activeHabitTimer: {
        habitId,
        startEpoch: Date.now(),
        elapsedSeconds: 0
      }
    }));
  };

  const handleFinishHabitTimer = async (habitId: string) => {
    const timer = state.activeHabitTimer;
    if (!timer || timer.habitId !== habitId) return;
    
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return;
    
    const todayStr = getLocalDateString();
    const { start, end } = resolveSessionSlot(timer.startEpoch, Date.now(), state.timelineBlocks, todayStr);
    
    const newBlock: TimelineBlock = {
      id: `block-${Date.now()}`,
      title: `Habit: ${habit.title}`,
      type: 'habit',
      referenceId: habitId,
      tagId: habit.tagId,
      startTime: start,
      endTime: end,
      date: todayStr
    };

    const newStreak = streakOnComplete(habit);
    const updatedHabitFields = {
      completedToday: true,
      streak: newStreak,
      allTimeStreak: Math.max(habit.allTimeStreak || habit.streak || 0, newStreak),
      lastCheckedDate: todayStr
    };

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'timelineBlocks', newBlock.id), newBlock);
        await updateDoc(doc(db, 'users', user.uid, 'habits', habitId), updatedHabitFields);
        setState(prev => ({ ...prev, activeHabitTimer: null }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks/${newBlock.id}`);
      }
    } else {
      setState(prev => {
        const updatedHabits = prev.habits.map(h => {
          if (h.id === habitId) {
            return {
              ...h,
              ...updatedHabitFields
            };
          }
          return h;
        });
        return {
          ...prev,
          habits: updatedHabits,
          timelineBlocks: [...prev.timelineBlocks, newBlock],
          activeHabitTimer: null
        };
      });
    }
  };

  const handleAddHabitRetroBlock = async (habitId: string, startMin: number, endMin: number): Promise<boolean> => {
    const todayStr = getLocalDateString();
    const conflict = state.timelineBlocks.some(b => b.date === todayStr && (startMin < b.endTime && b.startTime < endMin));
    if (conflict) return false;
    
    const habit = state.habits.find(h => h.id === habitId);
    if (!habit) return false;
    
    const newBlock: TimelineBlock = {
      id: `block-${Date.now()}`,
      title: `Habit: ${habit.title}`,
      type: 'habit',
      referenceId: habitId,
      tagId: habit.tagId,
      startTime: startMin,
      endTime: endMin,
      date: todayStr
    };
    const newStreak = streakOnComplete(habit);
    const updatedHabitFields = {
      completedToday: true,
      streak: newStreak,
      allTimeStreak: Math.max(habit.allTimeStreak || habit.streak || 0, newStreak),
      lastCheckedDate: todayStr
    };

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'timelineBlocks', newBlock.id), newBlock);
        await updateDoc(doc(db, 'users', user.uid, 'habits', habitId), updatedHabitFields);
        return true;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks/${newBlock.id}`);
        return false;
      }
    } else {
      setState(prev => {
        const updatedHabits = prev.habits.map(h => {
          if (h.id === habitId) {
            return {
              ...h,
              ...updatedHabitFields
            };
          }
          return h;
        });
        return {
          ...prev,
          habits: updatedHabits,
          timelineBlocks: [...prev.timelineBlocks, newBlock]
        };
      });
      return true;
    }
  };

  const handleCancelActiveHabit = () => {
    setState(prev => ({
      ...prev,
      activeHabitTimer: null
    }));
  };

  // Dashboard-driven quick triggers
  const handleStartTaskFromDashboard = (task: Task) => {
    setActiveTab('tasks');
  };

  const handleToggleHabitFromDashboard = async (habit: Habit) => {
    const todayStr = getLocalDateString();
    if (isCompletedToday(habit)) {
      // Revert today's check.
      const updatedFields = {
        completedToday: false,
        streak: streakOnUncomplete(habit),
        lastCheckedDate: habit.lastCheckedDate === todayStr ? null : habit.lastCheckedDate
      };
      if (user) {
        try {
          await updateDoc(doc(db, 'users', user.uid, 'habits', habit.id), updatedFields);
          const blockToDelete = state.timelineBlocks.find(b => b.date === todayStr && b.type === 'habit' && b.referenceId === habit.id);
          if (blockToDelete) {
            await deleteDoc(doc(db, 'users', user.uid, 'timelineBlocks', blockToDelete.id));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/habits/${habit.id}`);
        }
      } else {
        setState(prev => {
          const updatedHabits = prev.habits.map(h => {
            if (h.id === habit.id) {
              return { ...h, ...updatedFields, lastCheckedDate: updatedFields.lastCheckedDate || undefined };
            }
            return h;
          });
          const updatedBlocks = prev.timelineBlocks.filter(b => !(b.date === todayStr && b.type === 'habit' && b.referenceId === habit.id));
          return {
            ...prev,
            habits: updatedHabits,
            timelineBlocks: updatedBlocks
          };
        });
      }
    } else {
      const { start, end } = resolveSessionSlot(null, Date.now(), state.timelineBlocks, todayStr);
      
      const newBlock: TimelineBlock = {
        id: `block-${Date.now()}`,
        title: `Habit: ${habit.title}`,
        type: 'habit',
        referenceId: habit.id,
        tagId: habit.tagId,
        startTime: start,
        endTime: end,
        date: todayStr
      };
      const newStreak = streakOnComplete(habit);
      const updatedHabitFields = {
        completedToday: true,
        streak: newStreak,
        allTimeStreak: Math.max(habit.allTimeStreak || habit.streak || 0, newStreak),
        lastCheckedDate: todayStr
      };

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'timelineBlocks', newBlock.id), newBlock);
          await updateDoc(doc(db, 'users', user.uid, 'habits', habit.id), updatedHabitFields);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks`);
        }
      } else {
        setState(prev => {
          const updatedHabits = prev.habits.map(h => {
            if (h.id === habit.id) {
              return {
                ...h,
                ...updatedHabitFields
              };
            }
            return h;
          });
          return {
            ...prev,
            habits: updatedHabits,
            timelineBlocks: [...prev.timelineBlocks, newBlock]
          };
        });
      }
    }
  };

  const handleUpdateTags = async (newTags: Tag[]) => {
    setState(prev => ({
      ...prev,
      tags: newTags
    }));

    if (user) {
      try {
        const currentTagIds = new Set(newTags.map(t => t.id));
        const removedTags = state.tags.filter(t => !currentTagIds.has(t.id));
        
        const deleteWrites = removedTags.map(tag => deleteDoc(doc(db, 'users', user.uid, 'tags', tag.id)));
        const setWrites = newTags.map(tag => setDoc(doc(db, 'users', user.uid, 'tags', tag.id), tag));
        
        await Promise.all([...deleteWrites, ...setWrites]);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/tags`);
      }
    }
  };

  // Timeline direct entries
  const handleAddManualBlock = async (blockData: Omit<TimelineBlock, 'id' | 'type' | 'date'> & { date?: string }) => {
    const todayStr = getLocalDateString();
    const newBlock: TimelineBlock = {
      ...blockData,
      id: `block-${Date.now()}`,
      type: 'manual',
      date: blockData.date || todayStr
    };
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'timelineBlocks', newBlock.id), newBlock);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks/${newBlock.id}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        timelineBlocks: [...prev.timelineBlocks, newBlock]
      }));
    }
  };

  const handleDeleteBlock = async (blockId: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'timelineBlocks', blockId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/timelineBlocks/${blockId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        timelineBlocks: prev.timelineBlocks.filter(b => b.id !== blockId)
      }));
    }
  };

  const handleUpdateBlock = async (blockId: string, updates: Partial<TimelineBlock>) => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'timelineBlocks', blockId), updates);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/timelineBlocks/${blockId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        timelineBlocks: prev.timelineBlocks.map(b => b.id === blockId ? { ...b, ...updates } : b)
      }));
    }
  };

  // Unstructured Ideas board helpers
  const handleAssignIdeaTag = async (ideaId: string, tagId: string | null) => {
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'ideas', ideaId), {
          tagId: tagId,
          status: tagId ? 'assigned' : 'inbox'
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/ideas/${ideaId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        ideas: prev.ideas.map(i => i.id === ideaId ? { ...i, tagId, status: tagId ? 'assigned' : 'inbox' } : i)
      }));
    }
  };

  const handleLinkIdeaToTask = async (ideaId: string, taskId: string | undefined) => {
    const dbTaskId = taskId || null;
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid, 'ideas', ideaId), {
          taskId: dbTaskId
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/ideas/${ideaId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        ideas: prev.ideas.map(i => i.id === ideaId ? { ...i, taskId } : i)
      }));
    }
  };

  const handleConvertIdeaToTask = async (idea: Idea) => {
    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: idea.title,
      tagId: idea.tagId || 'tag-admin',
      priority: 'Low',
      instructions: idea.content || 'Converted from unstructured idea.',
      subtasks: [],
      completed: false,
      status: 'pending',
      totalSeconds: 0
    };
    
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'tasks', newTask.id), newTask);
        await updateDoc(doc(db, 'users', user.uid, 'ideas', idea.id), {
          status: 'converted',
          taskId: newTask.id
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/tasks/${newTask.id}`);
      }
    } else {
      setState(prev => {
        const updatedIdeas = prev.ideas.map(i => i.id === idea.id ? { ...i, status: 'converted' as const, taskId: newTask.id } : i);
        return {
          ...prev,
          tasks: [newTask, ...prev.tasks],
          ideas: updatedIdeas
        };
      });
    }
  };

  const handleUpdateIdeaDetail = async (ideaId: string, title: string, content: string, checklists?: { id: string; text: string; checked: boolean }[]) => {
    if (user) {
      try {
        const payload: any = { title, content };
        if (checklists !== undefined) {
          payload.checklists = checklists;
        }
        await updateDoc(doc(db, 'users', user.uid, 'ideas', ideaId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/ideas/${ideaId}`);
      }
    }
    setState(prev => ({
      ...prev,
      ideas: prev.ideas.map(i => i.id === ideaId ? { ...i, title, content, checklists: checklists !== undefined ? checklists : i.checklists } : i)
    }));
  };

  const handleDeleteIdea = async (ideaId: string) => {
    if (user) {
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'ideas', ideaId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/ideas/${ideaId}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        ideas: prev.ideas.filter(i => i.id !== ideaId)
      }));
    }
  };

  const handleAddIdea = async (title: string, content: string, tagId: string | null = null) => {
    const newIdea: Idea = {
      id: `idea-${Date.now()}`,
      title,
      content,
      tagId,
      status: tagId ? 'assigned' : 'inbox',
      createdAt: new Date().toISOString()
    };
    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'ideas', newIdea.id), newIdea);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/ideas/${newIdea.id}`);
      }
    } else {
      setState(prev => ({
        ...prev,
        ideas: [newIdea, ...prev.ideas]
      }));
    }
  };

  // Efficiency calculation (matching audit review indicator)
  const todayStr = getLocalDateString();
  const todayBlocks = state.timelineBlocks.filter((b) => b.date === todayStr);
  const totalLoggedMinutes = todayBlocks.reduce((acc, b) => acc + Math.max(0, b.endTime - b.startTime), 0);
  const auditedEfficiency = Math.min(100, Math.round((totalLoggedMinutes / 1440) * 100));

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3, badge: null },
    { id: 'charts', label: 'Charts', icon: TrendingUp, badge: null },
    { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: state.tasks.filter(t => !t.completed).length || null },
    { id: 'timeline', label: 'Timeline', icon: Clock, badge: null },
    { id: 'habits', label: 'Habits', icon: Flame, badge: state.habits.filter(h => !h.completedToday).length || null },
    { id: 'ideas', label: 'Ideas Board', icon: Lightbulb, badge: state.ideas.filter(i => i.tagId === null && i.status !== 'converted').length || null },

    { id: 'notebook', label: 'Notebook', icon: BookOpen, badge: null },
    { id: 'analyst', label: 'AI Analyst', icon: Cpu, badge: null },
    { id: 'profile', label: 'Cloud Profile', icon: UserIcon, badge: null },
  ];

  const currentDateText = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <div className="flex h-screen w-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased overflow-hidden">
      
      {/* Sidebar - Desktop */}
      <nav className={`bg-[#0F172A] flex flex-col shrink-0 hidden md:flex transition-all duration-500 ease-in-out ${sidebarCollapsed ? 'w-20' : 'w-64'}`}>
        {/* Sidebar Logo & Toggle Button */}
        <div className="flex items-center justify-between h-16 p-4 border-b border-slate-800/50 mb-4 shrink-0 transition-all duration-500 ease-in-out">
          <div className="flex items-center gap-2 select-none overflow-hidden shrink-0">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0 font-bold text-white tracking-widest text-lg shadow-md">
              A
            </div>
            {!sidebarCollapsed && (
              <span className="text-white font-bold tracking-tight text-xl truncate animate-fade-in">
                AUDIT.LY
              </span>
            )}
          </div>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer transition-colors shrink-0"
            title={sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <div className="px-3 py-2 flex-grow overflow-y-auto">
          <ul className="space-y-1">
            {sidebarItems.map(item => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <li key={item.id} className="relative">
                  <motion.button
                    whileHover={{ scale: 1.02, x: sidebarCollapsed ? 0 : 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? 'justify-center px-2 py-3 rounded-xl' : 'justify-between px-4 py-3 rounded-xl'
                    } font-medium transition-all text-sm group cursor-pointer relative ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/10' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <IconComp className={`h-4.5 w-4.5 transition-colors shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!sidebarCollapsed && item.badge !== null && (
                      <span className={`text-[10px] font-bold px-1.8 py-0.2 rounded-full ${isActive ? 'bg-white text-blue-600' : 'bg-slate-800 text-slate-300'}`}>
                        {item.badge}
                      </span>
                    )}
                    {sidebarCollapsed && item.badge !== null && (
                      <span className="absolute top-2 right-2 flex h-2 w-2 rounded-full bg-blue-500 shadow-sm border border-slate-900 pointer-events-none animate-pulse" />
                    )}
                  </motion.button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Sidebar Footer User Details / Auth triggers */}
        <div className="mt-auto p-4 border-t border-slate-800 shrink-0">
          {isAuthLoading ? (
            <div className="flex items-center justify-center py-2 text-slate-400 animate-pulse">
              <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
            </div>
          ) : user ? (
            <div className="flex items-center justify-between gap-2 overflow-hidden">
              <div 
                className="flex items-center gap-2.5 min-w-0 cursor-pointer hover:opacity-80 transition-opacity" 
                onClick={() => setActiveTab('profile')}
                title="View Cloud Profile and Storage Status"
              >
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.displayName || "User avatar"} 
                    className="w-8 h-8 rounded-full border border-slate-650 shrink-0 select-none"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-blue-600 font-extrabold text-white flex items-center justify-center shrink-0 select-none shadow-inner border border-blue-500">
                    {user.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'U'}
                  </div>
                )}
                {!sidebarCollapsed && (
                  <div className="truncate">
                    <p className="text-white font-semibold text-xs truncate leading-tight">
                      {user.displayName || 'Authorized User'}
                    </p>
                    <p className="text-[9px] text-slate-400 font-mono truncate leading-none mt-0.5">
                      {user.email || 'Cloud Active'}
                    </p>
                  </div>
                )}
              </div>
              {!sidebarCollapsed && (
                <button
                  onClick={logOut}
                  className="p-1 px-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 cursor-pointer rounded-md transition-all shrink-0"
                  title="Sign Out of Cloud"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <button
              onClick={signInWithGoogle}
              className={`w-full flex items-center ${sidebarCollapsed ? 'justify-center p-2' : 'gap-2.5 p-2 px-3'} bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-xs transition-all shadow-md active:scale-97 cursor-pointer`}
              title="Sign In with Google"
            >
              <LogIn className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">Connect Cloud (Firebase)</span>}
            </button>
          )}

          {/* Sync indicator */}
          {!sidebarCollapsed && user && (
            <div className="flex items-center gap-1.5 mt-2.5 px-0.5 text-[10px] text-slate-500">
              <div className={`h-1.5 w-1.5 rounded-full ${isSyncing ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`} />
              <span className="font-mono">
                {isSyncing ? 'Syncing Firestore...' : 'Cloud Synced'}
              </span>
            </div>
          )}
        </div>
      </nav>

      {/* Mobile Top Navigation */}
      <div className="flex flex-col flex-1 overflow-hidden relative">
        <header className="md:hidden flex flex-row items-center justify-between p-4 bg-[#0F172A] border-b border-slate-800 text-white shrink-0">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex items-center gap-2 select-none hover:opacity-85 active:scale-97 transition-all focus:outline-none cursor-pointer"
            aria-label="Toggle menu via branding"
            id="mobile-logo-toggle"
          >
            <div className="w-7 h-7 bg-blue-600 rounded flex items-center justify-center font-bold text-white text-sm shadow-md">
              A
            </div>
            <span className="text-white font-bold tracking-tight text-md">AUDIT.LY</span>
          </button>
        </header>

        {/* Mobile Slideout Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex"
            >
              <motion.nav
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
                className="w-64 bg-[#0F172A] h-full flex flex-col p-6"
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-2 select-none">
                    <div className="w-7 h-7 bg-blue-600 rounded flex items-center justify-center font-bold text-white text-sm">A</div>
                    <span className="text-white font-bold tracking-tight text-md">AUDIT.LY</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 cursor-pointer">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <ul className="space-y-1.5 flex-1 overflow-y-auto">
                  {sidebarItems.map(item => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <li key={item.id}>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setActiveTab(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-medium transition-all text-sm ${
                            isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <IconComp className="h-4.5 w-4.5" />
                            <span>{item.label}</span>
                          </div>
                          {item.badge !== null && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-white text-blue-600' : 'bg-slate-850'}`}>
                              {item.badge}
                            </span>
                          )}
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-auto pt-6 border-t border-slate-800">
                  {isAuthLoading ? (
                    <div className="flex items-center justify-center text-slate-400 py-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
                    </div>
                  ) : user ? (
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div 
                        className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => {
                          setActiveTab('profile');
                          setMobileMenuOpen(false);
                        }}
                        title="View Cloud Profile"
                      >
                        {user.photoURL ? (
                          <img 
                            src={user.photoURL} 
                            alt="User Profile" 
                            className="w-8 h-8 rounded-full border border-slate-705 shadow-inner"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-600 font-bold text-white flex items-center justify-center shadow-inner">
                            {user.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'U'}
                          </div>
                        )}
                        <div>
                          <p className="text-white font-semibold">{user.displayName || 'Authorized'}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate max-w-[120px]">{user.email}</p>
                        </div>
                      </div>
                      <button
                        onClick={logOut}
                        className="p-1.5 bg-slate-800 hover:bg-rose-950 hover:text-rose-400 text-slate-400 rounded-lg cursor-pointer"
                        title="Sign Out"
                      >
                        <LogOut className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={signInWithGoogle}
                      className="w-full flex items-center justify-center gap-2.5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl text-sm transition-all shadow-md hover:shadow-blue-500/10 active:scale-97 cursor-pointer"
                    >
                      <LogIn className="h-4 w-4 text-white shrink-0" />
                      <span>Connect Cloud (Firebase)</span>
                    </button>
                  )}
                </div>
              </motion.nav>
              <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right Nav-Main content with Professional Polish viewports & banners */}
        <main className="flex-1 flex flex-col p-6 md:p-10 overflow-hidden relative bg-[#F8FAFC]">
          
          {/* Top Header Banner exactly matches mockups */}
          {activeTab !== 'timeline' && (
            <div className="mb-8 shrink-0">
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                    {activeTab === 'dashboard' && 'Daily Summary'}
                    {activeTab === 'charts' && 'Time Audits & Analytics'}
                    {activeTab === 'tasks' && 'Active Task Queue'}
                    {activeTab === 'timeline' && 'Timeline Matrix'}
                    {activeTab === 'habits' && 'Habit Rituals'}
                    {activeTab === 'ideas' && 'Insight Captures'}

                    {activeTab === 'notebook' && 'Knowledge Notebook'}
                    {activeTab === 'analyst' && 'Diagnostic Advisor'}
                    {activeTab === 'profile' && 'Cloud Profile'}
                  </h1>
                  <p className="text-slate-500 font-medium text-sm mt-1">{currentDateText}</p>
                </div>

                <div className="text-right flex items-center gap-2 self-start sm:self-auto bg-white border border-slate-100 p-2.5 rounded-2xl shadow-sm">
                  <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">
                    Audited Efficiency:
                  </span>
                  <span className={`text-sm font-extrabold font-mono ${auditedEfficiency > 75 ? 'text-emerald-500' : 'text-amber-500'}`}>
                    {auditedEfficiency}%
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">({Math.round(totalLoggedMinutes / 15)} / 96 slots)</span>
                </div>
              </div>
              
              {/* Horizontal progress bar representing continuous 24-hr schedule */}
              <div className="h-2 w-full bg-slate-200/60 rounded-full flex overflow-hidden shadow-inner border border-white mt-4">
                {state.tags.map((tag) => {
                  const totalMins = state.timelineBlocks
                    .filter(b => b.date === todayStr && b.tagId === tag.id)
                    .reduce((acc, b) => acc + (b.endTime - b.startTime), 0);
                  const pct = (totalMins / 1440) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={tag.id}
                      style={{ width: `${pct}%`, backgroundColor: tag.color }}
                      className="h-full border-r border-white/10"
                      title={`${tag.name}: ${Math.round(totalMins / 60 * 10) / 10}h`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Active View Router */}
          <div className="flex-1 overflow-y-auto min-h-0 pr-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="min-h-full flex flex-col"
              >
                {activeTab === 'dashboard' && (
                  <Dashboard
                tags={state.tags}
                tasks={state.tasks}
                habits={state.habits}
                timelineBlocks={state.timelineBlocks}
                onStartTask={handleStartTaskFromDashboard}
                onToggleHabit={handleToggleHabitFromDashboard}
                onNavigate={(view) => setActiveTab(view)}
                onUpdateTags={handleUpdateTags}
              />
            )}
            {activeTab === 'charts' && (
              <ChartsView
                tags={state.tags}
                tasks={state.tasks}
                habits={state.habits}
                timelineBlocks={state.timelineBlocks}
              />
            )}
            {activeTab === 'tasks' && (
              <TaskEngine
                tags={state.tags}
                tasks={state.tasks}
                activeTaskTimer={state.activeTaskTimer}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onStartTaskTimer={handleStartTaskTimer}
                onFinishTaskTimer={handleFinishTaskTimer}
                onCancelActiveTimer={handleCancelActiveTimer}
                onToggleSubtask={handleToggleSubtask}
                onUpdateSubtaskInstructions={handleUpdateSubtaskInstructions}
                onAddSubtask={handleAddSubtask}
                onUpdateTaskSchedule={handleUpdateTaskSchedule}
                onReorderTasks={handleReorderTasks}
              />
            )}
            {activeTab === 'timeline' && (
              <TimelineReview
                tags={state.tags}
                timelineBlocks={state.timelineBlocks}
                tasks={state.tasks}
                onAddManualBlock={handleAddManualBlock}
                onUpdateBlock={handleUpdateBlock}
                onDeleteBlock={handleDeleteBlock}
              />
            )}
            {activeTab === 'habits' && (
              <HabitTracker
                tags={state.tags}
                habits={state.habits}
                timelineBlocks={state.timelineBlocks}
                activeHabitTimer={state.activeHabitTimer}
                onAddHabit={handleAddHabit}
                onDeleteHabit={handleDeleteHabit}
                onToggleCheckHabit={handleToggleCheckHabit}
                onStartHabitTimer={handleStartHabitTimer}
                onFinishHabitTimer={handleFinishHabitTimer}
                onAddHabitRetroBlock={handleAddHabitRetroBlock}
                onCancelActiveHabit={handleCancelActiveHabit}
                onUpdateHabitDesc={handleUpdateHabitDesc}
              />
            )}
            {activeTab === 'ideas' && (
              <IdeasBoard
                tags={state.tags}
                tasks={state.tasks}
                ideas={state.ideas}
                onAssignIdeaTag={handleAssignIdeaTag}
                onLinkIdeaToTask={handleLinkIdeaToTask}
                onConvertIdeaToTask={handleConvertIdeaToTask}
                onDeleteIdea={handleDeleteIdea}
                onUpdateIdeaDetail={handleUpdateIdeaDetail}
                onAddIdea={handleAddIdea}
              />
            )}

            {activeTab === 'notebook' && (
              <Notebook />
            )}

            {activeTab === 'analyst' && (
              <AIAnalyst
                tags={state.tags}
                tasks={state.tasks}
                habits={state.habits}
                timelineBlocks={state.timelineBlocks}
              />
            )}
            {activeTab === 'profile' && (
              <CloudProfile
                user={user}
                tags={state.tags}
                tasks={state.tasks}
                habits={state.habits}
                ideas={state.ideas}
                timelineBlocks={state.timelineBlocks}
                isSyncing={isSyncing}
                onSignIn={signInWithGoogle}
                onSignOut={logOut}
              />
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Floated Quick Cap Button exactly aligning with mock details */}
          <QuickIdeaButton onAddIdea={handleAddIdea} />
        </main>
      </div>
    </div>
  );
}
