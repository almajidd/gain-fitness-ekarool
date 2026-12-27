# Gain Fitness Ekarool — Website + App

## Run it
    node server.js
Open http://localhost:3000 (website) and http://localhost:3000/admin.html (admin).

Set your own admin password (the default is `gainadmin`, change it before going live):
    ADMIN_PASSWORD="your-secret" node server.js

## Pages
- `public/index.html` — cinematic hero, about, team, gym gallery, registration form
- `public/workout.html` — Monday–Saturday Push/Pull/Legs plan with YouTube tutorials
- `public/admin.html` — see every registration, change status, call/WhatsApp, export CSV, send notifications to all members

## The app
The site is an installable app (PWA). On Android Chrome tap **Get App** (or menu → Install app).
On iPhone Safari tap **Share → Add to Home Screen**. Installing needs the site on HTTPS (any real host gives you this).

## Things to replace
- Owner name: search `Owner Name` in `public/index.html`
- Gym photos: put your photos in `public/assets/` and change the `<img src>` in the gallery section
- Trainer photos: replace the initials inside `.avatar` with `<img src="assets/sai.jpg">`
- Phone number / timings: footer in `index.html` and `workout.html`

## Data
Registrations and notifications are saved in `data/*.json` on the server. Back up this folder.

## Connect the admin page (Google Sheet, free)
GitHub Pages has no server, so without this step a registration stays on the phone that filled the form.
After this, every registration goes into a Google Sheet, and the admin page shows them all.

1. Go to sheets.google.com and create a blank sheet named **Gain Fitness Members**.
2. In the sheet: **Extensions → Apps Script**. Delete the code there and paste everything from `google-sheet-backend.gs`.
3. On the line `const ADMIN_PASSWORD = 'change-this-password';` put your own admin password. Click **Save**.
4. Click **Deploy → New deployment**. Gear icon → **Web app**. Execute as: **Me**. Who has access: **Anyone**. Click **Deploy**.
5. Google asks you to allow access: choose your account → **Advanced** → **Go to (project) (unsafe)** → **Allow**. (It says "unsafe" only because you wrote the script yourself.)
6. Copy the **Web app URL** (it ends in `/exec`) and paste it into `public/js/config.js`:
   `window.GF_BACKEND_URL = 'https://script.google.com/macros/s/.../exec';`
7. Push to GitHub. Log in on the admin page with the password from step 3.

Members appear in the **Members** tab of the sheet too. If you change the script later, use **Deploy → Manage deployments → Edit → New version**, so the URL stays the same.
