/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import { Tag, Task, Habit, Idea, TimelineBlock } from '../types';
import { signUpWithEmail, signInWithEmail, signInWithGoogle } from '../utils/firebase';
import { 
  User, 
  Mail, 
  Database, 
  CheckSquare, 
  Flame, 
  Lightbulb, 
  Clock, 
  ShieldCheck, 
  Cloud, 
  LogOut, 
  LogIn, 
  Activity, 
  FileText, 
  CheckCheck,
  Server,
  Key,
  Calendar,
  Award,
  Sparkles,
  TrendingUp,
  Zap,
  BarChart3,
  Lock,
  RefreshCw,
  ShieldAlert
} from 'lucide-react';

interface CloudProfileProps {
  user: FirebaseUser | null;
  tags: Tag[];
  tasks: Task[];
  habits: Habit[];
  ideas: Idea[];
  timelineBlocks: TimelineBlock[];
  isSyncing: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function CloudProfile({
  user,
  tags,
  tasks,
  habits,
  ideas,
  timelineBlocks,
  isSyncing,
  onSignIn,
  onSignOut
}: CloudProfileProps) {
  const [activePreviewTab, setActivePreviewTab] = useState<'tasks' | 'habits' | 'ideas' | 'timeline'>('tasks');

  // Email login form states
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    if (!email || !password) {
      setFormError('Please fill in both email and password.');
      setFormLoading(false);
      return;
    }

    try {
      if (isSignUp) {
        if (!fullName.trim()) {
          setFormError('Please provide your name for registration.');
          setFormLoading(false);
          return;
        }
        await signUpWithEmail(email.trim(), password, fullName.trim());
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err: any) {
      console.error(err);
      let msg = err.message || 'An authentication error occurred';
      if (err.code === 'auth/email-already-in-use') {
        msg = 'This email is already in use by another account.';
      } else if (err.code === 'auth/invalid-email') {
        msg = 'The email address is invalid.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'The password is too weak.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        msg = 'Incorrect email or password.';
      }
      setFormError(msg);
    } finally {
      setFormLoading(false);
    }
  }

  // Stats summaries
  const totalItems = tasks.length + habits.length + ideas.length + timelineBlocks.length;
  const completedTasksCount = tasks.filter(t => t.completed).length;
  const completedHabitsCount = habits.filter(h => h.completedToday).length;

  // Real, user-friendly live statistics
  const auditedDays = Array.from(new Set(timelineBlocks.map(b => b.date)));
  const auditedDaysCount = auditedDays.length;
  const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasksCount / tasks.length) * 100) : 0;
  const totalAuditedMinutes = timelineBlocks.reduce((acc, b) => acc + Math.max(0, b.endTime - b.startTime), 0);
  const totalAuditedHours = (totalAuditedMinutes / 60).toFixed(1);
  const maxHabitStreak = habits.length > 0 ? Math.max(...habits.map(h => h.streak)) : 0;

  // Gamified Auditing Rank system
  const getRankInfo = (days: number) => {
    if (days === 0) {
      return {
        level: 0,
        name: "Time Explorer 🌱",
        color: "from-blue-500 to-cyan-500",
        bg: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/25",
        nextGoal: 1,
        progress: 0,
        text: "Log your first timeline interval to begin your auditing journey!"
      };
    } else if (days < 3) {
      return {
        level: 1,
        name: "Time Cadet 🗺️",
        color: "from-blue-600 to-indigo-600",
        bg: "bg-indigo-50/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20",
        nextGoal: 3,
        progress: Math.min(100, Math.round((days / 3) * 100)),
        text: "You are setting the foundations for structured lifestyle optimization."
      };
    } else if (days < 7) {
      return {
        level: 2,
        name: "Routine Flow Master 📊",
        color: "from-emerald-500 to-teal-500",
        bg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
        nextGoal: 7,
        progress: Math.min(100, Math.round((days / 7) * 100)),
        text: "Consistent records are generating actionable visual pattern trends!"
      };
    } else if (days < 14) {
      return {
        level: 3,
        name: "Consistency Hero 🌊",
        color: "from-purple-500 to-indigo-550",
        bg: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20",
        nextGoal: 14,
        progress: Math.min(100, Math.round((days / 14) * 100)),
        text: "Over a week's budget logged. You are engineering peak personal effectiveness."
      };
    } else {
      return {
        level: 4,
        name: "Temporal Architect 🌌",
        color: "from-amber-500 to-rose-500",
        bg: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
        nextGoal: days,
        progress: 100,
        text: "Max Rank! Your daily logs map out an expert-level cognitive routine."
      };
    }
  };

  const rank = getRankInfo(auditedDaysCount);

  // Favorite category/domain with the highest audited minutes
  const tagDurations: Record<string, number> = {};
  timelineBlocks.forEach(block => {
    const duration = Math.max(0, block.endTime - block.startTime);
    tagDurations[block.tagId] = (tagDurations[block.tagId] || 0) + duration;
  });

  let maxTagId = '';
  let maxTagDuration = 0;
  Object.entries(tagDurations).forEach(([tagId, duration]) => {
    if (duration > maxTagDuration) {
      maxTagDuration = duration;
      maxTagId = tagId;
    }
  });
  const favoriteTag = tags.find(t => t.id === maxTagId);
  const favoriteTagHrs = (maxTagDuration / 60).toFixed(1);

  // Peak energy focus segment
  let morningMin = 0;   // 05:00 - 12:00
  let afternoonMin = 0; // 12:00 - 18:00
  let eveningMin = 0;   // 18:00 - 24:00
  let nightMin = 0;     // 00:00 - 05:00

  timelineBlocks.forEach(block => {
    const duration = Math.max(0, block.endTime - block.startTime);
    const mid = (block.startTime + block.endTime) / 2;
    if (mid >= 300 && mid < 720) morningMin += duration;
    else if (mid >= 720 && mid < 1080) afternoonMin += duration;
    else if (mid >= 1080 && mid < 1440) eveningMin += duration;
    else nightMin += duration;
  });

  const peakMinutes = Math.max(morningMin, afternoonMin, eveningMin, nightMin);
  let peakSegmentName = 'None Yet';
  let peakSegmentDesc = 'Audit some schedule hours on your timeline view...';
  if (peakMinutes > 0) {
    if (peakMinutes === morningMin) {
      peakSegmentName = 'Early Bird 🌅';
      peakSegmentDesc = 'Morning focus window (5am - 12pm)';
    } else if (peakMinutes === afternoonMin) {
      peakSegmentName = 'Mainday Driver ☀️';
      peakSegmentDesc = 'Core workspace focus hours (12pm - 6pm)';
    } else if (peakMinutes === eveningMin) {
      peakSegmentName = 'Twilight Achiever 🌌';
      peakSegmentDesc = 'Post-sunset momentum bursts (6pm - 12am)';
    } else {
      peakSegmentName = 'Zen Night-Owl 🦉';
      peakSegmentDesc = 'Midnight schedule blocks (12am - 5am)';
    }
  }

  // Ideas conversions
  const totalIdeasCount = ideas.length;
  const convertedIdeasCount = ideas.filter(i => i.status === 'converted').length;
  const ideaConversionRate = totalIdeasCount > 0 ? Math.round((convertedIdeasCount / totalIdeasCount) * 100) : 0;

  const renderMilestonesDashboard = (isOffline = false) => {
    return (
      <div className="bg-gradient-to-r from-indigo-50/50 via-neutral-50/20 to-blue-50/50 border border-slate-200/60 rounded-3xl p-5 md:p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase flex items-center gap-1.5 font-sans">
              🏆 {isOffline ? "Your Local Session Milestones" : "Personal Auditing Milestones & Journey"}
            </h3>
            <p className="text-xs text-slate-500 font-sans mt-0.5">
              {isOffline 
                ? "Your active unsaved browser records calculating your immediate auditing metrics."
                : "Live statistics and gamified cognitive ranks calculated directly from your cloud database."
              }
            </p>
          </div>
          {isOffline ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-100 shrink-0 leading-none shadow-3xs">
              <Sparkles className="h-3 w-3 text-amber-500" />
              Temporary Session State
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-650 border border-indigo-100 shrink-0 leading-none shadow-3xs">
              <Sparkles className="h-3 w-3 text-indigo-500" />
              Cloud-Sync Active
            </span>
          )}
        </div>

        {/* 4 Core Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs flex items-center gap-3.5">
            <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600 shrink-0">
              <Calendar className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 uppercase font-bold font-sans block leading-none">Days Audited</span>
              <p className="text-md font-extrabold text-slate-800 font-mono leading-none mt-1">{auditedDaysCount || 1}</p>
              <span className="text-[9px] text-slate-400 block mt-0.5">Active schedule dates</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs flex items-center gap-3.5">
            <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600 shrink-0">
              <Clock className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 uppercase font-bold font-sans block leading-none">Total Hours</span>
              <p className="text-md font-extrabold text-slate-800 font-mono leading-none mt-1">{totalAuditedHours} hrs</p>
              <span className="text-[9px] text-slate-400 block mt-0.5">Time budget mapped</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs flex items-center gap-3.5">
            <div className="p-2.5 bg-purple-50 rounded-xl text-purple-600 shrink-0">
              <CheckCheck className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 uppercase font-bold font-sans block leading-none">Task Completion</span>
              <p className="text-md font-extrabold text-slate-800 font-mono leading-none mt-1">{taskCompletionRate}%</p>
              <span className="text-[9px] text-slate-400 block mt-0.5">{completedTasksCount} of {tasks.length} cleared</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-3xs flex items-center gap-3.5">
            <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600 shrink-0">
              <Flame className="h-4.5 w-4.5 fill-current" />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] text-slate-400 uppercase font-bold font-sans block leading-none">Ritual Grip</span>
              <p className="text-md font-extrabold text-slate-800 font-mono leading-none mt-1">{maxHabitStreak} Days</p>
              <span className="text-[9px] text-slate-400 block mt-0.5 font-sans">Max habit streak</span>
            </div>
          </div>
        </div>

        {/* Level and Behavior Sub-Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2">
          {/* Rank & Leveling Tracker */}
          <div className="bg-white md:col-span-6 p-5 rounded-2xl border border-slate-100 shadow-2xs space-y-4 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans animate-fade">Behavioral Rank</span>
                <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${rank.bg} uppercase`}>
                  <Award className="h-3.5 w-3.5" />
                  Level {rank.level}
                </span>
              </div>
              
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-800 font-sans tracking-tight leading-normal">
                  {rank.name}
                </h4>
                <p className="text-xs text-slate-500 font-sans leading-relaxed">
                  {rank.text}
                </p>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-[10px] font-bold font-sans text-slate-400">
                <span>Journey Progress</span>
                <span>{auditedDaysCount} / {rank.nextGoal} Days</span>
              </div>
              <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 transition-all duration-500" 
                  style={{ width: `${rank.progress}%` }}
                />
              </div>
              <p className="text-[9px] text-slate-400 italic">
                {rank.level === 4 ? "Ultimate Rank reached! Backup this secure profile database state." : `Audit ${rank.nextGoal - auditedDaysCount} more unique day(s) to advance to the next rank!`}
              </p>
            </div>
          </div>

          {/* Deep Focus diagnostics & Highlights */}
          <div className="bg-white md:col-span-6 p-5 rounded-2xl border border-slate-100 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans block mb-2">Cognitive Highlights & Diagnostics</span>
              <div className="space-y-3">
                {/* 1. Peak Energy Zone */}
                <div className="flex items-start gap-2.5">
                  <div className="p-1 px-1.5 rounded-lg bg-indigo-50 text-indigo-650 shrink-0 mt-0.5 text-xs">
                    <Zap className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">Temporal Efficiency Zone</span>
                    <span className="text-xs font-bold text-slate-800 block mt-0.5">{peakSegmentName}</span>
                    <span className="text-[10px] text-slate-550 font-sans block leading-normal">{peakSegmentDesc}</span>
                  </div>
                </div>

                {/* 2. Most audited focus Tag */}
                <div className="flex items-start gap-2.5">
                  <div className="p-1 px-1.5 rounded-lg bg-emerald-50 text-emerald-600 shrink-0 mt-0.5 text-xs">
                    <BarChart3 className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">Dominant Energy Domain</span>
                    {favoriteTag ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span 
                          className="w-2 h-2 rounded-full" 
                          style={{ backgroundColor: favoriteTag.color }}
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {favoriteTag.name} <span className="font-mono text-[9px] font-normal text-slate-400">({favoriteTagHrs} hrs)</span>
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-400 block mt-0.5">No schedule tags logged yet</span>
                    )}
                    <span className="text-[10px] text-slate-400 font-sans block mt-0.5">Your most audited focus sector.</span>
                  </div>
                </div>

                {/* 3. Ideation conversions */}
                <div className="flex items-start gap-2.5">
                  <div className="p-1 px-1.5 rounded-lg bg-pink-50 text-pink-600 shrink-0 mt-0.5 text-xs">
                    <Lightbulb className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">Ideation Velocity</span>
                    <span className="text-xs font-bold text-slate-800 block mt-0.5">{ideaConversionRate}% Conversion</span>
                    <span className="text-[10px] text-slate-400 font-sans block leading-normal">
                      {convertedIdeasCount} of {totalIdeasCount} thoughts converted to official tasks.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Auditor Lifetime Scorecard */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-3xs space-y-4">
          <div>
            <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-widest flex items-center gap-2 font-sans">
              <Activity className="h-4 w-4 text-emerald-500 shrink-0" />
              Auditor Lifecycle Stats
            </h4>
            <p className="text-[11px] text-slate-450 font-sans leading-normal">Comprehensive log of tasks accomplished, daily habit routines maintained, and mindmap sparks captured in this app.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-1 p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 dark:bg-slate-950/20 dark:border-slate-850">
              <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider block font-sans">Days Tracking</span>
              <span className="text-md font-extrabold text-slate-800 dark:text-neutral-200 font-mono block">
                {auditedDaysCount} {auditedDaysCount === 1 ? 'Day' : 'Days'}
              </span>
              <span className="text-[9px] text-slate-400 block font-sans">Calendar milestones</span>
            </div>

            <div className="space-y-1 p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 dark:bg-slate-950/20 dark:border-slate-850">
              <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider block font-sans">Tasks Completed</span>
              <span className="text-md font-extrabold text-slate-800 dark:text-neutral-200 font-mono block">
                {completedTasksCount} / {tasks.length}
              </span>
              <span className="text-[9px] text-slate-400 block font-sans">Total work queue</span>
            </div>

            <div className="space-y-1 p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 dark:bg-slate-950/20 dark:border-slate-850">
              <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider block font-sans">Configured Habits</span>
              <span className="text-md font-extrabold text-slate-800 dark:text-neutral-200 font-mono block">
                {habits.length} {habits.length === 1 ? 'Ritual' : 'Rituals'}
              </span>
              <span className="text-[9px] text-slate-400 block font-sans">Daily compliance trackers</span>
            </div>

            <div className="space-y-1 p-3.5 bg-slate-50/50 rounded-xl border border-slate-100 dark:bg-slate-950/20 dark:border-slate-850">
              <span className="text-[9px] font-bold text-slate-450 uppercase tracking-wider block font-sans">Flashes of Genius</span>
              <span className="text-md font-extrabold text-slate-800 dark:text-neutral-200 font-mono block">
                {totalIdeasCount} Sparks
              </span>
              <span className="text-[9px] text-slate-400 block font-sans">{convertedIdeasCount} tasks created from ideas</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render non-logged-in interface
  if (!user) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 py-4">
        <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white p-6 md:p-10 rounded-3xl shadow-xl border border-slate-800 relative overflow-hidden flex flex-col lg:flex-row gap-8 items-center">
          {/* Decorative gradients */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full filter blur-3xl -mr-20 -mt-20 pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/10 rounded-full filter blur-3xl -ml-20 -mb-20 pointer-events-none" />
          
          <div className="relative z-10 flex-1 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Cloud className="h-3.5 w-3.5 animate-pulse" />
              Secure Off-site Synchronisation
            </span>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Protect your schedule. <br />
              <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                Synchronise with Cloud.
              </span>
            </h2>
            <p className="text-slate-400 text-xs md:text-sm leading-relaxed max-w-sm">
              Unlock cross-device updates, real-time database feeds, and robust offline sync for your personal time audit routines. 
            </p>
            
            <div className="bg-slate-850/40 border border-slate-800/80 p-4 rounded-xl text-xs space-y-2 max-w-sm">
              <span className="font-extrabold text-blue-400 uppercase tracking-widest block font-sans">💡 Troubleshooting Netlify Sign-in:</span>
              <p className="text-slate-300 leading-relaxed font-sans">
                Google Sign-In on Netlify requires complex domain authorizations in both Google & Firebase consoles.
                By switching to <strong>Email & Password</strong> on the right, you bypass these configurations entirely and connect immediately!
              </p>
            </div>
          </div>

          {/* User Sign-In/Register Card */}
          <div className="relative z-10 w-full lg:max-w-md bg-slate-900/60 border border-slate-800 p-6 rounded-2xl backdrop-blur-xs space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-slate-100 flex items-center gap-2">
                {isSignUp ? <User className="h-4.5 w-4.5 text-blue-500" /> : <Lock className="h-4.5 w-4.5 text-blue-500" />}
                {isSignUp ? 'Create Cloud Account' : 'Sign In with Password'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsSignUp(!isSignUp);
                  setFormError('');
                }}
                className="text-[11px] font-bold text-blue-400 hover:text-blue-300 transition-colors cursor-pointer"
              >
                {isSignUp ? 'Already have account? Sign In' : 'Need an account? Register'}
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-2 text-rose-300 text-xs">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3.5">
              {isSignUp && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Your Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
                      required={isSignUp}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 text-xs placeholder:text-slate-600 focus:outline-none focus:border-blue-500 transition-colors"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={formLoading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer disabled:opacity-50"
              >
                {formLoading ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : isSignUp ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5 fill-current" />
                    <span>Register cloud profile</span>
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Access cloud profile</span>
                  </>
                )}
              </button>
            </form>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-[10px] text-slate-600 font-bold uppercase tracking-widest leading-none">or</span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            <button
              onClick={onSignIn}
              type="button"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-800 hover:border-slate-750 bg-slate-950/40 hover:bg-slate-950/80 rounded-xl text-xs font-bold text-slate-300 transition-all cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
              <span>Authenticate with Google</span>
            </button>
          </div>
        </div>

        {/* Feature list preview if offline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Database className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-800">Persistent Enterprise Storage</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your tasks, habits, daily schedule timeline slices, and flashes of brilliance are backed up onto secure Firebase servers, preventing accidental data loss when browser data is cleared.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Activity className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-800">Real-Time Fluid Sync</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Updates made on one browser tab or remote dev viewport sync instantaneously to any other connected sessions via active Firestore listeners and snapshot callbacks.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-800">Attribute-Based Rules</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Your profile statistics are protected by zero-trust security rules on our Firestore cloud layers, verifying all write operations strictly target your authenticated User ID.
            </p>
          </div>
        </div>

        {/* Local session milestones dashboard */}
        <div className="pt-2">
          {renderMilestonesDashboard(true)}
        </div>
      </div>
    );
  }

  // Render authenticated cloud profile
  return (
    <div className="max-w-4xl mx-auto space-y-6 py-4">
      {/* Upper Profile Identity Showcase */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-5">
            <div className="relative">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || "Google Avatar"} 
                  className="w-20 h-20 rounded-2xl object-cover ring-4 ring-blue-50 shadow-md select-none"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-blue-600 font-extrabold text-2xl text-white flex items-center justify-center ring-4 ring-blue-50 shadow-md select-none">
                  {user.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'U'}
                </div>
              )}
              <span className="absolute bottom-1 right-1 flex h-4 w-4 bg-emerald-500 rounded-full ring-2 ring-white items-center justify-center shadow" title="Cloud online">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              </span>
            </div>

            <div className="space-y-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 text-blue-600 border border-blue-100">
                Connected Provider: Google Auth
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                {user.displayName || 'Cloud Synchronised Account'}
              </h2>
              <p className="text-sm font-medium text-slate-500 flex items-center gap-1.5 truncate">
                <Mail className="h-4.5 w-4.5 text-slate-400 shrink-0" />
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onSignOut}
              className="flex items-center gap-1.5 px-4 py-2.5 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl text-xs transition-all cursor-pointer shadow-sm"
              title="Disconnect secure cloud channel"
            >
              <LogOut className="h-3.5 w-3.5 text-slate-500" />
              Disconnect Cloud
            </button>
          </div>
        </div>

        {/* Security / System details section */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono text-slate-400">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-2">
            <Key className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-slate-500 truncate">
              UID: <span className="text-slate-700 select-all font-bold">{user.uid}</span>
            </span>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-2">
            <Server className="h-4 w-4 text-slate-400 shrink-0" />
            <span className="text-slate-500">
              Endpoint: <span className="text-slate-700 font-bold">Firestore Active ({tags.length ? 'Synced' : 'Connecting'})</span>
            </span>
          </div>
        </div>
      </div>

      {/* User-Friendly Auditing Lifelog Journey Milestones Dashboard */}
      {renderMilestonesDashboard(false)}

      {/* Stats summaries of saved items */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2 hover:shadow-md hover:border-blue-100 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 group-hover:text-blue-500 transition-colors uppercase tracking-wider">Tasks</span>
            <CheckSquare className="h-5 w-5 text-blue-500 bg-blue-50 p-1 rounded-md" />
          </div>
          <div className="space-y-0.5">
            <div className="text-2xl font-black text-slate-800 font-mono">
              {tasks.length}
            </div>
            <p className="text-[10px] text-slate-500">
              {completedTasksCount} Completed • {tasks.length - completedTasksCount} Pending
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2 hover:shadow-md hover:border-amber-100 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 group-hover:text-amber-500 transition-colors uppercase tracking-wider">Habits</span>
            <Flame className="h-5 w-5 text-amber-500 bg-amber-50 p-1 rounded-md" />
          </div>
          <div className="space-y-0.5">
            <div className="text-2xl font-black text-slate-800 font-mono">
              {habits.length}
            </div>
            <p className="text-[10px] text-slate-500">
              {completedHabitsCount} Performed Today • Max Streak: {Math.max(0, ...habits.map(h => h.streak), 0)} 🔥
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2 hover:shadow-md hover:border-purple-100 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 group-hover:text-purple-500 transition-colors uppercase tracking-wider">Ideas</span>
            <Lightbulb className="h-5 w-5 text-purple-500 bg-purple-50 p-1 rounded-md" />
          </div>
          <div className="space-y-0.5">
            <div className="text-2xl font-black text-slate-800 font-mono">
              {ideas.length}
            </div>
            <p className="text-[10px] text-slate-500">
              {ideas.filter(i => i.status === 'inbox').length} Inbox • {ideas.filter(i => i.status === 'converted').length} Converted
            </p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-2 hover:shadow-md hover:border-emerald-100 transition-all group">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 group-hover:text-emerald-500 transition-colors uppercase tracking-wider">Schedule</span>
            <Clock className="h-5 w-5 text-emerald-500 bg-emerald-50 p-1 rounded-md" />
          </div>
          <div className="space-y-0.5">
            <div className="text-2xl font-black text-slate-800 font-mono">
              {timelineBlocks.length}
            </div>
            <p className="text-[10px] text-slate-500">
              Timeline matrix data blocks synchronized securely
            </p>
          </div>
        </div>
      </div>

      {/* Deep-dive Storage Viewport mapping exactly "include some saved data at this section also" */}
      <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[400px]">
        {/* Header toolbar */}
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm leading-tight">
              <Database className="h-4 w-4 text-blue-500" />
              Primary Firestore Database Collections
            </h3>
            <p className="text-slate-400 text-xs font-sans">
              Displaying list elements hosted securely inside your personalized database path.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200/80 rounded-xl leading-none">
            <button
              onClick={() => setActivePreviewTab('tasks')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activePreviewTab === 'tasks' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tasks ({tasks.length})
            </button>
            <button
              onClick={() => setActivePreviewTab('habits')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activePreviewTab === 'habits' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Habits ({habits.length})
            </button>
            <button
              onClick={() => setActivePreviewTab('ideas')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activePreviewTab === 'ideas' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Ideas ({ideas.length})
            </button>
            <button
              onClick={() => setActivePreviewTab('timeline')}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                activePreviewTab === 'timeline' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Blocks ({timelineBlocks.length})
            </button>
          </div>
        </div>

        {/* Saved data viewport */}
        <div className="p-6 flex-1 max-h-[450px] overflow-y-auto">
          {activePreviewTab === 'tasks' && (
            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  <CheckSquare className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  No tasks synced with cloud storage.
                </div>
              ) : (
                tasks.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors text-xs font-sans">
                    <div className="space-y-1 min-w-0 pr-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold font-mono ${
                          t.priority === 'High' ? 'bg-red-50 text-red-600 border border-red-100' :
                          t.priority === 'Med' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                          'bg-slate-100 text-slate-600'
                        }`}>
                          {t.priority}
                        </span>
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold font-mono ${t.completed ? 'bg-emerald-55 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                          {t.completed ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 truncate">{t.title}</h4>
                      {t.instructions && <p className="text-[10px] text-slate-400 truncate">{t.instructions}</p>}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap bg-white border border-slate-100 px-2 py-1 rounded-lg shrink-0">
                      ID: {t.id}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activePreviewTab === 'habits' && (
            <div className="space-y-3">
              {habits.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  <Flame className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  No habits synced with cloud storage.
                </div>
              ) : (
                habits.map(h => (
                  <div key={h.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors text-xs font-sans">
                    <div className="space-y-1 min-w-0 pr-4">
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-semibold flex items-center gap-1 ${h.completedToday ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-500'}`}>
                          {h.completedToday ? 'Checked Today' : 'Unchecked'}
                        </span>
                        {h.streak > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-50 text-amber-600">
                            Streak: {h.streak} 🔥
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-800 truncate">{h.title}</h4>
                      {h.lastCheckedDate && <p className="text-[10px] text-slate-400">Last Synced Check date: {h.lastCheckedDate}</p>}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap bg-white border border-slate-100 px-2 py-1 rounded-lg shrink-0">
                      ID: {h.id}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activePreviewTab === 'ideas' && (
            <div className="space-y-3">
              {ideas.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  <Lightbulb className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  No unstructured ideas synced with cloud storage.
                </div>
              ) : (
                ideas.map(i => (
                  <div key={i.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors text-xs font-sans">
                    <div className="space-y-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono tracking-wide ${
                          i.status === 'inbox' ? 'bg-blue-50 text-blue-600' : 
                          i.status === 'assigned' ? 'bg-amber-50 text-amber-600' : 
                          'bg-emerald-50 text-emerald-600'
                        }`}>
                          {i.status.toUpperCase()}
                        </span>
                        {i.tagId && (
                          <span className="px-1.5 py-0.2 rounded-full text-[9px] font-semibold bg-indigo-50 text-indigo-650">
                            Assigned to Custom Tag
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-800 truncate">{i.title}</h4>
                      {i.content && <p className="text-[10px] text-slate-400 truncate leading-relaxed">{i.content}</p>}
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap bg-white border border-slate-100 px-2 py-1 rounded-lg shrink-0">
                      ID: {i.id}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activePreviewTab === 'timeline' && (
            <div className="space-y-3">
              {timelineBlocks.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  <Clock className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  No 24-hr matrix blocks synced with cloud storage.
                </div>
              ) : (
                timelineBlocks.map(b => (
                  <div key={b.id} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors text-xs font-sans">
                    <div className="space-y-1 min-w-0 pr-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-slate-100 text-slate-600">
                          {b.date}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-50 text-blue-600">
                          {Math.floor(b.startTime / 60).toString().padStart(2, '0')}:{(b.startTime % 60).toString().padStart(2, '0')} - {Math.floor(b.endTime / 60).toString().padStart(2, '0')}:{(b.endTime % 60).toString().padStart(2, '0')}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono bg-indigo-50 text-indigo-500">
                          Type: {b.type}
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 truncate">{b.title}</h4>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 whitespace-nowrap bg-white border border-slate-100 px-2 py-1 rounded-lg shrink-0">
                      ID: {b.id}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer database message */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 text-center flex items-center justify-center gap-1 text-[10px] text-slate-400">
          <CheckCheck className="h-3.5 w-3.5 text-emerald-500" />
          <span>Sync fully operational. Up to 1MB Firestore document limits are continuously monitored.</span>
        </div>
      </div>
    </div>
  );
}
