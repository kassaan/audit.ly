/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Notebook page — offline-first, IndexedDB-backed knowledge manager.
 * 2-pane layout: a single collapsible sidebar (Library + Notes explorer) | editor.
 * Owns all data access via the notebook-db layer; purely local (no network).
 *
 * Redesigned with a warm, minimalist Notion-style aesthetic, simplified
 * to remove reading progress, statuses, and unread tabs.
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { NotebookCategory, NotebookNote } from '../../types';
import { Database, PanelLeftOpen } from 'lucide-react';

import NotebookSidebar from './NotebookSidebar';
import NoteEditor from './NoteEditor';

import {
  getAllCategories, getAllNotes,
  addCategory, updateCategory, deleteCategoryRecursive,
  addNote, updateNote, deleteNote,
  getMeta, setMeta,
} from '../../utils/notebook-db';
import { exportFullJson, exportCategoryJson, importJson } from '../../utils/notebook-export';

type Scope = 'all' | 'category';

const LAST_ACTIVE_META = 'lastActiveNoteId';

export default function Notebook() {
  const [categories, setCategories] = useState<NotebookCategory[]>([]);
  const [notes, setNotes] = useState<NotebookNote[]>([]);
  const [loading, setLoading] = useState(true);

  // Search state (passed down to Sidebar)
  const [searchQuery, setSearchQuery] = useState('');

  const [scope, setScope] = useState<Scope>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [lastActiveNoteId, setLastActiveNoteId] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [importMsg, setImportMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  // ---- Load all data ------------------------------------------------------
  const refresh = useCallback(async () => {
    const [cats, allNotes] = await Promise.all([getAllCategories(), getAllNotes()]);
    setCategories(cats);
    setNotes(allNotes);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refresh();
      const last = await getMeta<string>(LAST_ACTIVE_META);
      if (last) setLastActiveNoteId(last);
      setLoading(false);
    })();
  }, [refresh]);

  // ---- Derived: filtered note list for the active scope + filters ---------
  const visibleNotes = useMemo(() => {
    let pool = notes;

    // Scope
    if (scope === 'category' && selectedCategoryId !== null) {
      pool = pool.filter(n => n.categoryId === selectedCategoryId);
    }

    // Full-text search (title + body)
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      pool = pool.filter(
        n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      );
    }
    return pool;
  }, [notes, scope, selectedCategoryId, searchQuery]);

  const activeNote = useMemo(
    () => notes.find(n => n.id === activeNoteId) || null,
    [notes, activeNoteId]
  );

  // ---- Handlers -----------------------------------------------------------
  const computeWordCount = (html: string): number => {
    const text = (html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').trim();
    return text ? text.split(/\s+/).filter(Boolean).length : 0;
  };

  const persistNoteUpdate = useCallback(async (id: string, patch: Partial<NotebookNote>) => {
    const enriched: Partial<NotebookNote> = { ...patch };
    if (typeof patch.content === 'string') {
      enriched.wordCount = computeWordCount(patch.content);
    }
    await updateNote(id, enriched);
    setNotes(prev => prev.map(n => (n.id === id ? { ...n, ...enriched } : n)));
  }, []);

  const handleSelectNote = useCallback(async (id: string) => {
    setActiveNoteId(id);
    setLastActiveNoteId(id);
    await setMeta(LAST_ACTIVE_META, id);
    await updateNote(id, { lastAccessedAt: new Date().toISOString() });
    setNotes(prev => prev.map(n => (n.id === id ? { ...n, lastAccessedAt: new Date().toISOString() } : n)));
  }, []);

  const handleCreateNote = useCallback(async () => {
    const targetCategory = scope === 'category' ? selectedCategoryId : null;
    const created = await addNote('Untitled', '', targetCategory);
    setNotes(prev => [created, ...prev]);
    await handleSelectNote(created.id);
  }, [scope, selectedCategoryId, handleSelectNote]);

  const handleDeleteNote = useCallback(async (id: string) => {
    await deleteNote(id);
    setNotes(prev => prev.filter(n => n.id !== id));
    if (activeNoteId === id) setActiveNoteId(null);
    if (lastActiveNoteId === id) {
      setLastActiveNoteId(null);
      await setMeta(LAST_ACTIVE_META, null);
    }
  }, [activeNoteId, lastActiveNoteId]);

  // ---- Category handlers --------------------------------------------------
  const handleAddCategory = useCallback(async (name: string, parentId: string | null) => {
    const created = await addCategory(name, parentId);
    setCategories(prev => [...prev, created].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)));
  }, []);

  const handleRenameCategory = useCallback(async (id: string, name: string) => {
    await updateCategory(id, { name });
    setCategories(prev => prev.map(c => (c.id === id ? { ...c, name } : c)));
  }, []);

  const handleDeleteCategory = useCallback(async (id: string) => {
    await deleteCategoryRecursive(id);
    await refresh();
    if (selectedCategoryId === id) {
      setSelectedCategoryId(null);
      setScope('all');
    }
  }, [refresh, selectedCategoryId]);

  const handleExportCategory = useCallback(async (id: string, name: string) => {
    await exportCategoryJson(id, name);
  }, []);

  // ---- Import / Export (full DB) -----------------------------------------
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await importJson(file);
      await refresh();
      setImportMsg(`Imported ${res.categories} categories and ${res.notes} notes.`);
    } catch (err) {
      setImportMsg(`Import failed: ${err instanceof Error ? err.message : 'unknown error'}`);
    }
    setTimeout(() => setImportMsg(null), 4000);
    if (importInputRef.current) importInputRef.current.value = '';
  };

  // ---- Scope helpers ------------------------------------------------------
  const scopeLabel = useMemo(() => {
    if (scope === 'all') return 'All Notes';
    const cat = categories.find(c => c.id === selectedCategoryId);
    return cat ? cat.name : 'Category';
  }, [scope, selectedCategoryId, categories]);

  const canCreateHere = true; // allow creation at root and categories
  const noteCountFor = useCallback(
    (catId: string | null) => notes.filter(n => n.categoryId === catId).length,
    [notes]
  );

  // ---- Render -------------------------------------------------------------
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400 bg-white">
        <Database className="h-5 w-5 animate-pulse mr-2 text-blue-600" />
        <span className="text-xs font-semibold text-slate-800">Opening notebook...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-170px)] min-h-[550px] bg-white border border-[#e5e3df] rounded-xl overflow-hidden shadow-xs">
      {importMsg && (
        <div className="shrink-0 mx-6 mt-4 px-3 py-2 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded">
          {importMsg}
        </div>
      )}

      {/* Hidden file input for backup imports */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImport}
        className="hidden"
      />

      {/* Main Workspace Layout */}
      <div className="flex-grow min-h-0 flex relative overflow-hidden">
        {/* Hidable Left Sidebar (Navigator & Note Explorer) */}
        <div
          className={`h-full shrink-0 transition-all duration-300 relative ${
            sidebarCollapsed ? 'w-0' : 'w-[280px] md:w-[300px]'
          }`}
        >
          {sidebarCollapsed ? (
            /* Floating toggle button matching the light theme to show the sidebar */
            <button
              onClick={() => setSidebarCollapsed(false)}
              title="Show sidebar"
              className="absolute top-4 left-4 z-30 p-1.5 bg-[#f6f5f4] hover:bg-[#ede9e4] text-[#a4a097] hover:text-[#37352f] rounded-md border border-[#e5e3df] transition-all cursor-pointer shadow-sm"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          ) : (
            /* Sidebar Wrapper */
            <div className="h-full w-full relative">
              <NotebookSidebar
                categories={categories}
                notes={visibleNotes}
                activeNoteId={activeNoteId}
                scopeLabel={scopeLabel}
                canCreateHere={canCreateHere}
                lastActiveNoteId={lastActiveNoteId}
                selectedScope={scope}
                selectedCategoryId={selectedCategoryId}
                onSelectNote={handleSelectNote}
                onCreateNote={handleCreateNote}
                onDeleteNote={handleDeleteNote}
                onResumeLast={() => { if (lastActiveNoteId) handleSelectNote(lastActiveNoteId); }}
                onSelectAll={() => { setScope('all'); setSelectedCategoryId(null); }}
                onSelectCategory={id => { setScope('category'); setSelectedCategoryId(id); }}
                onAddCategory={handleAddCategory}
                onRenameCategory={handleRenameCategory}
                onDeleteCategory={handleDeleteCategory}
                onExportCategory={handleExportCategory}
                noteCountFor={noteCountFor}
                
                // Passed collapse action
                onCollapse={() => setSidebarCollapsed(true)}

                // Passed Search control
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}

                // Passed Backup actions
                onExportBackup={exportFullJson}
                onImportBackup={() => importInputRef.current?.click()}
              />
            </div>
          )}
        </div>

        {/* Expansive Right Canvas (The Writing Space) */}
        <div className="flex-1 min-h-0 flex bg-white">
          <NoteEditor
            key={activeNote?.id || 'empty'}
            note={activeNote}
            onUpdate={persistNoteUpdate}
          />
        </div>
      </div>
    </div>
  );
}
