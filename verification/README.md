# Verification scripts

How the "Tested" steps in the guides were produced. An agent drove a **real, logged-in Chrome** (started with `--remote-debugging-port=9222` and a throwaway profile) through each provider's console with puppeteer-core, timed every click until the next target was visible, took a screenshot per step, and computed highlight boxes as percentages of the image.

```bash
REPO_ROOT=$(pwd)/.. REDACT_NAMES="Your Name,yourhandle" node gh_walk.mjs
```

- Each script stops **before** the final submit button. Nothing is created in any account.
- Personal details (name, avatar, project ids) are replaced or covered before the screenshot is saved (`lib.mjs` `redact`).
- Results (measured seconds, hotspot boxes) were copied into `data/guides/*.json`.
- Needs `npm i puppeteer-core` and you must be signed in to the provider in that Chrome. Set `YOUR_PROJECT_ID` in `google_walk*.mjs` first.
