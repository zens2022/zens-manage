export type AssetCategory = 'cash' | 'investment' | 'other' | 'none';

export interface AssetItem {
  id: string;
  name: string;
  value: number;
  category?: AssetCategory;
}

export interface PeriodNote {
  text: string;
  amount: number;
}

export interface AssetRecord {
  id: string;
  date: string; // YYYY-MM-DD
  items: AssetItem[];
  total: number;
  notes?: PeriodNote[];
  createdAt: string;
  updatedAt: string;
}

export interface ZensAppData {
  schemaVersion: number;
  lastModified: string;
  deviceId: string;
  assets: AssetRecord[];
  settings?: {
    currency?: string;
    autoSyncDebounceMs?: number;
  };
}

export type SyncStatus = 'synced' | 'pending' | 'syncing' | 'offline' | 'error';

export interface UserProfile {
  id?: string;
  email: string;
  name: string;
  picture: string;
}

export const ASSET_CATEGORIES: { id: AssetCategory; label: string; icon: string; color: string }[] = [
  { id: 'cash', label: 'Cash', icon: 'account_balance', color: '#1976d2' },
  { id: 'investment', label: 'Investment', icon: 'trending_up', color: '#388e3c' },
  { id: 'other', label: 'Other', icon: 'category', color: '#f57c00' },
  { id: 'none', label: 'Uncategorized', icon: 'help_outline', color: '#757575' }
];

export function getCategoryLabel(category?: AssetCategory): string {
  switch (category) {
    case 'cash': return 'Cash';
    case 'investment': return 'Investment';
    case 'other': return 'Other';
    default: return 'Uncategorized';
  }
}

/**
 * Normalize legacy string[] notes or partial objects into PeriodNote[] (defaulting missing amount to 0).
 */
export function normalizePeriodNotes(raw: unknown): PeriodNote[] {
  if (!Array.isArray(raw)) return [];
  const result: PeriodNote[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      const text = entry.trim();
      if (text.length > 0) {
        result.push({ text, amount: 0 });
      }
    } else if (entry && typeof entry === 'object') {
      const obj = entry as { text?: unknown; amount?: unknown };
      const text = typeof obj.text === 'string' ? obj.text.trim() : '';
      if (text.length > 0) {
        const parsed = Number(obj.amount);
        result.push({ text, amount: Number.isFinite(parsed) ? parsed : 0 });
      }
    }
  }
  return result;
}

export function calculateNotesSubtotal(notes?: PeriodNote[]): number {
  if (!notes || notes.length === 0) return 0;
  return notes.reduce((sum, note) => sum + (Number(note.amount) || 0), 0);
}

export function formatSignedAmount(amount: number): string {
  const num = Number(amount) || 0;
  const sign = num > 0 ? '+' : '';
  return `NT$ ${sign}${num.toLocaleString()}`;
}
