'use client';
// src/app/admin/AdminDashboardClient.tsx

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';

interface Place {
  id: string; name: string; slug: string;
  isActive: boolean; primaryColor: string;
  _count: { menuItems: number; reviews: number };
}

interface Props {
  places:  Place[];
  session: { email: string; role: string };
}

export default function AdminDashboardClient({ places: initial, session }: Props) {
  const router  = useRouter();
  const [places, setPlaces] = useState(initial);
  const [newName, setNewName] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState('');

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const createPlace = async () => {
    if (!newName || !newSlug) return;
    setCreating(true);
    setError('');
    const res  = await fetch('/api/admin/places', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name: newName, slug: newSlug }),
    });
    const data = await res.json();
    setCreating(false);
    if (!res.ok) { setError(data.error); return; }
    setPlaces(prev => [data.place, ...prev]);
    setNewName(''); setNewSlug(''); setShowCreate(false);
  };

  const downloadQR = (placeId: string, slug: string) => {
    const a = document.createElement('a');
    a.href = `/api/admin/places/${placeId}/qr`;
    a.download = `qr-${slug}.png`;
    a.click();
  };

  return (
    <div className={styles.adminApp}>
      {/* Top bar */}
      <div className={styles.adminTopbar}>
        <span className={styles.adminLogo}>⚡ QR Cafe Admin</span>
        <div className={styles.adminTopRight}>
          <span className={styles.adminEmail}>{session.email}</span>
          <button className={styles.logoutBtn} onClick={logout}>Выйти</button>
        </div>
      </div>

      <div className={styles.adminContent}>
        <div className={styles.pageHeader}>
          <h1 className={styles.pageTitle}>Заведения</h1>
          {session.role === 'ADMIN' && (
            <button className={styles.primaryBtn} onClick={() => setShowCreate(true)}>
              + Добавить
            </button>
          )}
        </div>

        {/* Create form */}
        {showCreate && (
          <div className={styles.createForm}>
            <h3>Новое заведение</h3>
            <div className={styles.field}><label>Название</label>
              <input value={newName} onChange={e => {
                setNewName(e.target.value);
                setNewSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'));
              }} placeholder="Кофейня Берег" />
            </div>
            <div className={styles.field}><label>URL (slug)</label>
              <input value={newSlug} onChange={e => setNewSlug(e.target.value)} placeholder="bereg" />
              <span className={styles.fieldHint}>/place/{newSlug}</span>
            </div>
            {error && <p className={styles.error}>{error}</p>}
            <div className={styles.formActions}>
              <button className={styles.primaryBtn} onClick={createPlace} disabled={creating}>
                {creating ? 'Создаём…' : 'Создать'}
              </button>
              <button className={styles.ghostBtn} onClick={() => setShowCreate(false)}>Отмена</button>
            </div>
          </div>
        )}

        {/* Places list */}
        {places.length === 0 ? (
          <p className={styles.emptyState}>Нет заведений. Создайте первое.</p>
        ) : (
          <div className={styles.placesList}>
            {places.map(place => (
              <div key={place.id} className={styles.placeCard}>
                <div className={styles.placeCardLeft}>
                  <div className={styles.placeColorDot} style={{ background: place.primaryColor }} />
                  <div>
                    <p className={styles.placeName}>{place.name}</p>
                    <p className={styles.placeSlug}>/place/{place.slug}</p>
                    <p className={styles.placeMeta}>
                      {place._count.menuItems} позиций · {place._count.reviews} отзывов
                      {!place.isActive && <span className={styles.inactiveTag}> · Неактивно</span>}
                    </p>
                  </div>
                </div>
                <div className={styles.placeCardActions}>
                  <a
                    href={`/place/${place.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.iconBtn}
                    title="Открыть страницу"
                  >👁</a>
                  <button
                    className={styles.iconBtn}
                    onClick={() => downloadQR(place.id, place.slug)}
                    title="Скачать QR"
                  >📲</button>
                  <a
                    href={`/admin/places/${place.id}`}
                    className={styles.iconBtn}
                    title="Редактировать"
                  >✏️</a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
