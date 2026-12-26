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
