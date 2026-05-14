import { NextResponse } from 'next/server';

const COOKIE_NAME = 'km_auth';

export async function POST(request: Request) {
  try {
    const { password } = await request.json();
    const expected = process.env.APP_PASSWORD;

    if (!expected) {
      return NextResponse.json(
        { error: 'APP_PASSWORD nicht konfiguriert' },
        { status: 500 }
      );
    }

    if (password !== expected) {
      return NextResponse.json(
        { error: 'Falsches Passwort' },
        { status: 401 }
      );
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: COOKIE_NAME,
      value: password,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      path: '/',
    });
    return response;
  } catch (e) {
    return NextResponse.json({ error: 'Ungültige Anfrage' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(COOKIE_NAME);
  return response;
}
