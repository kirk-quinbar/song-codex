# SongCodex — Songwriting Studio (Firebase Auth & Cloud Firestore)

A modern CRUD web application for songwriters to keep track of ideas, songs, artists, and albums, built with React, TypeScript, Vite, Tailwind CSS, Firebase Authentication (Email/Password + Google), and Cloud Firestore.

## Features

- **Authentication**: Email/Password (Sign In, Sign Up, Password Reset) and Google Sign-In (`signInWithPopup`).
- **Left-Hand Sidebar Navigation**:
  - **Ideas** (default landing page): Split-pane Ideas list + clean Ideas Editor with **Title** and **Details** fields, real-time Firestore sync, search, delete confirmation, and `Ctrl/Cmd + S` save shortcut.
  - **Settings**: Light/Dark mode switcher, display name updates, and Firebase connection status.
- **Light & Dark Mode**: Persisted in `localStorage` with zero-flash initialization and system preference fallback.
- **Security Rules**: User-scoped [firestore.rules](firestore.rules) enforcing owner-only access and strict field validation on `/ideas/{ideaId}`.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure Firebase credentials in `.env.local` (see [.env.example](.env.example)).

3. Ensure **Email/Password** and **Google** sign-in providers are enabled in Firebase Console → **Authentication** → **Sign-in method**, and that `localhost` is listed under **Authentication** → **Settings** → **Authorized domains**.

4. Deploy or apply [firestore.rules](firestore.rules) to your Firestore `(default)` database:
   ```bash
   npx -y firebase-tools@latest login
   npx -y firebase-tools@latest use <YOUR_PROJECT_ID>
   npx -y firebase-tools@latest deploy --only firestore:rules
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

6. Build for production:
   ```bash
   npm run build
   ```
