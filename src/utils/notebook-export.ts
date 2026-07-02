/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Data portability (Export / Import) for the Notebook feature.
 * - Export full DB, single category, or single note to JSON (lossless).
 * - Export single note to a .md file.
 * - Import a JSON backup (upsert; id-collision aware).
 * Runs entirely offline using Blob + object URLs (no network).
 */

import { NotebookCategory, NotebookNote } from '../types';
import {
  getAllCategories,
  getAllNotes,
  getNotesByCategory,
  bulkPutCategories,
  bulkPutNotes,
} from './notebook-db';

const EXPORT_VERSION = 1;

interface NotebookExport {
  app: 'audit-ly-notebook';
  version: number;
  exportedAt: string;
  scope: 'full' | 'category' | 'note';
  categories: NotebookCategory[];
  notes: NotebookNote[];
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(name: string): string {
  return (name || 'untitled').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);
}

// ----------------------------------------------------------------- Exporting

export async function exportFullJson(): Promise<void> {
  const [categories, notes] = await Promise.all([getAllCategories(), getAllNotes()]);
  const payload: NotebookExport = {
    app: 'audit-ly-notebook',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    scope: 'full',
    categories,
    notes,
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `notebook-backup-${Date.now()}.json`
  );
}

export async function exportCategoryJson(categoryId: string, categoryName: string): Promise<void> {
  const allCats = await getAllCategories();
  const allNotes = await getAllNotes();

  // Collect this category + all descendants.
  const keep = new Set<string>([categoryId]);
  let changed = true;
  while (changed) {
    changed = false;
    allCats.forEach(c => {
      if (c.parentId && keep.has(c.parentId) && !keep.has(c.id)) {
        keep.add(c.id);
        changed = true;
      }
    });
  }
  const categories = allCats.filter(c => keep.has(c.id));
  const notes = allNotes.filter(n => n.categoryId && keep.has(n.categoryId));

  const payload: NotebookExport = {
    app: 'audit-ly-notebook',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    scope: 'category',
    categories,
    notes,
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `notebook-${sanitizeFilename(categoryName)}-${Date.now()}.json`
  );
}

export async function exportNoteJson(note: NotebookNote): Promise<void> {
  const payload: NotebookExport = {
    app: 'audit-ly-notebook',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    scope: 'note',
    categories: [],
    notes: [note],
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `note-${sanitizeFilename(note.title)}-${Date.now()}.json`
  );
}

export function exportNoteMarkdown(note: NotebookNote): void {
  const md = `# ${note.title}\n\n${note.content}\n`;
  triggerDownload(
    new Blob([md], { type: 'text/markdown' }),
    `${sanitizeFilename(note.title)}.md`
  );
}

// ----------------------------------------------------------------- Importing

/**
 * Parse + import a JSON backup. Upserts categories and notes by id.
 * Returns counts of imported items. Throws on invalid payloads.
 */
export async function importJson(file: File): Promise<{ categories: number; notes: number }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<NotebookExport>;

  if (!parsed || parsed.app !== 'audit-ly-notebook' || !Array.isArray(parsed.categories) || !Array.isArray(parsed.notes)) {
    throw new Error('Invalid notebook backup file.');
  }

  await bulkPutCategories(parsed.categories as NotebookCategory[]);
  await bulkPutNotes(parsed.notes as NotebookNote[]);

  return {
    categories: (parsed.categories as NotebookCategory[]).length,
    notes: (parsed.notes as NotebookNote[]).length,
  };
}
