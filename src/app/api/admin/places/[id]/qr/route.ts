// src/app/api/admin/places/[id]/qr/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';
import QRCode from 'qrcode';

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAuth().catch(() => null);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const place = await db.place.findUnique({ where: { id: params.id } });
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const url = `${process.env.NEXT_PUBLIC_APP_URL}/place/${place.slug}`;

  // Generate QR as PNG buffer
  const buffer = await QRCode.toBuffer(url, {
    type:          'png',
    width:         400,
    margin:        2,
    color: {
      dark:  '#000000',
      light: '#ffffff',
    },
  });

  // Track QR scan event (when someone uses the QR URL, not when admin downloads)
  // QR scan is tracked separately via /api/places/:slug endpoint

  return new NextResponse(buffer, {
    headers: {
      'Content-Type':        'image/png',
      'Content-Disposition': `attachment; filename="qr-${place.slug}.png"`,
      'Cache-Control':       'no-store',
    },
  });
}
