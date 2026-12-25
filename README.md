# Projects Hub

A central GitHub Pages dashboard that discovers, tracks, and monitors every other GitHub Pages site published under [`@jnad95`](https://github.com/jnad95).

**Live Site:** https://jnad95.github.io/projects/

## Features

- **Automatic discovery:** Scans all public repositories owned by `jnad95` with `has_pages: true` (excluding `projects` itself).
- **Live health checks:** GitHub Actions refreshes `pages-data.json` on every push, manual trigger, and daily at `06:00 UTC` — recording each site's exact Pages URL, HTTP status code, and `<title>`.
- **Browser API sync:** Click **Sync GitHub** on the site anytime to fetch newly published GitHub Pages directly from the GitHub REST API.
- **Clean filtering & views:** Search (`/` shortcut), filter by category (`Apps`, `Games`, `Sites`), sort by recency / name / category / stars, toggle Grid or List view, copy live URLs, and switch between dark and light themes.
- **Zero build step:** Pure static HTML, CSS, vanilla JavaScript, and a Python 3 stdlib updater script.

## Currently Tracked Sites

| Site | Category | Live URL | Repo |
| --- | --- | --- | --- |
| CareerVault | Apps | https://jnad95.github.io/careervault/ | [careervault](https://github.com/jnad95/careervault) |
| Resume Analyzer | Apps | https://jnad95.github.io/resume-analyzer/ | [resume-analyzer](https://github.com/jnad95/resume-analyzer) |
| Brick Breaker | Games | https://jnad95.github.io/brick-breaker/ | [brick-breaker](https://github.com/jnad95/brick-breaker) |
| Tetris | Games | https://jnad95.github.io/tetris/ | [tetris](https://github.com/jnad95/tetris) |
| Pac-Man: Neon Maze | Games | https://jnad95.github.io/pacman-neon-maze/ | [pacman-neon-maze](https://github.com/jnad95/pacman-neon-maze) |
| Neon Pinball | Games | https://jnad95.github.io/neon-pinball/ | [neon-pinball](https://github.com/jnad95/neon-pinball) |
| Wild Serpent (Snake) | Games | https://jnad95.github.io/snake-game/ | [snake-game](https://github.com/jnad95/snake-game) |
| Portfolio / Resume (Legacy) | Sites | https://jnad95.github.io/ | [jnad95.github.io](https://github.com/jnad95/jnad95.github.io) |
| h.github.io (Legacy) | Sites | https://jnad95.github.io/h.github.io/ | [h.github.io](https://github.com/jnad95/h.github.io) |

## Local Preview

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

## Refresh Data Manually

```bash
python3 scripts/update_pages.py
```

To customize titles, descriptions, categories, icons, or accent colors for any repo, edit `metadata.json`.
