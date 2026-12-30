# FOCUSFLOW // THE SYSTEM

Offline-first personal execution engine, syllabus parser, spaced-repetition dungeon, and Solo Leveling RPG productivity HUD built for B.Tech Instrumentation Engineering, GATE (IN), Cybersecurity, and AI/ML.

Available as:
- **Web App / Installable PWA** (Android & iOS home screen, offline Workbox caching)
- **Native Android App (Capacitor)** (status bar theming, splash screen, haptics, local notifications)

## Features
- **Decision-Free Quest Board (`QUESTS`)**: Flat prioritized checklist (`P1 CRITICAL`, `P2 MAIN`, `P3 SIDE`) with live session timers, keyboard shortcuts (`J`/`K`, `Space`/`Enter`, `S`, `N`), emerald sweep completion FX, friction tagging, and `[ AUTO-SPLIT ]` for calibrated tasks >90m.
- **Hunter Status & Weekly Calibration (`STATUS`)**: Level/Rank progression (`E-Rank` to `NATIONAL LEVEL`), 5-stat radar chart (`INT`, `SEC`, `ARC`, `FOR`, `VIT`), 10-week streak heatmap, and 3-week weighted moving average (50/30/20) calibration engine.
- **4-Tier Ability Tree (`SKILL TREE`)**: Interactive SVG prerequisite graph across `GATE IN`, `CYBERSECURITY`, and `AI / ML` with auto-unlock propagation and one-click `[ + ADD AS QUEST ]`.
- **Archive & Retention Dungeon (`ARCHIVE`)**: Google Drive delta sync portal (offline mock + swappable live API), local syllabus-to-Q&A intake parser, and SM-2 spaced repetition Boss Quizzes.
- **Forge & System Settings (`FORGE`)**: Bi-directional Project-to-Task linker (`RoadGuard`, `Flowmate Automations`, `CTF Study Lab`), artifact logs, CRT scanline toggle, Web Audio synth SFX, hourly nudge engine, JSON backup export, and demo reset.

## Web & PWA Commands
```bash
npm install
npm run dev      # Local dev server
npm run build    # Production web + PWA bundle (dist/)
npm run preview  # Preview PWA build locally
```

On mobile browsers: open the hosted HTTPS URL (or LAN IP during dev) and tap **Add to Home Screen / Install App** for standalone fullscreen offline use.

## Native Android (Capacitor)
```bash
npm run cap:sync   # Build dist/ and sync into android/
npm run cap:open   # Open android/ in Android Studio
```

To compile a debug APK from the command line on Windows (using Android Studio's bundled JDK):
```powershell
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```
The compiled APK outputs to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Live API Adapters (Optional)
Copy `.env.example` to `.env` to swap mock adapters for live services:
- `VITE_AUTH_MODE=google` + `VITE_GOOGLE_CLIENT_ID`
- `VITE_DRIVE_MODE=live`
- `VITE_AI_MODE=gemini` + `VITE_GEMINI_API_KEY` (or `ollama` + `VITE_OLLAMA_URL`)
