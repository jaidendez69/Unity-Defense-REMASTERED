# Unity Defense Remastered

This repo hosts the auto-update files for the Unity Defense Remastered desktop app.
The `releases/` folder always contains the latest Windows build - the game
checks `releases/latest.yml` on startup to see if a newer version is available.

**Important:** `releases/UnityDefense-Setup-latest.exe` is a stable-named
copy of the current version, kept in sync with the versioned file every time a
new version is published. The download page (`index.html`) and its email link
point to this stable filename specifically so they never go stale when a new
version replaces the versioned file. When publishing a new version, always
update this copy too - don't just replace the versioned .exe.

**Keep this folder small:** GitHub Pages stops publishing the site if the repo is
over 1 GB, which made the download page and `/play/` stop updating. Only keep the
current versioned installer (and its `.blockmap`), `UnityDefense-Setup-latest.exe`
and `latest.yml` in `releases/`. Delete the previous version's installer when
publishing a new one (old versions stay in git history).

## Desktop app source + automatic build

The Windows desktop app's source lives in `desktop/` (it is the full game, so it plays offline;
online features need the internet). The game file inside it is **not** stored there: the GitHub Action
`.github/workflows/build-desktop.yml` copies `play/index.html` into it, sets the version from the
game's version tag, builds the installer on a Windows runner and puts the result in `releases/`
(`UnityDefense-Setup-<version>.exe`, `.blockmap`, `UnityDefense-Setup-latest.exe`, `latest.yml`).
So every time the web build is published, the desktop app is rebuilt and updated automatically.
To build by hand on a Windows PC: copy `play/index.html` to `desktop/unity_grammar_defense.html`, then in `desktop/` run `npm install` and `npm run dist`.
