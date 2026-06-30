'use client';

// src/app/place/[slug]/PlaceClient.tsx

import { useState, useEffect } from 'react';
import styles from './place.module.css';

type Tab = 'home' | 'menu' | 'promos' | 'bonus' | 'reviews';

interface MenuItem {
  id: string; name: string; description: string | null;
  price: string; imageUrl: string | null; isAvailable: boolean;
}
interface Category { id: string; name: string; items: MenuItem[]; }
interface Promotion {
  id: string; title: string; description: string | null;
  imageUrl: string | null; activeTo: string | null;
}
interface Review {
  id: string; name: string | null; rating: number;
  text: string | null; createdAt: string;
}
interface Place {
  id: string; name: string; slug: string;
  description: string | null; address: string | null;
  workingHours: string | null; logoUrl: string | null;
  coverUrl: string | null; primaryColor: string;
  avgRating: number | null; reviewCount: number;
  categories: Category[]; promotions: Promotion[];
  reviews: Review[];
}

interface Props { place: Place }

export default function PlaceClient({ place }: Props) {
  const [tab,          setTab]          = useState<Tab>('home');
  const [activeCategory, setActiveCategory] = useState<string | null>(
    place.categories[0]?.id ?? null
  );
  const [reviews,      setReviews]      = useState<Review[]>(place.reviews);
  const [reviewForm,   setReviewForm]   = useState({ name: '', text: '', rating: 5 });
  const [reviewSent,   setReviewSent]   = useState(false);
  const [reviewError,  setReviewError]  = useState('');
  const [installing,   setInstalling]   = useState(false);
  const [deferredPrompt, setDP]         = useState<any>(null);
  const [isIOS,        setIsIOS]        = useState(false);
  const [showInstall,  setShowInstall]  = useState(false);

  const brand = place.primaryColor || '#2d6478';

  // PWA install prompt
  useEffect(() => {
    setIsIOS(/iphone|ipad|ipod/i.test(navigator.userAgent));
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      setDP(e);
    });
  }, []);

  const handleInstall = async () => {
    if (isIOS) { setShowInstall(true); return; }
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDP(null);
    }
    // Track
    fetch(`/api/places/${place.slug}/track`, { method: 'POST', body: JSON.stringify({ type: 'install_click' }) }).catch(() => {});
  };

  const submitReview = async () => {
    if (!reviewForm.rating) return;
    setReviewError('');
    try {
      const res = await fetch(`/api/places/${place.slug}/reviews`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(reviewForm),
      });
      const data = await res.json();
      if (!res.ok) { setReviewError(data.error); return; }
      setReviews(prev => [data.review, ...prev]);
      setReviewSent(true);
      setReviewForm({ name: '', text: '', rating: 5 });
    } catch {
      setReviewError('Не удалось отправить отзыв. Проверьте соединение.');
    }
  };

  return (
    <div className={styles.app} style={{ '--brand': brand } as any}>

      {/* Cover */}
      {place.coverUrl && (
        <div className={styles.cover}>
          <img src={place.coverUrl} alt={place.name} />
          <div className={styles.coverOverlay} />
        </div>
      )}

      {/* Header */}
      <div className={styles.header}>
        {place.logoUrl && <img src={place.logoUrl} alt="Логотип" className={styles.logo} />}
        <h1 className={styles.placeName}>{place.name}</h1>
        {place.description && <p className={styles.placeDesc}>{place.description}</p>}
        <div className={styles.placeMeta}>
          {place.address     && <span>📍 {place.address}</span>}
          {place.workingHours && <span>🕐 {place.workingHours}</span>}
          {place.avgRating   && (
            <span>⭐ {place.avgRating.toFixed(1)} ({place.reviewCount} отзывов)</span>
          )}
        </div>
      </div>

      {/* Nav tabs */}
      <div className={styles.tabs}>
        {([
          ['home',    '🏠', 'Главная'],
          ['menu',    '📋', 'Меню'],
          ['promos',  '🎁', 'Акции'],
          ['bonus',   '⭐', 'Бонусы'],
          ['reviews', '💬', 'Отзывы'],
        ] as [Tab, string, string][]).map(([t, icon, label]) => (
          <button
            key={t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
            onClick={() => setTab(t)}
          >
            <span>{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className={styles.content}>

        {/* HOME TAB */}
        {tab === 'home' && (
          <div className={styles.homeTab}>
            <div className={styles.homeButtons}>
              <button className={styles.bigBtn} style={{ background: brand }} onClick={() => setTab('menu')}>
                📋 Меню
              </button>
              <button className={styles.bigBtn} style={{ background: brand }} onClick={() => setTab('promos')}>
                🎁 Акции
              </button>
              <button className={styles.bigBtn} style={{ background: brand }} onClick={() => setTab('bonus')}>
                ⭐ Бонусы
              </button>
              <button className={styles.bigBtn} style={{ background: brand }} onClick={() => setTab('reviews')}>
                💬 Отзывы
              </button>
            </div>

            {/* Install button */}
            <button className={styles.installBtn} onClick={handleInstall}>
              📲 Добавить на экран телефона
            </button>

            {/* iOS install instruction */}
            {showInstall && isIOS && (
              <div className={styles.iosInstruct}>
                <button className={styles.iosClose} onClick={() => setShowInstall(false)}>✕</button>
                <p className={styles.iosTitle}>Как добавить на экран</p>
                <ol className={styles.iosList}>
                  <li>Нажмите кнопку <strong>«Поделиться»</strong> в браузере (иконка со стрелкой вверх)</li>
                  <li>Прокрутите вниз и выберите <strong>«На экран «Домой»»</strong></li>
                  <li>Нажмите <strong>«Добавить»</strong></li>
                </ol>
                <p className={styles.iosHint}>После этого иконка кафе появится на вашем рабочем столе</p>
              </div>
            )}
          </div>
        )}

        {/* MENU TAB */}
        {tab === 'menu' && (
          <div className={styles.menuTab}>
            {/* Category pills */}
            {place.categories.length > 1 && (
              <div className={styles.catBar}>
                {place.categories.map(cat => (
                  <button
                    key={cat.id}
                    className={`${styles.catPill} ${activeCategory === cat.id ? styles.catPillActive : ''}`}
                    style={activeCategory === cat.id ? { background: brand, borderColor: brand } : {}}
                    onClick={() => setActiveCategory(cat.id)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}

            {place.categories
              .filter(cat => !activeCategory || cat.id === activeCategory)
              .map(cat => (
                <div key={cat.id} className={styles.catSection}>
                  <h2 className={styles.catTitle}>{cat.name}</h2>
                  <div className={styles.itemsList}>
                    {cat.items.map(item => (
                      <div key={item.id} className={`${styles.menuItem} ${!item.isAvailable ? styles.menuItemUnavail : ''}`}>
                        {item.imageUrl && (
                          <img src={item.imageUrl} alt={item.name} className={styles.itemImg} loading="lazy" />
                        )}
                        <div className={styles.itemInfo}>
                          <p className={styles.itemName}>{item.name}</p>
                          {item.description && <p className={styles.itemDesc}>{item.description}</p>}
                          <div className={styles.itemBottom}>
                            <span className={styles.itemPrice}>{item.price} ₽</span>
                            {!item.isAvailable && <span className={styles.unavailTag}>Нет в наличии</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {/* PROMOS TAB */}
        {tab === 'promos' && (
          <div className={styles.promoTab}>
            {place.promotions.length === 0 ? (
              <p className={styles.empty}>Акций пока нет</p>
            ) : (
              place.promotions.map(promo => (
                <div key={promo.id} className={styles.promoCard}>
                  {promo.imageUrl && <img src={promo.imageUrl} alt={promo.title} className={styles.promoImg} loading="lazy" />}
                  <div className={styles.promoBody}>
                    <p className={styles.promoTitle}>{promo.title}</p>
                    {promo.description && <p className={styles.promoDesc}>{promo.description}</p>}
                    {promo.activeTo && (
                      <p className={styles.promoDate}>
                        До {new Date(promo.activeTo).toLocaleDateString('ru-RU', { day:'numeric', month:'long' })}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* BONUS TAB */}
        {tab === 'bonus' && (
          <div className={styles.bonusTab}>
            <div className={styles.bonusCard} style={{ borderColor: brand }}>
              <p className={styles.bonusIcon}>⭐</p>
              <p className={styles.bonusTitle}>Бонусная программа</p>
              <p className={styles.bonusText}>Покажите этот экран на кассе при каждом визите. Накапливайте баллы и получайте угощения!</p>
              <div className={styles.bonusScreen}>
                <p className={styles.bonusScreenText}>Покажите на кассе</p>
                <p className={styles.bonusPlaceName}>{place.name}</p>
                <p className={styles.bonusDate}>{new Date().toLocaleDateString('ru-RU')}</p>
              </div>
            </div>
            <p className={styles.bonusHint}>Сотрудник отметит ваш визит в системе</p>
          </div>
        )}

        {/* REVIEWS TAB */}
        {tab === 'reviews' && (
          <div className={styles.reviewTab}>
            {/* Review form */}
            {!reviewSent ? (
              <div className={styles.reviewForm}>
                <p className={styles.reviewFormTitle}>Оставить отзыв</p>

                {/* Star rating */}
                <div className={styles.starRow}>
                  {[1,2,3,4,5].map(n => (
                    <button
                      key={n}
                      className={`${styles.star} ${reviewForm.rating >= n ? styles.starFill : ''}`}
                      onClick={() => setReviewForm(f => ({ ...f, rating: n }))}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <input
                  className={styles.reviewInput}
                  placeholder="Ваше имя (необязательно)"
                  value={reviewForm.name}
                  onChange={e => setReviewForm(f => ({ ...f, name: e.target.value }))}
                />
                <textarea
                  className={styles.reviewTextarea}
                  placeholder="Напишите ваш отзыв..."
                  rows={3}
                  value={reviewForm.text}
                  onChange={e => setReviewForm(f => ({ ...f, text: e.target.value }))}
                />
                {reviewError && <p className={styles.reviewError}>{reviewError}</p>}
                <button
                  className={styles.reviewSubmit}
                  style={{ background: brand }}
                  onClick={submitReview}
                >
                  Отправить отзыв
                </button>
              </div>
            ) : (
              <div className={styles.reviewThanks}>
                <p>✓</p>
                <p>Спасибо за отзыв!</p>
              </div>
            )}

            {/* Reviews list */}
            <div className={styles.reviewsList}>
              {reviews.length === 0 && <p className={styles.empty}>Отзывов пока нет. Будьте первым!</p>}
              {reviews.map(rv => (
                <div key={rv.id} className={styles.reviewCard}>
                  <div className={styles.reviewHead}>
                    <span className={styles.reviewName}>{rv.name || 'Гость'}</span>
                    <span className={styles.reviewStars}>{'★'.repeat(rv.rating)}{'☆'.repeat(5 - rv.rating)}</span>
                    <span className={styles.reviewDate}>
                      {new Date(rv.createdAt).toLocaleDateString('ru-RU', { day:'numeric', month:'short' })}
                    </span>
                  </div>
                  {rv.text && <p className={styles.reviewText}>{rv.text}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
