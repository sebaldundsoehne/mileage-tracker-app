import { kv } from '@vercel/kv';

export interface Entry {
  id: string;
  date: string; // ISO yyyy-mm-dd
  kilometers: number;
  note: string;
}

const KEY = 'mileage-entries';

export async function getEntries(): Promise<Entry[]> {
  const data = await kv.get<Entry[]>(KEY);
  return data ?? [];
}

export async function setEntries(entries: Entry[]): Promise<void> {
  await kv.set(KEY, entries);
}

export async function addEntry(entry: Entry): Promise<Entry[]> {
  const entries = await getEntries();
  const updated = [...entries, entry].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  await setEntries(updated);
  return updated;
}

export async function deleteEntry(id: string): Promise<Entry[]> {
  const entries = await getEntries();
  const updated = entries.filter((e) => e.id !== id);
  await setEntries(updated);
  return updated;
}
