# Salah Tracker

[![Live app](https://img.shields.io/badge/Live%20app-salah--tracker--wu53.vercel.app-6a63e8?style=for-the-badge&logo=vercel)](https://salah-tracker-wu53.vercel.app)

**Try it now: [salah-tracker-wu53.vercel.app](https://salah-tracker-wu53.vercel.app)** (sign in with your Google account and start tracking).

A web app for tracking the five daily prayers. You sign in with Google, and your tracker follows you to every device.

- **One-tap check-in** for Fajr, Dhuhr (Jumu'ah on Fridays), Asr, Maghrib and Isha.
- **Any year, any month:** a year picker, month chips that show each month's progress, a calendar view and a fast list view for catching up on past days.
- **Year at a glance:** a heatmap of all 12 months. Perfect days are shown in gold.
- **Streaks and insights:** your current streak, your best streak this year, perfect days, a breakdown by prayer, and a tip about the prayer that needs the most attention.
- **Prayer times (optional):** calculated on the device for your location with [adhan](https://github.com/batoulapps/adhan-js). There are 12 calculation methods, with Hanafi or Shafi'i Asr. Your location is never uploaded.
- **Hijri date** (Umm al-Qura calendar) shown next to every day.
- **3D sky (Three.js):** a crescent moon at night and a sun by day. Five orbs orbit it, one per prayer, and each lights up when you tick it. Completing a day sets off a celebration.
- **Dark and light mode.** It follows your device setting until you choose one.
- **Optimistic, offline-first:** ticks appear instantly, are cached on the device, and sync when you're back online. Changes made on one device show up live on the others.
- **Guest mode:** people can try it without an account. When they sign in later, the app offers to move those ticks into their Google account.
- Installable on phones (web app manifest). It detects in-app browsers such as Messenger, where Google blocks sign-in, and tells people how to open the page in Chrome or Safari.

**Stack:** React 19 · TypeScript · Vite · Three.js · Firebase Authentication (Google) · Cloud Firestore · lucide icons · canvas-confetti.
There's no server code. It's a static site, so Vercel hosts it for free.

---

## 1. Run it on your computer

You need **Node.js 20.19 or newer** ([nodejs.org](https://nodejs.org)).

```bash
npm install
npm run dev
```

Open http://localhost:5173. Without Firebase keys the app runs in **device-only mode**: everything works, but progress is saved in that browser only. To turn on Google sign-in and cloud sync, do step 2.

---

## 2. Set up Firebase (Google sign-in and the database), about 10 minutes

Firebase's free Spark plan is enough for this app. Firebase sometimes moves items around in its console menu; if a menu name below doesn't match, use the console's search box.

### 2.1 Create a project
1. Go to <https://console.firebase.google.com> and sign in with your Google account.
2. Click **Create a project** (or **Add project**), name it something like `salah-tracker`, and finish the wizard. You can turn Google Analytics off.

### 2.2 Turn on Google sign-in
1. In the left menu open **Authentication** (under *Security* or *Build*, depending on the console version). Click **Get started**.
2. Open the **Sign-in method** tab, choose **Google**, switch it **on**, pick a support email and click **Save**.

### 2.3 Create the database
1. In the left menu open **Firestore** (under *Databases & Storage* or *Build*). Click **Create database**.
2. If it asks for an edition, choose **Standard**. Pick a location close to your users (for Bangladesh, `asia-south1` (Mumbai) is a good choice). The location can't be changed later.
3. Choose **production mode**.
4. Open the **Rules** tab, replace everything with the contents of [`firestore.rules`](./firestore.rules) from this repo, and click **Publish**.
   These rules let each person read and write **only their own** tracker.

### 2.4 Register the web app and copy its keys
1. Click the gear icon, then **Project settings**, then the **General** tab. Under *Your apps*, click the web icon `</>`.
2. Name it `salah-tracker` and click **Register app**. You don't need Firebase Hosting.
3. Firebase shows a `firebaseConfig` object. Copy `.env.example` to a new file called **`.env.local`** and fill in the values:

```bash
cp .env.example .env.local
```

```ini
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=salah-tracker-xxxx.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=salah-tracker-xxxx
VITE_FIREBASE_STORAGE_BUCKET=salah-tracker-xxxx.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abc123
```

Restart `npm run dev`. You should now see **Continue with Google** on the home page. `localhost` is allowed by default, so sign-in works straight away.

> These Firebase web keys are **not secret**: they end up in the browser anyway. The security comes from the Firestore rules. `.env.local` is still git-ignored so you can change projects without touching the code.

---

## 3. Put it on GitHub

Create an **empty** repository on GitHub (no README), then from this folder run:

```bash
git init
git add .
git commit -m "Salah Tracker"
git branch -M main
git remote add origin https://github.com/<your-username>/salah-tracker.git
git push -u origin main
```

`.env.local`, `node_modules` and `dist` are already in `.gitignore`.

---

## 4. Deploy on Vercel

1. Go to <https://vercel.com>, sign in with GitHub, click **Add New… → Project**, and **Import** your `salah-tracker` repository.
2. Vercel detects **Vite** automatically (build command `npm run build`, output folder `dist`). These are also set in `vercel.json`.
3. Open **Environment Variables** and add the **same six** `VITE_FIREBASE_*` variables from your `.env.local`.
4. Click **Deploy**. You'll get a link such as `https://salah-tracker-yourname.vercel.app`.

### 4.1 Allow your Vercel domain in Firebase (required)
Firebase only allows Google sign-in on domains you approve:

1. In Firebase open **Authentication**, then **Settings**, then **Authorized domains**, and click **Add domain**.
2. Add your production domain, e.g. `salah-tracker-yourname.vercel.app`, without `https://`. Add any custom domain you connect later too.

That's it: share the link. Anyone can open it, sign in with their Google account, and keep tracking from any browser.

Every `git push` to `main` redeploys automatically. **If you add or change environment variables on Vercel, redeploy** (Deployments → ⋯ → Redeploy), because the values are built into the site.

### Optional: social preview image
`index.html` points `og:image` to `/og-image.jpg`. Facebook and WhatsApp need a full URL, so after deploying, change it to `https://<your-domain>/og-image.jpg`.

---

## Troubleshooting

| What you see | Fix |
| --- | --- |
| The site says "Google sign-in isn't set up" or shows **This device** | The `VITE_FIREBASE_*` variables are missing. Add them on Vercel and **redeploy**. |
| `This website (…) isn't authorised for Google sign-in` | Add that exact domain under Firebase → Authentication → Settings → Authorized domains. Vercel *preview* URLs change on every deploy, so test on your production domain. |
| `disallowed_useragent` / sign-in fails inside Messenger, Facebook or Instagram | Google blocks sign-in in in-app browsers. The app warns about this; open the link in Chrome or Safari. |
| Popup closes or is blocked | Allow popups for the site. The app automatically falls back to a full-page redirect if the popup is blocked. |
| "Could not load your data" | Check that the Firestore database exists and that the rules from `firestore.rules` are published. |

---

## How the data is stored

```
users/{uid}/years/{yyyy}
  days:      { "0315": 31, "0316": 7, ... }   // "MMDD" → 5-bit mask
  updatedAt: <server timestamp>
```

Each day is a number from 0 to 31: bit 0 = Fajr, 1 = Dhuhr, 2 = Asr, 3 = Maghrib, 4 = Isha (31 means all five).
A full year is one small document, so loading a year is a single read and ticking a prayer is a single write. Firestore's offline cache queues writes made without a connection.

## Project structure

```
src/
  App.tsx                 routes between landing / dashboard, hosts the 3D sky
  components/
    SkyScene.tsx          Three.js scene (moon, sun, stars, prayer orbs), lazy-loaded
    Landing.tsx           sign-in page
    Dashboard.tsx         main screen: state, data, layout
    DayCard.tsx           the five prayer buttons for the selected day
    Picker.tsx            year and month selector
    MonthView.tsx         calendar and list views
    StatsPanel.tsx        streaks, completion ring, per-prayer bars
    YearHeatmap.tsx       12-month overview
    PrayerTimesDialog.tsx calculation method and Asr settings
    TopBar.tsx, ImportBanner.tsx, Toast.tsx, icons.tsx
  hooks/                  useAuth, useTheme, useTrackerData, usePrayerTimes, useClock
  lib/
    firebase.ts           Firebase app and auth (reads VITE_FIREBASE_*)
    cloudStore.ts         Firestore store (loaded only after sign-in)
    store.ts              shared types and the device-only (localStorage) store
    stats.ts              streaks and completion maths
    prayers.ts, dates.ts, prayerTimes.ts, env.ts
  styles.css              design tokens, light and dark themes, layout
firestore.rules           security rules: each user can only access their own data
vercel.json               build settings and cache headers
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Lint with oxlint |

## Customising

- **Colours:** prayer colours are in `src/lib/prayers.ts` (used by the 3D scene) and `src/styles.css` (`--p-fajr` …). Theme colours are the CSS variables at the top of `styles.css`.
- **Default prayer-time method:** `guessMethod()` in `src/lib/prayerTimes.ts` picks one by region (Karachi + Hanafi for South Asia). Users can change it in the app.
- **Week start:** the calendar follows the browser's locale. Change `localeFirstDay()` in `src/lib/dates.ts` to force one.

Hijri dates use the Umm al-Qura calendar and may differ by a day from local moon sighting.
# Salah-Tracker
