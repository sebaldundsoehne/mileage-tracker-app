import { NextResponse } from 'next/server';
import { setEntries, getEntries, type Entry } from '@/lib/db';
import { isAuthenticated } from '@/lib/auth';

export async function POST(request: Request) {
  if (!isAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const incoming = body.entries;

    if (!Array.isArray(incoming)) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // Validate and normalize
    const valid: Entry[] = incoming
      .filter(
        (e: any) =>
          e &&
          typeof e.date === 'string' &&
          typeof e.kilometers === 'number' &&
          e.kilometers >= 0
      )
      .map((e: any) => ({
        id: e.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        date: e.date,
        kilometers: e.kilometers,
        note: typeof e.note === 'string' ? e.note : '',
      }));

    // Deduplicate by date (last wins)
    const byDate = new Map<string, Entry>();
    for (const entry of valid) {
      byDate.set(entry.date, entry);
    }
    const deduped = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );

    await setEntries(deduped);
    return NextResponse.json({ entries: deduped });
  } catch (e) {
    return NextResponse.json({ error: 'Bulk save failed' }, { status: 500 });
  }
}
