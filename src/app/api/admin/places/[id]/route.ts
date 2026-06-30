// src/app/api/admin/places/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { requireAuth } from '@/lib/auth';

async function getAuthorizedPlace(id: string, userId: string, role: string) {
  const place = await db.place.findUnique({ where: { id } });
  if (!place) return null;
  if (role === 'OWNER' && place.ownerId !== userId) return null;
  return place;
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAuth().catch(() => null);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const place = await getAuthorizedPlace(params.id, session.userId, session.role);
  if (!place) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const body = await req.json();
  const updated = await db.place.update({
    where: { id: params.id },
    data: {
      name:         body.name,
      description:  body.description,
      address:      body.address,
      workingHours: body.workingHours,
      primaryColor: body.primaryColor,
      logoUrl:      body.logoUrl,
      coverUrl:     body.coverUrl,
      isActive:     body.isActive,
    },
  });
  return NextResponse.json({ place: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireAuth().catch(() => null);
  if (!session || session.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  await db.place.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
