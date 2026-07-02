/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Offline-first IndexedDB layer for the Notebook feature.
 * Pure promise wrapper (no external dependency). All read/write/search
 * operations execute locally and require no network connection.
 */

import { NotebookCategory, NotebookNote, NotebookNoteStatus } from '../types';

const DB_NAME = 'notebook-db';
const DB_VERSION = 1;
const STORE_CATEGORIES = 'categories';
const STORE_NOTES = 'notes';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
        const store = db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
        store.createIndex('parentId', 'parentId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        const store = db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
        store.createIndex('categoryId', 'categoryId', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META); // key/value, key passed explicitly
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    db =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = fn(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      })
  );
}

function countWords(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

export function deriveStatus(progress: number, current: NotebookNoteStatus): NotebookNoteStatus {
  if (progress >= 99) return 'completed';
  if (progress > 0) return 'in-progress';
  return current === 'completed' ? 'completed' : 'unread';
}

// ---------------------------------------------------------------- Categories

export async function getAllCategories(): Promise<NotebookCategory[]> {
  const all = await tx<NotebookCategory[]>(STORE_CATEGORIES, 'readonly', s => s.getAll());
  return (all || []).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export async function addCategory(name: string, parentId: string | null): Promise<NotebookCategory> {
  const siblings = await getAllCategories();
  const now = new Date().toISOString();
  const category: NotebookCategory = {
    id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim() || 'Untitled Category',
    parentId,
    order: siblings.filter(c => c.parentId === parentId).length,
    createdAt: now,
    updatedAt: now,
  };
  await tx(STORE_CATEGORIES, 'readwrite', s => s.add(category));
  return category;
}

export async function updateCategory(id: string, patch: Partial<NotebookCategory>): Promise<void> {
  const existing = await tx<NotebookCategory>(STORE_CATEGORIES, 'readonly', s => s.get(id));
  if (!existing) return;
  const updated: NotebookCategory = { ...existing, ...patch, id: existing.id, updatedAt: new Date().toISOString() };
  await tx(STORE_CATEGORIES, 'readwrite', s => s.put(updated));
}

/** Recursively delete a category, all descendant categories and their notes. */
export async function deleteCategoryRecursive(id: string): Promise<void> {
  const allCats = await getAllCategories();
  const allNotes = await getAllNotes();

  const toDeleteCat = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    toDeleteCat.add(cur);
    allCats.filter(c => c.parentId === cur).forEach(c => stack.push(c.id));
  }

  const notesToDelete = allNotes.filter(n => n.categoryId && toDeleteCat.has(n.categoryId));

  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction([STORE_CATEGORIES, STORE_NOTES], 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    const catStore = transaction.objectStore(STORE_CATEGORIES);
    const noteStore = transaction.objectStore(STORE_NOTES);
    toDeleteCat.forEach(cid => catStore.delete(cid));
    notesToDelete.forEach(n => noteStore.delete(n.id));
  });
}

// --------------------------------------------------------------------- Notes

export async function getAllNotes(): Promise<NotebookNote[]> {
  const all = await tx<NotebookNote[]>(STORE_NOTES, 'readonly', s => s.getAll());
  return all || [];
}

export async function getNotesByCategory(categoryId: string | null): Promise<NotebookNote[]> {
  const all = await getAllNotes();
  return all.filter(n => n.categoryId === categoryId);
}

export async function addNote(
  title: string,
  content: string,
  categoryId: string | null
): Promise<NotebookNote> {
  const now = new Date().toISOString();
  const note: NotebookNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: title.trim() || 'Untitled Note',
    content,
    categoryId,
    createdAt: now,
    updatedAt: now,
    lastAccessedAt: now,
    readProgress: 0,
    status: 'unread',
    wordCount: countWords(content),
  };
  await tx(STORE_NOTES, 'readwrite', s => s.add(note));
  return note;
}

export async function getNote(id: string): Promise<NotebookNote | undefined> {
  return tx<NotebookNote | undefined>(STORE_NOTES, 'readonly', s => s.get(id));
}

export async function updateNote(id: string, patch: Partial<NotebookNote>): Promise<void> {
  const existing = await getNote(id);
  if (!existing) return;
  const merged: NotebookNote = { ...existing, ...patch, id: existing.id };

  if (patch.content !== undefined) {
    merged.wordCount = countWords(patch.content);
    merged.updatedAt = new Date().toISOString();
  }
  if (patch.readProgress !== undefined) {
    merged.status = deriveStatus(patch.readProgress, merged.status);
  }

  await tx(STORE_NOTES, 'readwrite', s => s.put(merged));
}

export async function touchNote(id: string): Promise<void> {
  await updateNote(id, { lastAccessedAt: new Date().toISOString() });
}

export async function deleteNote(id: string): Promise<void> {
  await tx(STORE_NOTES, 'readwrite', s => s.delete(id));
}

// ---------------------------------------------------------------------- Meta

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return tx<T | undefined>(STORE_META, 'readonly', s => s.get(key));
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  await tx(STORE_META, 'readwrite', s => s.put(value as unknown as any, key));
}

// -------------------------------------------------------------------- Search

/** Full-text scan over note titles + bodies. Runs locally, offline. */
export async function searchNotes(query: string): Promise<NotebookNote[]> {
  const q = query.trim().toLowerCase();
  const all = await getAllNotes();
  if (!q) return all;
  return all.filter(
    n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
  );
}

// --------------------------------------------------------- Bulk (portability)

export async function bulkPutCategories(items: NotebookCategory[]): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(STORE_CATEGORIES, 'readwrite');
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    const store = t.objectStore(STORE_CATEGORIES);
    items.forEach(i => store.put(i));
  });
}

export async function bulkPutNotes(items: NotebookNote[]): Promise<void> {
  const db = await openDB();
  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(STORE_NOTES, 'readwrite');
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
    const store = t.objectStore(STORE_NOTES);
    items.forEach(i => store.put(i));
  });
}
