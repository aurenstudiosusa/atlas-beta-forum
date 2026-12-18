# Atlas Beta Forum

A standalone Auren Studios forum. Visitors can publish discussions and replies, optionally add a display name and a 1–5 star Atlas rating, and read draft release notes.

## Local development

Use Node.js 24.

```sh
npm ci
npm start
```

Open http://127.0.0.1:4173. Opening index.html directly cannot load the forum service.

Local posts persist in `data/forum.sqlite`. Set `ATLAS_FORUM_DB` to choose another SQLite file. If `DATABASE_URL` is set, the app uses PostgreSQL instead.

## Free cloud deployment

The included Render blueprint specifies a Free web service. Configure `DATABASE_URL` with a separately provisioned PostgreSQL database before deploying. Render's free filesystem is temporary, so the app requires a database URL on Render. Do not select a paid plan if your budget is zero.

One option is Neon's Free plan, which has usage limits. Render's own Free Postgres expires 30 days after creation and is deleted after its grace period unless upgraded. Render Free web services also spin down after 15 minutes of inactivity and are subject to usage limits.

## Atlas reviews

The optional star rating follows the Atlas review presentation. This forum uses its own database and does not read or write Atlas place reviews.

## Notes

Display names are unverified. Draft release notes should be checked against the distributed beta build. The weekly email draft still needs the real website and IPA links.
