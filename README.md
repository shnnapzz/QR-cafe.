# QR Cafe Platform

QR-платформа для кафе, столовых и городских заведений.  
Открывается по QR-коду, работает как PWA, не требует App Store.

---

## Быстрый старт (локально)

```bash
# 1. Скопируй переменные окружения
cp .env.example .env.local

# 2. Отредактируй .env.local — вставь DATABASE_URL и JWT_SECRET

# 3. Установи зависимости
npm install

# 4. Создай таблицы и заполни тестовыми данными
npm run db:push
npm run db:seed

# 5. Запусти
npm run dev
# → http://localhost:3000
```

**Тестовое заведение:** http://localhost:3000/place/bereg  
**Админка:** http://localhost:3000/admin  
**Логин:** admin@qrcafe.local / admin123

---

## Деплой — Вариант 1: Vercel + Supabase (быстро)

### 1. База данных (Supabase)
1. Создай проект на supabase.com
2. Скопируй `DATABASE_URL` из Settings → Database → Connection string (Transaction mode)

### 2. Деплой на Vercel
```bash
npm i -g vercel
vercel
```

Добавь переменные в Vercel Dashboard:
| Переменная | Значение |
|---|---|
| `DATABASE_URL` | из Supabase |
| `JWT_SECRET` | любая строка 32+ символа |
| `NEXT_PUBLIC_APP_URL` | https://your-project.vercel.app |

### 3. Миграции и seed
```bash
# Один раз после деплоя
DATABASE_URL=... npx prisma db push
DATABASE_URL=... npm run db:seed
```

---

## Деплой — Вариант 2: VPS с Docker

### Требования
- Ubuntu 22.04
- Docker + Docker Compose
- Домен (A-запись → IP сервера)

### Установка

```bash
# На сервере
git clone <repo> /opt/qrcafe
cd /opt/qrcafe

# Переменные окружения
cp .env.example .env
nano .env
# Заполни DB_PASSWORD, JWT_SECRET, APP_URL

# Запуск
docker compose up -d

# Получить SSL сертификат
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d yourdomain.ru

# Перезапуск с HTTPS
docker compose restart nginx
```

### Обновление
```bash
git pull
docker compose build app
docker compose up -d
```

---

## Структура проекта

```
qr-cafe/
├── prisma/
│   ├── schema.prisma    # схема БД
│   └── seed.ts          # тестовые данные
├── src/
│   ├── app/
│   │   ├── place/[slug]/  # публичная страница заведения
│   │   ├── admin/         # панель управления
│   │   └── api/           # REST API
│   └── lib/
│       ├── auth.ts        # JWT авторизация
│       └── db.ts          # Prisma клиент
├── public/
│   ├── manifest.json    # PWA манифест
│   └── sw.js            # Service Worker
└── docker-compose.yml
```

---

## API эндпоинты

### Публичные
| Метод | URL | Описание |
|---|---|---|
| GET | /api/places/:slug | Данные заведения |
| GET | /api/places/:slug/menu | Меню с категориями |
| GET | /api/places/:slug/reviews | Отзывы |
| POST | /api/places/:slug/reviews | Оставить отзыв |

### Админские (требуют auth_token cookie)
| Метод | URL | Описание |
|---|---|---|
| POST | /api/admin/auth/login | Вход |
| GET | /api/admin/places | Список заведений |
| POST | /api/admin/places | Создать заведение |
| PUT | /api/admin/places/:id | Обновить заведение |
| DELETE | /api/admin/places/:id | Удалить заведение |
| GET | /api/admin/places/:id/stats | Статистика |
| GET | /api/admin/places/:id/qr | Скачать QR PNG |

---

## Переменные окружения

| Переменная | Описание | Обязательна |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `JWT_SECRET` | Секрет для токенов (32+ символа) | ✅ |
| `NEXT_PUBLIC_APP_URL` | URL приложения без слеша | ✅ |
| `STORAGE_TYPE` | `local` или `s3` | нет |

---

## QR коды

QR генерируется автоматически для каждого заведения.  
Скачать PNG: кнопка 📲 в списке заведений в админке.  
URL в QR: `https://yourdomain.ru/place/{slug}`

При сканировании трекается событие `qr_scan` в статистике.
