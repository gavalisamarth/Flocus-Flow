# FocusFlow

Minimal, distraction-free AI study and daily execution app — offline-first using React, Vite, TypeScript, Tailwind CSS, Dexie (IndexedDB), and Capacitor (Android APK + installable PWA).

## Highlights
- **Calm, Linear-inspired UI:** Dark mode default (`#0B0D12` / `#13161E` / `#4F8CFF`) with an optional Light mode toggle.
- **Login-First & Dynamic Onboarding:** Mandatory entry gate (`Continue with Google` or `Continue Offline`), followed by a 4-step wizard where you enter your own role and goals.
- **Fully Editable Everything:** Add, rename, pause, or delete goals, 4-tier skill tree nodes, Drive folders, syllabus modules, projects, milestones, and tasks.
- **Core Modules:** Flat `P1 / P2 / P3` daily checklist with live timers & keyboard shortcuts (`J/K`, `Enter/Space`, `S`, `N`), SM-2 spaced repetition quizzes, Project-to-Task linker, Evening Pre-Flight burnout guardrail (`Normal 100%` / `Heavy 70%` / `Exam 40%`), 3-week weighted estimation calibration, and opt-in hourly focus nudges.
- **Reliability:** React Error Boundaries around root and every view, strict TypeScript (`strict: true`), JSON backup export/import, and Android hardware back-button support.

## Commands
```bash
npm install          # Install dependencies
npm run dev          # Local web dev server
npm run build        # Production web + PWA bundle (dist/)
npm run lint         # Strict TypeScript check (tsc --noEmit)
npm run cap:sync     # Build dist/ and sync into android/
npm run cap:open     # Open android/ in Android Studio
```

### Build Android Debug APK (Windows PowerShell)
```powershell
cd android
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat assembleDebug
```
Output: `android/app/build/outputs/apk/debug/app-debug.apk`.
