# فایل‌هایی که نباید در GitHub قرار بگیرند

این فایل‌ها توسط `.gitignore` ریشه پروژه نادیده گرفته می‌شوند و هرگز نباید commit شوند.

## ۱. اطلاعات محرمانه (مهم‌ترین!)

| فایل | دلیل |
|------|------|
| `.env` | شامل `DATABASE_URL` و رمز عبور دیتابیس است |
| `.env.local` | تنظیمات محلی |
| `.env.*.local` | تنظیمات محلی سایر محیط‌ها |

> ⚠️ اگر این فایل‌ها push شوند، هر کسی که به ریپو دسترسی دارد رمز دیتابیس را می‌بیند.
> برای نمونه، یک فایل `.env.example` بدون مقادیر واقعی commit کنید.

## ۲. وابستگی‌ها

| مسیر | دلیل |
|------|------|
| `node_modules/` | با `npm install` بازسازی می‌شود؛ حجم بسیار زیاد |

## ۳. خروجی‌های Build

| مسیر | دلیل |
|------|------|
| `server/dist/` | خروجی `tsc` سرور — قابل تولید مجدد با `npm run build` |
| `client/dist/` | خروجی build فرانت — قابل تولید مجدد با `npm run build:client` |
| `*.tsbuildinfo` | کش incremental کامپایلر TypeScript |

## ۴. لاگ‌ها

| فایل | دلیل |
|------|------|
| `server/dev.log` | لاگ اجرای dev سرور |
| `server/server.log` | لاگ سرور |
| `*.log` | همه‌ی فایل‌های لاگ به‌صورت کلی |

## ۵. سیستم‌عامل و ادیتور

| مسیر | دلیل |
|------|------|
| `.DS_Store` | فایل سیستمی macOS |
| `Thumbs.db` | فایل سیستمی Windows |
| `.vscode/` | تنظیمات شخصی VS Code |
| `.idea/` | تنظیمات شخصی JetBrains |

## ۶. موارد اختیاری (در حال حاضر commit می‌شوند)

| مسیر | توضیح |
|------|-------|
| `server/src/generated/prisma/` | کلاینت تولیدشده‌ی Prisma — قابل بازسازی با `npx prisma generate`. اگر ignore شود باید در postinstall یا README یادآوری شود |
| `.opencode/` ، `.agents/` | تنظیمات ابزار opencode — اگر تیمی نیستند می‌توانید ignore کنید |
| `skills-lock.json` | قفل اسکیل‌های opencode |

## چک‌لیست قبل از اولین Push

```bash
git status   # مطمئن شوید .env و *.log در لیست نیستند
```

اگر قبلاً فایلی اشتباهی commit شده بود:

```bash
git rm --cached server/.env
git commit -m "remove .env from tracking"
```

> توجه: حذف از tracking، تاریخچه‌ی قبلی را پاک نمی‌کند؛ اگر رمز لو رفته، آن را عوض کنید.
