# Creative Jobs

Two job boards share a small JavaScript app and one Cloudflare Worker. Both load curated listings from JSON bundled at build time. Visitors can filter openings and save favourites in their browser.

| Board | Live site | Local route | Listings |
| --- | --- | --- | --- |
| Graphic design, illustration and UX in Vienna and Innsbruck | [Creative jobs](https://formwork-at-jobs.devops803140.chatgpt.site/) | `/` | [web/seed.json](web/seed.json) |
| Paid remote comics and illustration projects open worldwide | [Worldwide projects](https://formwork-at-jobs.devops803140.chatgpt.site/comics) | `/comics` | [web/comics.json](web/comics.json) |

## Run locally

Use Git and **Node.js 24**. The app uses vanilla JavaScript, HTML and CSS. There is no package installation step for the build. Run commands from the repository root.

```sh
git clone https://github.com/visuallization/creative-jobs.git
cd creative-jobs
node build.mjs
```

The build validates both feeds and writes `dist/server/index.js` and `dist/.openai/hosting.json`. A successful build can finish silently. The generated Worker serves HTML, JavaScript, images and data. Opening `web/index.html` directly skips those routes.

### Preview both boards with Node alone

Paste this entire block into Bash or Zsh after building. It starts a read-only server on your computer. No Cloudflare account, database or API keys are needed. For Windows PowerShell, use the Wrangler option below or run this block in Git Bash.

```sh
node --input-type=module <<'JS'
import { createServer } from 'node:http'
import worker from './dist/server/index.js'

const origin = 'http://127.0.0.1:8787'
createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end()
    return
  }
  try {
    const request = new Request(new URL(req.url, origin), { method: req.method })
    const response = await worker.fetch(request, {})
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(error)
    res.writeHead(500).end()
  }
}).listen(8787, '127.0.0.1', () => console.log(origin))
JS
```

Open [the Austrian board](http://127.0.0.1:8787/) and [the worldwide board](http://127.0.0.1:8787/comics). Try a filter, save a listing and reload. Saved items and pay preferences live in local storage for that browser and origin.

Stop the server with **Ctrl+C**. After editing source files, rerun `node build.mjs` and restart the server. Changes to `dist/` will be overwritten.

### Run the Worker with Wrangler

For the Cloudflare runtime or local feedback tests, use npm's `npx` with Wrangler 4. Stop the Node preview first. Create a file named `wrangler.jsonc` in the repository root with this local configuration.

```json
{
  "name": "creative-jobs",
  "main": "dist/server/index.js",
  "compatibility_date": "2025-09-01",
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "creative-jobs-local",
      "database_id": "00000000-0000-0000-0000-000000000001"
    }
  ]
}
```

The example ID is a local placeholder. Keep local configuration, Wrangler state and secrets out of commits. The repository's `.gitignore` currently covers only `dist/`. For a local clone, you can add exclusions with this shell command.

```sh
printf '\n.wrangler/\n.dev.vars*\n.env*\nwrangler.jsonc\n' >> .git/info/exclude
```

Create the feedback table **once per fresh local database**, then start the Worker. Skip the first command on subsequent runs. The SQL creates a table and index and will fail if they already exist.

```sh
npx wrangler@4 d1 execute DB --local --file=drizzle/0000_feedback.sql
npx wrangler@4 dev --ip 127.0.0.1 --port 8787
```

Submit a test message through either board's feedback form. In a second terminal at the repository root, confirm it was saved locally.

```sh
npx wrangler@4 d1 execute DB --local --command="SELECT category, message, submitted_at FROM feedback ORDER BY submitted_at DESC LIMIT 5"
```

Leave email settings unset during local testing. The feedback form stores messages without sending alerts.

## Where to make changes

| File | Purpose |
| --- | --- |
| [web/index.html](web/index.html) | Shared page structure, base styles and feedback dialog |
| [web/jobs.js](web/jobs.js) | Austrian filters, quality scoring, saved jobs and rendering |
| [web/comics.js](web/comics.js) and [web/comic.css](web/comic.css) | Worldwide filters, pay thresholds, rendering and board-specific styles |
| [web/deadlines.js](web/deadlines.js) | Shared deadline display, prepended to both board scripts at build time |
| [web/feedback.js](web/feedback.js) and [drizzle/0000_feedback.sql](drizzle/0000_feedback.sql) | Feedback form submission and D1 schema |
| [validate.mjs](validate.mjs) | Data validation for both snapshots |
| [build.mjs](build.mjs) | Generates the worldwide page from the Austrian template and bundles assets into the Worker |
| [worker.mjs](worker.mjs) | HTTP routes, feedback storage and optional email notifications |

The build uses exact string replacements to generate the worldwide page. When editing headings, navigation, script names or filter markup in the template, check the matching replacements in `build.mjs` and test both pages.

## Update listings

Read [REFRESH.md](REFRESH.md) for the full sourcing, verification and data-entry rules. The repository contains snapshots and validation code. The daily search is a separate ChatGPT automation that updates the original Site. Building, visiting a page or pushing a commit does not search for jobs.

1. Edit the appropriate JSON file. Follow an existing record and preserve stable application URLs. Verify location, eligibility, compensation and deadlines against the original listing.
2. Update that feed's `checked` date in Vienna time (`YYYY-MM-DD`), increment `revision` and set `fresh` to the new listing URLs. Keep same-day additions on a retry.
3. Keep `deadlines` keyed by active URLs. Mark estimated countdowns explicitly. Omit unknown deadlines. On the Austrian board also preserve `listingDates` and each role's original `firstSeen`.
4. Run `node build.mjs`, restart the preview and check both pages and feeds. Commit the source files after validation. On the original hosted site, follow the publication steps in the refresh guide.

**Austria** uses 15-field arrays. The browser calculates salary points from comparable full-time gross starting pay and applies the evidence ratings. At least five matched employee reviews give kununu a 15% weight. Otherwise the design score carries the full weight. High quality starts at 75/100.

**Worldwide** uses objects grouped under `Comics` or `Illustration`. Exclude manga and region-restricted work. Preserve pay units and use `payBasis` only for known quantities. The default Well paid minimums are US$25 per hour, US$100 per page or US$100 per artwork. Visitors can change these locally.

## Routes and checks

| Request | Expected result |
| --- | --- |
| `GET /` and `GET /comics` | Austrian and worldwide pages |
| `GET /feed` and `GET /comics/feed` | Read-only JSON snapshots with jobs and refresh metadata |
| `GET /board.js` and `GET /comic-board.js` | The corresponding feed embedded as a script |
| `GET /refresh` | Public copy of the refresh guide |
| `POST /feedback` | JSON from the feedback form. A new entry returns 201 and an identical retry returns 204 |
| `GET /email` and `POST /email` | Administrator-only email setup on the original host |

With either preview running, check both feeds from another terminal.

```sh
node --input-type=module -e "for (const path of ['/feed','/comics/feed']) { const r = await fetch('http://127.0.0.1:8787'+path); if (r.ok === false) throw Error(path+' '+r.status); const data = await r.json(); console.log(path, data.checked, data.revision, data.jobs.length) }"
```

## Hosting and private configuration

The original deployment uses ChatGPT Sites. This GitHub repository is a source copy. It has no automatic sync or deployment workflow. The original Sites project ID in `.openai/hosting.json` belongs to that deployment. Forks should use their own hosting configuration.

### Deploy an independent Cloudflare Worker

1. Build and test locally. For a read-only board, remove the `d1_databases` section from your Wrangler configuration. The feedback form will remain visible and submissions will return 503 without a database.
2. To enable feedback, run `npx wrangler@4 login` and `npx wrangler@4 d1 create creative-jobs-feedback`. Set the database name and ID in your configuration to the values returned by Cloudflare. Keep the binding named `DB`. Check the target account and database before running the migration once against the new remote database.
3. Choose a Worker name you control, rebuild and deploy. Use the URL printed by Wrangler to verify both pages and both feeds.

```sh
# Only for a fresh remote feedback database
npx wrangler@4 d1 execute DB --remote --file=drizzle/0000_feedback.sql

# Publish the Worker to your own Cloudflare account
node build.mjs
npx wrangler@4 deploy
```

### Optional email alerts

The original Worker uses these runtime bindings. None of the live database rows, stored provider credentials or secret values are included in Git.

| Binding | Use |
| --- | --- |
| `DB` | D1 database for feedback. Listings come from the bundled JSON files. |
| `BUCKET` | R2 bucket holding the encrypted Resend key when connected |
| `FEEDBACK_EMAIL` | Lowercase administrator address and notification recipient |
| `MAIL_KEY` | Secret containing a base64-encoded random 32-byte AES key for provider credentials. Setting it enables alert attempts. |
| `MAIL_SETUP` | Optional secret for the original host's mail test endpoint. Leave unset unless needed. |

**Before enabling alerts on another host**, replace the Sites-specific authentication in `emailSetup` with a trusted identity check. The original code relies on host-provided `oai-authenticated-user-id` and `oai-authenticated-user-email` headers and a Sites sign-in route. Never trust those headers directly from public clients. Also replace the original FormSubmit referrer in `emailAlert` and review the Resend sender address. Leave mail secrets unset until these changes are in place.

On the original host, an administrator can visit `/email` to test delivery or connect Resend. FormSubmit is the fallback when no Resend key is stored. Alerts include board, category and time. Message text stays in D1. A successful form submission confirms storage only.

## Troubleshooting

- **No listings or missing scripts** — Run the build from the repository root and serve the generated Worker. Check the feed routes above.
- **Validation fails** — Check duplicate URLs, required fields, stale date keys and references in `fresh`. The Austrian and worldwide formats differ.
- **Feedback returns 405 or 503** — The Node preview blocks writes. In Wrangler, verify the `DB` binding and apply the schema to the correct database.
- **Changes are missing on the live site** — Check which host you deployed to and compare the live feed revisions with your JSON files.

For more detail, see [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [D1 commands](https://developers.cloudflare.com/workers/wrangler/commands/d1/) and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).
