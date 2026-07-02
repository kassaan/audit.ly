/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Notebook left pane — a SINGLE collapsible box that merges the Library
 * (category tree) and the Note list. The Library section can be collapsed
 * to give the note list full height, and the whole pane collapses on small
 * screens.
 *
 * Redesigned with a warm, minimalist Notion-style aesthetic, simplified
 * to remove reading progress, statuses, and unread tabs, and styled in
 * light mode (bg-[#f6f5f4]) to match the Notion visual guidelines.
 */

import { useState, useMemo } from 'react';
import { NotebookCategory, NotebookNote } from '../../types';
import {
  Plus, FileText, Trash2, RotateCcw, ChevronDown, ChevronRight, ChevronLeft,
  Folder, FolderOpen, FolderPlus, Library, BookText,
  Pencil, Check, X, FileDown, Search,
} from 'lucide-react';

interface NotebookSidebarProps {
  categories: NotebookCategory[];
  notes: NotebookNote[];
  activeNoteId: string | null;
  scopeLabel: string;
  canCreateHere: boolean;
  lastActiveNoteId: string | null;
  selectedScope: 'all' | 'category';
  selectedCategoryId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onDeleteNote: (id: string) => void;
  onResumeLast: () => void;
  onSelectAll: () => void;
  onSelectCategory: (id: string) => void;
  onAddCategory: (name: string, parentId: string | null) => void;
  onRenameCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onExportCategory: (id: string, name: string) => void;
  noteCountFor: (categoryId: string | null) => number;

  // Collapse Trigger callback
  onCollapse: () => void;

  // Search Prop
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  // Backup Props
  onExportBackup: () => void;
  onImportBackup: () => void;
}

interface NodeProps {
  category: NotebookCategory;
  all: NotebookCategory[];
  depth: number;
  selectedCategoryId: string | null;
  selectedScope: 'all' | 'category';
  onSelectCategory: (id: string) => void;
  onAddCategory: (name: string, parentId: string | null) => void;
  onRenameCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onExportCategory: (id: string, name: string) => void;
  noteCountFor: (categoryId: string | null) => number;
}

function CategoryNode(props: NodeProps) {
  const { category, all, depth, selectedCategoryId, selectedScope } = props;
  const [expanded, setExpanded] = useState(true);
  const [renaming, setRenaming] = useState(false);
  const [addingChild, setAddingChild] = useState(false);
  const [draftName, setDraftName] = useState(category.name);
  const [childName, setChildName] = useState('');

  const children = useMemo(
    () => all.filter(c => c.parentId === category.id),
    [all, category.id]
  );
  const isSelected = selectedScope === 'category' && selectedCategoryId === category.id;

  const commitRename = () => {
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== category.name) {
      props.onRenameCategory(category.id, trimmed);
    } else {
      setDraftName(category.name);
    }
    setRenaming(false);
  };

  const commitAddChild = () => {
    const trimmed = childName.trim();
    if (trimmed) {
      props.onAddCategory(trimmed, category.id);
      setExpanded(true);
    }
    setChildName('');
    setAddingChild(false);
  };

  return (
    <div className="relative">
      <div
        className={`group flex items-center gap-1.5 rounded pr-1 py-0.5 transition-all text-[#37352f] ${
          isSelected 
            ? 'bg-[#ede9e4] font-semibold text-[#37352f]' 
            : 'hover:bg-[#ede9e4]/45 text-[#37352f]'
        }`}
        style={{ paddingLeft: depth * 12 + 6 }}
      >
        <button
          onClick={() => setExpanded(e => !e)}
          className="p-0.5 text-[#a4a097] hover:text-[#37352f] cursor-pointer shrink-0 transition-transform"
          title={expanded ? 'Collapse' : 'Expand'}
        >
          {children.length === 0 ? (
            <span className="inline-block w-3" />
          ) : expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </button>

        <button
          onClick={() => props.onSelectCategory(category.id)}
          className="flex items-center gap-1.5 flex-1 min-w-0 py-0.5 text-left cursor-pointer"
          title={category.name}
        >
          {isSelected ? (
            <FolderOpen className="h-3.5 w-3.5 text-[#5645d4] shrink-0" />
          ) : (
            <Folder className="h-3.5 w-3.5 text-[#787671] shrink-0" />
          )}
          {renaming ? (
            <input
              autoFocus
              value={draftName}
              onChange={e => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={e => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') { setDraftName(category.name); setRenaming(false); }
              }}
              onClick={e => e.stopPropagation()}
              className="flex-1 min-w-0 text-xs bg-white border border-[#5645d4] rounded px-1 py-0.5 outline-none text-[#37352f]"
            />
          ) : (
            <span className="text-xs truncate">
              {category.name}
            </span>
          )}
        </button>

        <span className="text-[10px] text-[#a4a097] font-mono tabular-nums shrink-0 mr-1">
          {props.noteCountFor(category.id)}
        </span>

        {/* Hover actions */}
        <div className="hidden group-hover:flex items-center shrink-0 gap-0.5 bg-transparent">
          <button
            onClick={() => { setAddingChild(true); setExpanded(true); }}
            className="p-0.5 rounded text-[#a4a097] hover:text-[#5645d4] hover:bg-[#ede9e4] transition-colors cursor-pointer"
            title="Add subcategory"
          >
            <FolderPlus className="h-3 w-3" />
          </button>
          <button
            onClick={() => { setDraftName(category.name); setRenaming(true); }}
            className="p-0.5 rounded text-[#a4a097] hover:text-[#37352f] hover:bg-[#ede9e4] transition-colors cursor-pointer"
            title="Rename"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            onClick={() => props.onExportCategory(category.id, category.name)}
            className="p-0.5 rounded text-[#a4a097] hover:text-[#37352f] hover:bg-[#ede9e4] transition-colors cursor-pointer"
            title="Export category as JSON"
          >
            <FileDown className="h-3 w-3" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete "${category.name}" and all subcategories and notes inside it?`)) {
                props.onDeleteCategory(category.id);
              }
            }}
            className="p-0.5 rounded text-[#a4a097] hover:text-[#e03131] hover:bg-[#ede9e4] transition-colors cursor-pointer"
            title="Delete category"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Inline add-child input */}
      {addingChild && (
        <div className="flex items-center gap-1 py-0.5 pl-6" style={{ paddingLeft: (depth + 1) * 12 + 6 }}>
          <FolderPlus className="h-3 w-3 text-[#a4a097]" />
          <input
            autoFocus
            value={childName}
            onChange={e => setChildName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') commitAddChild();
              if (e.key === 'Escape') { setChildName(''); setAddingChild(false); }
            }}
            placeholder="New subcategory..."
            className="flex-1 text-xs bg-white border border-[#ede9e4] rounded px-1.5 py-0.5 outline-none text-[#37352f]"
          />
          <button onClick={commitAddChild} className="p-0.5 text-[#1aae39] hover:bg-[#d9f3e1] rounded cursor-pointer">
            <Check className="h-3 w-3" />
          </button>
          <button onClick={() => { setChildName(''); setAddingChild(false); }} className="p-0.5 text-[#a4a097] hover:bg-[#f0eeec] rounded cursor-pointer">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {expanded && children.length > 0 && (
        <div className="ml-2.5 border-l border-[#e5e3df] pl-1">
          {children.map(child => (
            <CategoryNode key={child.id} {...props} category={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function NotebookSidebar({
  categories, notes, activeNoteId, scopeLabel, canCreateHere,
  lastActiveNoteId, selectedScope, selectedCategoryId,
  onSelectNote, onCreateNote, onDeleteNote, onResumeLast,
  onSelectAll, onSelectCategory,
  onAddCategory, onRenameCategory, onDeleteCategory, onExportCategory,
  noteCountFor,
  onCollapse,
  searchQuery, setSearchQuery,
  onExportBackup, onImportBackup,
}: NotebookSidebarProps) {
  const [libraryOpen, setLibraryOpen] = useState(true);
  const [addingRoot, setAddingRoot] = useState(false);
  const [rootName, setRootName] = useState('');

  const roots = useMemo(() => categories.filter(c => c.parentId === null), [categories]);

  // Stable sort order: sorted purely by createdAt (or lastAccessedAt) so clicked notes don't jump
  const sorted = useMemo(() => {
    return [...notes].sort((a, b) => {
      const timeA = new Date(a.createdAt || a.lastAccessedAt).getTime();
      const timeB = new Date(b.createdAt || b.lastAccessedAt).getTime();
      return timeB - timeA;
    });
  }, [notes]);

  const showResume = lastActiveNoteId && lastActiveNoteId !== activeNoteId && notes.some(n => n.id === lastActiveNoteId);

  const commitRoot = () => {
    const trimmed = rootName.trim();
    if (trimmed) onAddCategory(trimmed, null);
    setRootName('');
    setAddingRoot(false);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#f6f5f4] border-r border-[#e5e3df] text-[#37352f] overflow-hidden">
      {/* Sidebar Header Action Row */}
      <div className="shrink-0 px-4 py-3.5 border-b border-[#e5e3df]/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-4.5 h-4.5 bg-[#5645d4] rounded flex items-center justify-center font-bold text-white text-[10px] select-none shrink-0">
              N
            </div>
            <span className="text-xs font-bold tracking-tight text-[#37352f] uppercase truncate">
              {scopeLabel}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {canCreateHere && (
              <button
                onClick={onCreateNote}
                title="New note"
                className="p-1 hover:bg-[#ede9e4] text-[#a4a097] hover:text-[#37352f] rounded transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onCollapse}
              title="Collapse sidebar"
              className="p-1 hover:bg-[#ede9e4] text-[#a4a097] hover:text-[#37352f] rounded transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        </div>
        {showResume && (
          <button
            onClick={onResumeLast}
            className="w-full mt-2.5 flex items-center justify-center gap-1.5 px-2 py-1 bg-[#ffe8d4]/60 hover:bg-[#ffe8d4] text-[#793400] text-[11px] font-medium rounded border border-[#ffe8d4] transition-all cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /> Resume last note
          </button>
        )}
      </div>

      {/* Localized Search in Sidebar */}
      <div className="shrink-0 px-3 py-2.5 border-b border-[#e5e3df]/60">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#a4a097] pointer-events-none" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-white/70 border border-[#e5e3df] rounded-md outline-none focus:bg-white focus:border-[#5645d4] transition-all text-[#37352f] placeholder:text-[#a4a097]"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#a4a097] hover:text-[#37352f] cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Region: Library section + Notes list */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        {/* ---- LIBRARY SECTION ---- */}
        <div className="border-b border-[#e5e3df]/60">
          <div className="w-full flex items-center justify-between px-3 py-2 group text-[#5d5b54] select-none">
            <button
              onClick={() => setLibraryOpen(o => !o)}
              className="flex items-center gap-1.5 flex-1 text-left cursor-pointer hover:text-[#37352f] transition-colors"
            >
              {libraryOpen ? (
                <ChevronDown className="h-3.5 w-3.5 text-[#a4a097]" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-[#a4a097]" />
              )}
              <Library className="h-3.5 w-3.5 text-[#a4a097]" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Library
              </span>
            </button>
            {libraryOpen && (
              <button
                onClick={() => { setAddingRoot(true); setLibraryOpen(true); }}
                className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 text-[9px] text-[#5645d4] hover:underline font-medium cursor-pointer transition-opacity"
                title="New root category"
              >
                <FolderPlus className="h-3 w-3" /> New
              </button>
            )}
          </div>

          {libraryOpen && (
            <div className="px-2 pb-2 space-y-0.5">
              {/* All Notes scope */}
              <button
                onClick={onSelectAll}
                className={`w-full flex items-center gap-2 px-2 py-1 rounded text-left transition-colors cursor-pointer ${
                  selectedScope === 'all' 
                    ? 'bg-[#ede9e4] text-[#37352f] font-semibold' 
                    : 'text-[#5d5b54] hover:bg-[#ede9e4]/45 hover:text-[#37352f]'
                }`}
              >
                <BookText className="h-3.5 w-3.5 text-[#a4a097] shrink-0" />
                <span className="text-xs flex-1">All Notes</span>
              </button>

              {/* Recursive Category Tree */}
              {roots.map(cat => (
                <CategoryNode
                  key={cat.id}
                  category={cat}
                  all={categories}
                  depth={0}
                  selectedCategoryId={selectedCategoryId}
                  selectedScope={selectedScope}
                  onSelectCategory={onSelectCategory}
                  onAddCategory={onAddCategory}
                  onRenameCategory={onRenameCategory}
                  onDeleteCategory={onDeleteCategory}
                  onExportCategory={onExportCategory}
                  noteCountFor={noteCountFor}
                />
              ))}

              {addingRoot && (
                <div className="flex items-center gap-1 py-0.5 px-2">
                  <FolderPlus className="h-3 w-3 text-[#a4a097]" />
                  <input
                    autoFocus
                    value={rootName}
                    onChange={e => setRootName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') commitRoot();
                      if (e.key === 'Escape') { setRootName(''); setAddingRoot(false); }
                    }}
                    placeholder="New category..."
                    className="flex-1 text-xs bg-white border border-[#ede9e4] rounded px-1.5 py-0.5 outline-none text-[#37352f]"
                  />
                  <button onClick={commitRoot} className="p-0.5 text-[#1aae39] hover:bg-[#d9f3e1] rounded cursor-pointer">
                    <Check className="h-3 w-3" />
                  </button>
                  <button onClick={() => { setRootName(''); setAddingRoot(false); }} className="p-0.5 text-[#a4a097] hover:bg-[#f0eeec] rounded cursor-pointer">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ---- NOTES LIST ---- */}
        <div className="p-2 space-y-0.5 bg-black/[0.02]">
          <div className="px-1 py-1 flex items-center justify-between text-[10px] font-bold text-[#a4a097] uppercase tracking-wider select-none">
            <span>Notes explorer</span>
          </div>

          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-[#a4a097] py-10 px-4 text-center">
              <FileText className="h-6 w-6 mb-1.5 opacity-25" />
              <p className="text-xs font-semibold">No notes</p>
            </div>
          ) : (
            sorted.map(note => {
              const isActive = note.id === activeNoteId;

              return (
                <div
                  key={note.id}
                  onClick={() => onSelectNote(note.id)}
                  className={`group relative px-2.5 py-1.5 rounded transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#ede9e4] text-[#37352f] font-semibold shadow-xs'
                      : 'bg-transparent hover:bg-[#ede9e4]/35 text-[#5d5b54] hover:text-[#37352f]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs truncate flex-1 py-0.5">
                      {note.title || 'Untitled'}
                    </span>
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        if (confirm(`Delete "${note.title}"?`)) onDeleteNote(note.id);
                      }}
                      className={`p-0.5 rounded opacity-0 group-hover:opacity-100 transition-all cursor-pointer shrink-0 ${
                        isActive 
                          ? 'text-[#37352f] hover:bg-[#c8c4be]' 
                          : 'text-[#a4a097] hover:text-[#e03131] hover:bg-[#ede9e4]'
                      }`}
                      title="Delete note"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Backup Panel - Minimal footer text links */}
      <div className="shrink-0 p-2.5 border-t border-[#e5e3df]/60 bg-black/[0.01] flex items-center justify-center gap-3 text-[10px] text-[#a4a097] font-medium select-none">
        <button
          onClick={onExportBackup}
          className="hover:text-[#37352f] hover:underline cursor-pointer"
          title="Export entire database as JSON backup"
        >
          Export Backup
        </button>
        <span>·</span>
        <button
          onClick={onImportBackup}
          className="hover:text-[#37352f] hover:underline cursor-pointer"
          title="Import JSON backup file"
        >
          Import Backup
        </button>
      </div>
    </div>
  );
}
