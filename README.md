# Pink Archive

A static image-archive site with an admin panel, backed by Firebase (Firestore + Auth). No build step, no dependencies. Images stay on the host you link to; nothing is uploaded.

## Repo structure

```
pink-archive/
├── public/                 # everything served to visitors
│   ├── index.html          # public site
│   ├── admin.html          # admin panel (noindex)
│   ├── monitor.html        # problem monitor (noindex)
│   ├── analytics.html      # analytics + delete by file name (admin only, noindex)
│   ├── css/style.css
│   ├── js/
│   │   ├── firebase-config.js   # YOUR Firebase web keys (public by design)
│   │   ├── app.js               # public site logic
│   │   ├── admin.js             # admin panel logic
│   │   ├── theme.js             # applies the saved site colours on every page (loaded in <head>)
│   │   ├── admin-theme.js       # admin "Colours" tab
│   │   ├── monitor.js           # problem monitor logic
│   │   ├── reporter.js          # silent error reporter -> Firestore "problems"
│   │   └── clean.js             # safe-HTML cleaner for articles
│   └── data/data.json      # fallback data when Firestore is not configured
├── firestore.rules         # security rules (set your admin email!)
├── firestore.indexes.json
├── firebase.json           # hosting + firestore config
├── .firebaserc             # Firebase project id
└── .github/workflows/deploy.yml   # optional auto-deploy on push to main
```

## Setup (about 10 minutes, free Spark plan is enough)

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project**.
2. Project settings → Your apps → **Web (`</>`)** → register. Paste the config into `public/js/firebase-config.js`.
3. Build → **Firestore Database** → Create database (production mode).
4. Edit `firestore.rules`: replace `YOUR_ADMIN_EMAIL@gmail.com` with your admin email.
5. Build → **Authentication** → Sign-in method → enable **Email/Password**. Users tab → Add user (the same admin email + a password).
6. Authentication → Settings → **Authorized domains**: add your site domain (`<project-id>.web.app` is already included).
7. Put your project id in `.firebaserc` (and in `.github/workflows/deploy.yml` if you use it).

## Deploy

```bash
npm i -g firebase-tools
firebase login
firebase deploy            # hosting + rules
```

Or push to GitHub: the workflow deploys on every push to `main`. Create the `FIREBASE_SERVICE_ACCOUNT` secret with `firebase init hosting:github`, which sets it up for you.

Any static host also works (Netlify, GitHub Pages): publish the `public/` folder, then publish the rules with `firebase deploy --only firestore:rules`.

## Local preview

```bash
firebase emulators:start --only hosting     # or: npx serve public
```

## Using it

- **/admin.html**: sign in with the admin email.
  - *Add by link*: paste image links (one per line) and categories. Google Drive and Dropbox share links are converted.
  - *Manage images*: edit title, link, categories, license, Popular tag, description (`#` line = heading, blank line = new section).
  - *People pages*: each category is a person: article editor plus Instagram, YouTube, X, Facebook, TikTok, website links (https).
  - *Site text*: site name, footer, default license.
  - *Colours*: colour codes for the whole site (page, text, cards, borders, header, logo text, footer, links, buttons, gallery card colours, messages). Type a code like `#ff00aa` (3 or 6 digits) or use the picker; the site changes live on that page, and **Save colours** publishes it to every visitor. *Default* resets one colour, *Reset all to default* resets everything. Saved in Firestore `site/theme` (already covered by the rules). If unreadable colours get saved, open `admin.html?theme=default`, press **Save colours**, and the defaults are back.
- **/monitor.html** (admin only): visitors' browsers silently report broken images and script/database errors to Firestore `problems`. Filter, re-check, copy, mark fixed, or **Scan all images now**.

- **/analytics.html** (admin only):
  - Images per gallery page, per profile and per blog page, with CSV download.
  - *In gallery* tick + *Rank* per profile: the public gallery shows only selected profiles, top 100 (rank 1 first, then newest). If none is selected, the newest 100 are shown.
  - *Delete by file name*: type a file name (or paste the image link) and remove it from the whole site in one click (gallery, profile page, card image, articles, blog posts, problem reports). A JSON backup is downloaded first. The image file itself stays on its original host.

## Fonts and logo

The text font, title font (Georgia) and the bold white site-name logo follow the Home site. They live in `css/style.css` (`--font`, `--head`, and the `header a` rule). Colours are separate: every colour is a CSS variable at the top of `style.css`, and the *Colours* tab overrides them. If you change a default there, change the same value in `DEFS` in `js/theme.js`.

## Sustainable & accessible design

- **Lean**: no web-font download (system fonts), no third-party icon requests, plain HTML/CSS/JS with no build step, off-screen cards are not rendered until needed, images lazy-load.
- **Less data per visit**: pages read the database once instead of keeping live connections open. The gallery shows only the selected top 100; other profiles load into view only when searched.
- **Accessible**: skip link, landmarks, one keyboard stop per card (the name is a real link, so voice control can say its name), visible focus ring, focus moves to the page after navigation, live result count for screen readers, `prefers-reduced-motion`, `prefers-contrast: more` and forced-colors support.
- **No dark patterns**: no pop-ups, countdowns, or hidden opt-outs. Destructive actions say exactly what they will do and ask for a second click.
- **Hosting**: Firebase Hosting serves compressed files from a CDN. For lower-carbon hosting, check your host's renewable-energy report (e.g. the Green Web Foundation checker).

## Security notes

- Only the admin email can write content or read/delete problem reports; visitors can only add small, validated reports.
- Firebase web keys in `firebase-config.js` are not secrets; the rules are what protect your data.
- Article HTML and links are sanitised (`clean.js`); only `https://` links are allowed.
