# Gym Buddies

A two-person gym accountability app. React + Vite + Firebase (Auth and Firestore).

- Shared calendar: your dot, your partner's dot, and a gold highlight on days you both trained.
- Each person logs their own workouts (exercise, weight, sets, reps) and keeps their own exercise library.
- You can see each other's full workout details. Nobody can edit the other's data.

## Setup

1. Go to https://console.firebase.google.com and create a project (the free Spark plan is enough).
2. **Add a web app** (the `</>` icon). Copy the config values it shows.
3. **Authentication > Sign-in method:** enable **Google** and **Email/Password**.
4. **Firestore Database > Create database** (production mode, any region).
5. **Firestore > Rules:** paste the contents of `firestore.rules` and click Publish.
6. In this folder:
   ```
   cp .env.example .env      # then fill in the 4 values from step 2
   npm install
   npm run dev
   ```
7. Open the URL it prints. One of you signs up and taps **Create pair code**. The other signs up and enters the code under **Join**.

## Deploy (so you can both use it on your phones)

Either works on the free tier:

- **Vercel / Netlify:** push to GitHub, import the repo, add the 4 `VITE_FIREBASE_*` variables, deploy.
- **Firebase Hosting:** `npm i -g firebase-tools && firebase login && firebase init hosting` (public dir `dist`, single-page app: yes), then `npm run build && firebase deploy`.

After deploying, add your site's domain under **Authentication > Settings > Authorized domains**, otherwise Google sign-in will be blocked.

On your phone, use "Add to Home Screen" so it opens like an app.

## How data is stored

```
users/{uid}                      name, pairId
users/{uid}/days/{YYYY-MM-DD}    { ex: [ { id, name, unit, sets: [ { w, r } ] } ] }
users/{uid}/exercises/{id}       { name, group, unit }
pairs/{code}                     { members: [uid, uid] }
```

`firestore.rules` lets each person write only their own data, and lets the two members of a pair read each other's.

## Ideas for next

Progress charts per exercise, personal bests, an "add weight" nudge, rest timer, protein tracker.
