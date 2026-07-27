# Piggy Migraine Tracker

This is a minimal, single-user migraine tracker app built for Lucia. It stores data locally in your browser (localStorage) and auto-saves entries as you type.

How to use
- Open `index.html` in your browser (or host with GitHub Pages).
- Use "Quick Log" to start a new entry — the app auto-saves whenever you change a field and immediately shows the entry in History.
- Use History to review or delete entries.
- Use Deep Dive to see simple analysis and plain-language summaries.

Deployment
- The app is a static site. You can serve it from GitHub Pages: go to repository settings -> Pages and choose the `migraine-app` branch and `/ (root)` folder, then save. The site will be available at `https://sscrungle.github.io/migraine/` after a minute or two.

Notes
- All data is stored only in your browser. If you want cross-device sync or backups, I can add export/import or a small server.
- The UI is intentionally low-stimulation (navy background, Georgia font, minimal visuals).

If you'd like, I can:
- Create a pull request to merge `migraine-app` into your default branch.
- Add export/import (JSON/CSV) buttons.
- Add charts or a more advanced analysis engine.

