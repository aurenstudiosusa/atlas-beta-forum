# Atlas Beta Forum

A standalone, flat-color Auren Studios forum. No login is required. Visitors can publish discussions and replies, optionally add a display name and a 1–5 star Atlas rating, and read draft release notes.

## Run locally

Use Node.js 24 or newer.

```sh
npm start
```

Open http://127.0.0.1:4173. Opening index.html directly cannot load the forum service.

Posts and replies persist in `data/forum.sqlite`. Set `ATLAS_FORUM_DB` to choose a different database file. The page refreshes discussions periodically.

## Hosting

This needs a Node.js host with persistent disk storage. GitHub Pages serves static files and cannot run the Node server or store the SQLite database. The source can be kept on GitHub, but a separate running host is needed for the shared forum.

Set `PORT` and `HOST` for the hosting platform and place `ATLAS_FORUM_DB` on its persistent disk. The current project is not deployed.

## Atlas reviews

The optional star rating follows the Atlas review presentation. This forum uses its own database. It does not read or write Atlas place reviews or the Atlas Supabase project. Atlas place review submission currently uses an Atlas account, while this forum is anonymous.

## Notes

Display names are unverified. Draft release notes should be checked against the distributed beta build. The weekly email draft still needs the real website and IPA links.
