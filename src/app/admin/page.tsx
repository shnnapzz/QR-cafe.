// src/app/admin/page.tsx
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import AdminDashboardClient from './AdminDashboardClient';

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login');

  const where = session.role === 'ADMIN' ? {} : { ownerId: session.userId };
  const places = await db.place.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      _count: { select: { menuItems: true, reviews: { where: { isVisible: true } } } },
    },
  });

  return (
    <AdminDashboardClient
      places={places}
      session={{ email: session.email, role: session.role }}
    />
  );
}
