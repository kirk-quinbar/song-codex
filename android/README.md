# SongCodex Native Android App (`android/`)

Native **Kotlin + Jetpack Compose + Material 3** Android application matching the **SongCodex** web app (`c:\Antigravity`) and sharing the same Firebase Auth and Cloud Firestore backend (`song-codex`).

## Feature & Design Parity
- **Material 3 Design System** (`ui/theme/Theme.kt`): Uses the exact same M3 light and dark tonal palette (`#141218` dark surface / `#FAF8FD` light surface, `#D0BCFF` / `#5B43C6` primary, `surfaceContainerLow`/`High`, pill action buttons, segmented tabs, M3 Navigation Drawer, and Dark Mode default persisted with DataStore).
- **Landing & Auth** (`LandingScreen.kt`, `AuthScreen.kt`): Public landing screen with the 4-workspace banner carousel (`ideas_banner.jpg`, `artists_banner.jpg`, `albums_banner.jpg`, `songs_banner.jpg`), Beta badge, and login navigation; Auth supports **Email/Password**, **Password Reset**, and **Google Sign-In** (via Android Credential Manager).
- **All Studio Workspaces**:
  - **Home** (`HomeScreen.kt`): Studio overview + live counters for active/archived ideas, artists, albums, and songs.
  - **Ideas** (`IdeasWorkspaceScreen.kt`): Active / Archived segmented filter, search, create/edit/archive/restore/delete.
  - **Artists** (`ArtistsWorkspaceScreen.kt`): Multi-member rosters (name + role/title, up to 20), optional URL or resized gallery JPG/PNG upload.
  - **Albums** (`AlbumsWorkspaceScreen.kt`): Optional artist link, artist filter, optional cover artwork, description.
  - **Songs & Revisions** (`SongsWorkspaceScreen.kt`, `SongRevisionsDialog.kt`): Search + Artist/Album filters, one-tap clipboard copy for Styles & Lyrics, automatic artist-image fallback when a song has no image, and automatic revision snapshots on every save with diff inspection & restore.
  - **Settings & Contact Us** (`SettingsScreen.kt`, `ContactScreen.kt`) + **Footer** (`SiteFooter` with copyright, `https://www.facebook.com/songcodex`, and `support@songcodex.app`).

---

## Testing on an Android Emulator

### Prerequisites (one-time machine setup)
1. Install **Android Studio** (or **JDK 17+** + Android SDK Platform-Tools + Emulator + Android API 35 system image with Google Play).
2. Create an AVD in **Android Studio → Device Manager → Create Virtual Device** (recommended: **Pixel 8**, System Image **API 35 with Google Play** so Google Play Services & Firebase Auth work cleanly).
3. **Provide Firebase Android config (`android/app/google-services.json`)** — this file is excluded from Git via `android/.gitignore`:
   - **Via Firebase CLI (recommended):**
     ```powershell
     npx -y firebase-tools@latest apps:list ANDROID --project song-codex
     npx -y firebase-tools@latest apps:sdkconfig ANDROID <ANDROID_APP_ID> --project song-codex --out android/app/google-services.json
     ```
   - **Manual setup:** Download `google-services.json` for `app.songcodex.android` from **Firebase Console → Project Settings → Your apps** (or fill in a copy of `android/app/google-services.example.json` saved as `android/app/google-services.json`).
   - **CI / Environment setup:** Set `GOOGLE_SERVICES_JSON_BASE64` to the base64-encoded `google-services.json`; Gradle (`app/build.gradle.kts`) and `run-emulator.ps1` decode it automatically when `app/google-services.json` is absent.

### Option A: Android Studio (Simplest)
1. Open **`c:\Antigravity\android`** in Android Studio (`File → Open → c:\Antigravity\android`).
2. Ensure `android/app/google-services.json` is present locally (see Prerequisites step 3) and wait for Gradle sync to complete.
3. Select your Pixel AVD in the top toolbar and click **Run ▶** (`Shift+F10`).

### Option B: Command Line (`run-emulator.ps1`)
From `c:\Antigravity\android` in PowerShell (once Android Studio / SDK & JDK 17+ or Gradle are installed):
```powershell
# Run unit tests, build debug APK, boot AVD if not running, install, and launch app
.\run-emulator.ps1 -RunUnitTests
```

---

## Notes for Google Sign-In on the Emulator
- **Email/Password Sign-In** and **Cloud Firestore** work immediately on the emulator against the live `song-codex` Firebase project.
- For **Google Sign-In** via Credential Manager on an emulator:
  1. Use an AVD image that includes **Google Play**.
  2. Sign into a Google account inside the emulator's **Settings → Google** (or Play Store).
  3. Register your local debug keystore's SHA-1 fingerprint in Firebase so Google OAuth accepts debug builds:
     ```powershell
     keytool -list -v -keystore "$env:USERPROFILE\.android\debug.keystore" -alias androiddebugkey -storepass android -keypass android
     npx -y firebase-tools@latest apps:android:sha:create <ANDROID_APP_ID> <YOUR_SHA1> --project song-codex
     ```
     Then re-download `android/app/google-services.json`:
     ```powershell
     npx -y firebase-tools@latest apps:sdkconfig ANDROID <ANDROID_APP_ID> --project song-codex --out android/app/google-services.json
     ```
