import { NextResponse } from 'next/server';
import { getEntries, addEntry, type Entry } from '@/lib/db';
import { isAuthenticated } from '@/lib/auth';

export async function GET() {
  if (!isAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const entries = await getEntries();
    return NextResponse.json({ entries });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to load' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { date, kilometers, note } = body;

    if (
      typeof date !== 'string' ||
      typeof kilometers !== 'number' ||
      kilometers < 0
    ) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }

    // Check for duplicate
    const existing = await getEntries();
    if (existing.some((e) => e.date === date)) {
      return NextResponse.json(
        { error: 'Eintrag für dieses Datum existiert bereits' },
        { status: 409 }
      );
    }

    const entry: Entry = {
      id: Date.now().toString(),
      date,
      kilometers,
      note: typeof note === 'string' ? note.trim() : '',
    };

    const entries = await addEntry(entry);
    return NextResponse.json({ entries });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to save' }, { status: 500 });
  }
}
