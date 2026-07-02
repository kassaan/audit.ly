/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Notebook middle pane: list of notes within the active scope/filters.
 * Shows status, read progress, last-accessed time, and supports create/open/delete.
 */

import { useMemo } from 'react';
import { NotebookCategory, NotebookNote, NotebookNoteStatus } from '../../types';
import { Plus, FileText, Trash2, RotateCcw } from 'lucide-react';

interface NoteListProps {
  notes: NotebookNote[];
  categories: NotebookCategory[];
  activeNoteId: string | null;
  scopeLabel: string;
  canCreateHere: boolean; // false for "Unread" / "All Notes" aggregation scopes
  lastActiveNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onDeleteNote: (id: string) => void;
  onResumeLast: () => void;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function statusDot(status: NotebookNoteStatus): string {
  switch (status) {
    case 'completed': return 'bg-emerald-500';
    case 'in-progress': return 'bg-amber-500';
    default: return 'bg-slate-300';
  }
}

export default function NoteList({
  notes, categories, activeNoteId, scopeLabel, canCreateHere,
  lastActiveNoteId, onSelectNote, onCreateNote, onDeleteNote, onResumeLast,
}: NoteListProps) {
  const categoryName = useMemo(() => {
    const map = new Map(categories.map(c => [c.id, c.name]));
    return (id: string | null) => (id ? (map.get(id) || 'Unknown') : 'Root');
  }, [categories]);

  const sorted = useMemo(() => {
    return [...notes].sort((a, b) => {
      // Active note pinned to top, then most recently accessed.
      if (a.id === activeNoteId) return -1;
      if (b.id === activeNoteId) return 1;
      return new Date(b.lastAccessedAt).getTime() - new Date(a.lastAccessedAt).getTime();
    });
  }, [notes, activeNoteId]);

  const showResume = lastActiveNoteId && lastActiveNoteId !== activeNoteId && notes.some(n => n.id === lastActiveNoteId);

  return (
    <div className="flex flex-col h-full min-h-0 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-800 truncate">{scopeLabel}</h2>
            <p className="text-[11px] text-slate-400 font-mono">{notes.length} note{notes.length !== 1 ? 's' : ''}</p>
          </div>
          {canCreateHere && (
            <button
              onClick={onCreateNote}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> New Note
            </button>
          )}
        </div>
        {showResume && (
          <button
            onClick={onResumeLast}
            className="w-full mt-2 flex items-center justify-center gap-1.5 px-2 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-medium rounded-lg border border-amber-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Resume last note where you left off
          </button>
        )}
      </div>

      {/* List */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 py-10">
            <FileText className="h-8 w-8 mb-2 opacity-40" />
            <p className="text-sm font-medium">No notes here</p>
            <p className="text-xs mt-1 opacity-70">
              {canCreateHere ? 'Create one to get started.' : 'Try a different category or filter.'}
            </p>
          </div>
        ) : (
          sorted.map(note => {
            const isActive = note.id === activeNoteId;
            return (
              <div
                key={note.id}
                onClick={() => onSelectNote(note.id)}
                className={`group relative px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                  isActive
                    ? 'bg-blue-50 border-blue-200 shadow-sm'
                    : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-100'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${statusDot(note.status)}`} />
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-sm font-semibold truncate ${isActive ? 'text-blue-800' : 'text-slate-800'}`}>
                      {note.title}
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      {note.content.replace(/[#*`>_-]/g, '').slice(0, 80) || 'Empty note'}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-mono">
                      <span>{timeAgo(note.lastAccessedAt)}</span>
                      <span>·</span>
                      <span>{note.wordCount}w</span>
                      <span>·</span>
                      <span>{note.readProgress}%</span>
                      {/* Show location path when aggregating (All/Unread) */}
                      {(note.categoryId !== null) && (
                        <>
                          <span>·</span>
                          <span className="truncate opacity-80">{categoryName(note.categoryId)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      if (confirm(`Delete "${note.title}"?`)) onDeleteNote(note.id);
                    }}
                    className="p-1 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                    title="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {/* Read-progress bar */}
                <div className="mt-2 h-0.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${note.status === 'completed' ? 'bg-emerald-400' : note.status === 'in-progress' ? 'bg-amber-400' : 'bg-slate-200'}`}
                    style={{ width: `${note.readProgress}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
