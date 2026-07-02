/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Notebook left pane: recursive hybrid-tree of categories with n-tier nesting.
 * Categories act as both branches (containers) and leaves (note holders).
 */

import { useState, useMemo } from 'react';
import { NotebookCategory } from '../../types';
import {
  Folder, FolderOpen, FolderPlus, ChevronRight, ChevronDown,
  Trash2, Pencil, Check, X, BookText, Library, FileDown,
} from 'lucide-react';

interface CategoryTreeProps {
  categories: NotebookCategory[];
  selectedCategoryId: string | null; // null = "All Notes"
  selectedScope: 'all' | 'unread' | 'category';
  onSelectAll: () => void;
  onSelectUnread: () => void;
  onSelectCategory: (id: string) => void;
  onAddCategory: (name: string, parentId: string | null) => void;
  onRenameCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onExportCategory: (id: string, name: string) => void;
  unreadCount: number;
  noteCountFor: (categoryId: string | null) => number;
}

interface NodeProps extends Omit<CategoryTreeProps, 'categories'> {
  category: NotebookCategory;
  all: NotebookCategory[];
  depth: number;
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
    <div>
      <div
        className={`group flex items-center gap-1 rounded-lg pr-1 transition-colors ${isSelected ? 'bg-blue-50' : 'hover:bg-slate-100'}`}
        style={{ paddingLeft: depth * 12 + 4 }}
      >
        <button
          onClick={() => setExpanded(e => !e)}
          className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
          title={expanded ? 'Collapse' : 'Expand'}
        >
          {children.length === 0 ? (
            <span className="inline-block w-4" />
          ) : expanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          onClick={() => props.onSelectCategory(category.id)}
          className="flex items-center gap-1.5 flex-1 min-w-0 py-1.5 text-left cursor-pointer"
          title={category.name}
        >
          {isSelected ? (
            <FolderOpen className="h-4 w-4 text-blue-600 shrink-0" />
          ) : (
            <Folder className="h-4 w-4 text-amber-500 shrink-0" />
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
              className="flex-1 min-w-0 text-sm bg-white border border-blue-300 rounded px-1 py-0 outline-none"
            />
          ) : (
            <span className={`text-sm truncate ${isSelected ? 'text-blue-700 font-semibold' : 'text-slate-700'}`}>
              {category.name}
            </span>
          )}
        </button>

        <span className="text-[10px] text-slate-400 font-mono tabular-nums shrink-0">
          {props.noteCountFor(category.id)}
        </span>

        {/* Hover actions */}
        <div className="hidden group-hover:flex items-center shrink-0">
          <button
            onClick={() => { setAddingChild(true); setExpanded(true); }}
            className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
            title="Add subcategory"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => { setDraftName(category.name); setRenaming(true); }}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            title="Rename"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => props.onExportCategory(category.id, category.name)}
            className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            title="Export category as JSON"
          >
            <FileDown className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => {
              if (confirm(`Delete "${category.name}" and all subcategories and notes inside it?`)) {
                props.onDeleteCategory(category.id);
              }
            }}
            className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
            title="Delete category"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline add-child input */}
      {addingChild && (
        <div className="flex items-center gap-1 py-1" style={{ paddingLeft: (depth + 1) * 12 + 4 }}>
          <FolderPlus className="h-3.5 w-3.5 text-slate-400" />
          <input
            autoFocus
            value={childName}
            onChange={e => setChildName(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') commitAddChild();
              if (e.key === 'Escape') { setChildName(''); setAddingChild(false); }
            }}
            placeholder="New subcategory name"
            className="flex-1 text-sm bg-white border border-blue-300 rounded px-2 py-0.5 outline-none"
          />
          <button onClick={commitAddChild} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer">
            <Check className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => { setChildName(''); setAddingChild(false); }} className="p-1 text-slate-400 hover:bg-slate-100 rounded cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {expanded && children.length > 0 && (
        <div>
          {children.map(child => (
            <CategoryNode key={child.id} {...props} category={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CategoryTree(props: CategoryTreeProps) {
  const { categories, selectedScope, selectedCategoryId } = props;
  const [addingRoot, setAddingRoot] = useState(false);
  const [rootName, setRootName] = useState('');

  const roots = useMemo(() => categories.filter(c => c.parentId === null), [categories]);

  const commitRoot = () => {
    const trimmed = rootName.trim();
    if (trimmed) props.onAddCategory(trimmed, null);
    setRootName('');
    setAddingRoot(false);
  };

  const rootNoteCount = props.noteCountFor(null);

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Library</span>
        <button
          onClick={() => setAddingRoot(true)}
          className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium cursor-pointer"
          title="New root category"
        >
          <FolderPlus className="h-3.5 w-3.5" /> New
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-0.5">
        {/* All Notes */}
        <button
          onClick={props.onSelectAll}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
            selectedScope === 'all' ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-slate-100 text-slate-700'
          }`}
        >
          <Library className="h-4 w-4 text-slate-500" />
          <span className="text-sm flex-1">All Notes</span>
        </button>

        {/* Unread */}
        <button
          onClick={props.onSelectUnread}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
            selectedScope === 'unread' ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-slate-100 text-slate-700'
          }`}
        >
          <BookText className="h-4 w-4 text-slate-500" />
          <span className="text-sm flex-1">Unread</span>
          {props.unreadCount > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-600">
              {props.unreadCount}
            </span>
          )}
        </button>

        {/* Root container line */}
        <div className="flex items-center gap-2 px-2 pt-3 pb-1">
          <Folder className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Categories</span>
          <span className="text-[10px] text-slate-300 font-mono ml-auto">{rootNoteCount} at root</span>
        </div>

        {roots.map(cat => (
          <CategoryNode
            key={cat.id}
            {...props}
            category={cat}
            all={categories}
            depth={0}
            selectedCategoryId={selectedCategoryId}
            selectedScope={selectedScope}
          />
        ))}

        {addingRoot && (
          <div className="flex items-center gap-1 py-1 px-2">
            <FolderPlus className="h-3.5 w-3.5 text-slate-400" />
            <input
              autoFocus
              value={rootName}
              onChange={e => setRootName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') commitRoot();
                if (e.key === 'Escape') { setRootName(''); setAddingRoot(false); }
              }}
              placeholder="New category name"
              className="flex-1 text-sm bg-white border border-blue-300 rounded px-2 py-0.5 outline-none"
            />
            <button onClick={commitRoot} className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button onClick={() => { setRootName(''); setAddingRoot(false); }} className="p-1 text-slate-400 hover:bg-slate-100 rounded cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {roots.length === 0 && !addingRoot && (
          <p className="text-xs text-slate-400 px-2 py-3 leading-relaxed">
            No categories yet. Create one to start organizing your notes.
          </p>
        )}
      </div>
    </div>
  );
}
