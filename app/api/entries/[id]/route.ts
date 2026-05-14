import { NextResponse } from 'next/server';
import { deleteEntry } from '@/lib/db';
import { isAuthenticated } from '@/lib/auth';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!isAuthenticated()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const entries = await deleteEntry(params.id);
    return NextResponse.json({ entries });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 });
  }
}
