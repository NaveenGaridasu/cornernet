# Runbook: keeping CornerNet up through judging

Judging runs **Monday Jan 11, 2027, 10:00 am Pacific to Monday Jan 18, 2027, 5:00 pm Pacific**
(Jan 11, 11:30 pm IST to Jan 19, 6:30 am IST). The rules say the project must be "available free
of charge and without any restriction, for testing, evaluation and use by the Sponsor,
Administrator and Judges until the Judging Period ends", and must "function as depicted in the
video". Stage One is pass or fail on being a conforming open agentic website, so a site that is
down when a judge opens it can fail before anyone scores it.

## The sites

| Site | Address | Cloudflare Pages project | Build folder |
| --- | --- | --- | --- |
| CornerNet | https://cornernet.pages.dev | `cornernet` | `sites/cornernet` |
| Rajwada Provisions | https://ravi-kirana.pages.dev | `ravi-kirana` | `sites/ravi` |
| Green Leaf Vegetables | https://green-leaf-veg.pages.dev | `green-leaf-veg` | `sites/greenleaf` |
| Daily Bake & Dairy | https://daily-bake-dairy.pages.dev | `daily-bake-dairy` | `sites/dailybake` |

They are static files on Cloudflare Pages, uploaded by hand as one zip per site. There is no server,
no database and no key of ours to expire. The assistant runs in the visitor's browser on the
visitor's own AI key. With no key, CornerNet's assistant runs on a scripted test model instead: a
script, not an AI, that also runs in the visitor's browser (`basket/scripted-model.js`, answered by
the service worker `basket/scripted-model-sw.js`) and is labelled as one on the page.

## How you hear about a problem

1. **Hourly check** (`.github/workflows/uptime.yml`, at 23 minutes past each hour). It runs
   `node tools/site-check.mjs --conformance <agentic-web folder>`, 55 checks:
   - each home page answers 200 and is the right site;
   - each site's `agent-manifest.json`, network JSON, `links.json` and `agent-mcp.json` parse, are
     readable from another origin, and the action bridge page loads;
   - the challenge's own `check_partner.mjs` passes for each shop, called from CornerNet's origin;
   - a headless browser opens the live CornerNet page and runs the example list end to end with the
     scripted test model: three consent cards, three quotes re-checked with each shop's own tool,
     the ₹748 split, the hand-off link. The scripted model is wired in for that one test browser;
     nothing deployed changes.
   - the same run again with nothing wired in, as a visitor with no key gets it: the page must run
     its agents on the scripted model CornerNet serves itself, say so (status line, chat, best
     basket, receipt), reach ₹748, and send nothing to any address but CornerNet and the three shops;
   - CornerNet's manifest names that scripted model as the no-key default (`mock: true`) and the
     real router for a visitor's key, and the two script files on the site are the ones in the repo;
   - the challenge's Stage 1 script, `conformance/check_site.mjs`, gives PASS for each of the four
     sites. Judges run the same script on the submitted URL (CornerNet). The workflow takes it from
     the newest `main` of the agentic-web repo, so a change to the judges' script shows up here
     first. It gets no key, so it skips its one real model request and says so.

   When it fails it opens an issue titled **"Site check failed"** (or adds a comment to the open
   one), and GitHub emails you. When the sites are healthy again it closes the issue with a note.
   To run it now: GitHub → Actions → Site check → Run workflow.
2. **Outside monitor** (set up once, below): pings the four home pages every few minutes and
   emails you, in case GitHub itself is down or its schedule runs late.

The hourly check cannot see a real AI provider being slow or over its limit. A judge who connects
a free model at a busy hour may wait; that is the provider's limit and the page says so.

## When an alert arrives

1. Open the issue and read the table: which site, which check.
2. Run the check yourself: `node tools/site-check.mjs` (about a minute; `--no-flow` skips the
   browser runs and takes ten seconds). That is 51 checks. Add `--conformance <folder>` with an
   up-to-date copy of the agentic-web repo for the four Stage 1 checks as well (about 20 seconds
   a site; needs Chrome). To run the judges' script by hand, from that copy:
   `node conformance/check_site.mjs https://cornernet.pages.dev/`.
3. Decide which case it is:

| What failed | Likely cause | What to do |
| --- | --- | --- |
| One or all home pages, "fetch failed" or 5xx | Cloudflare trouble | Check https://www.cloudflarestatus.com. If Cloudflare reports an incident, wait and re-run. Nothing to deploy. |
| A home page answers but is the wrong site, or a JSON file does not parse | A bad or partial upload | Roll back, or redeploy that site (below). |
| "readable from another origin" | `_headers` missing from the upload | Redeploy that site from the zip (the zip always contains `_headers`). |
| `check_partner.mjs` for one shop | That shop's network or bridge file | Redeploy that shop. |
| Only the ₹748 example run | A shop's data and CornerNet are out of step (deployed from different commits), or a browser update changed something | Redeploy all four from the same commit. If it still fails, run `node tools/e2e-mock.mjs --basket https://cornernet.pages.dev --route-mock 8091 --no-logs --no-shots` with `python3 tools/mock_llm.py 8091` running, and read which line fails. |
| "with no key the page runs its agents on the site's own scripted model", or a `scripted-model` file "is the one in this repo", or "the manifest's no-key default" | CornerNet was deployed from another commit than the repo's `main`, or a browser update changed how service workers behave | Redeploy CornerNet from `main`. If it still fails, run `node tools/e2e-mock.mjs --basket https://cornernet.pages.dev --no-key --no-logs --no-shots` and read which line fails; add `--no-worker` to see whether the page's own fallback still works. A visitor's key path does not depend on any of this. |
| "Stage 1 conformance script gives PASS" | Either the site changed, or the challenge changed its script (the detail names the failed check, such as `M2 manifest.cors`, and the agentic-web commit) | Run the judges' script by hand (step 2) and read the failed check's message; it says what to fix. If the script changed and the site did not, read the new rule in the repo's `conformance/README.md` before changing anything. "The check couldn't finish" twice in a row means the site or Chrome did not answer: re-run. |
| The workflow itself fails before the checks (install step) | GitHub or npm trouble | Re-run the workflow. The sites are probably fine: confirm with step 2. |

## Roll back (fastest, about 1 minute)

Cloudflare keeps every earlier deployment. Cloudflare dashboard → Workers & Pages → the project →
Deployments → the last good production deployment → its menu → roll back to it. Then run
`node tools/site-check.mjs`.

## Redeploy a site from the repository (under 5 minutes)

Needs Node.js 22+, this repository, and the challenge repo next to it
(`git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web`; `tools/agentic-web.mjs` names the
version the live sites were tested with, and a runtime from before Dec 20 is refused because its Otari sign-in is closed).

1. `git checkout <the commit to deploy>` (during judging: the submitted commit, see below).
2. `node tools/package-sites.mjs` (or name the sites: `node tools/package-sites.mjs ravi`).
   It builds for production, refuses to pack a test build, writes `dist/zips/<project>.zip`, lists
   the files that differ from live, and restores the local build.
3. Cloudflare dashboard → Workers & Pages → the project → **Create deployment** → Production →
   upload `dist/zips/<project>.zip` → wait for "N/N files uploaded" → **Save and deploy** → wait for
   "Success!".
4. `node tools/package-sites.mjs <site>` again: it should say "live already matches this build".
5. `node tools/site-check.mjs`: all checks should pass.

Tested end to end on Dec 18, 2026 with the CornerNet site: package, upload, deploy, compare
(85 of 85 files match), site check (48 of 48). The upload and deploy took about two minutes.

If Cloudflare has signed you out, sign in first; that is the slow part, so stay signed in during
the judging week.

## Record a real run for "Watch a real run" (about 10 minutes; needs your AI key connected)

The site shows the "Watch a real run" button only when a real recording is published. A scripted
or local run is refused by the tool, so a test can never be shown as real.

1. Open `https://cornernet.pages.dev/?record=1` in Chrome, with your AI connected in the ⚙ panel.
   A small "Recording this run" panel appears.
2. Press "Try the example list" (PIN 560034) and ask the assistant for the best basket. Answer the
   three consent cards. Wait for the final answer.
3. Press "Save recording". A JSON file downloads. Keys and headers are never recorded; the list,
   the PIN and what you typed in the chat are, and the file is published, so use the example list.
4. In the project folder: `node tools/replay-add.mjs ~/Downloads/<the file>.json`. It checks the
   file (real run, live origins, no secrets), copies it to `replays/` and writes its SHA-256 to
   `replays/index.json`.
5. `node build.mjs`, `npm test`, `node tools/replay-check.mjs`.
6. Deploy CornerNet's own site (the section above), then open the live page and press
   "Watch a real run": the banner shows the date and model, and the hash matches the file.

## After the deadline: what is allowed

The rules: "Once the Submission Period has ended, you may not make any changes or alterations to
your Submission". The only changes the sponsor may permit are to remove material that infringes a
right, discloses personal information or is inappropriate, and then "the modified Submission must
remain substantively the same as the original Submission".

So from Jan 11, 9:30 pm IST until judging ends:

- **Allowed:** putting the sites back exactly as submitted (roll back, or redeploy the submitted
  commit), because the project must stay available and work as the video shows.
- **Not allowed:** new features, new copy, new numbers, a changed example, a new video or new
  Devpost text. Do not deploy anything that is not the submitted commit.
- **If something must change** (personal information is showing, a third party complains): take it down first if a person is affected,
  then write to support@devpost.com, say what changed and why, and keep the email.
- A fix for a real fault that the submitted build has is a grey area the rules do not cover. Ask
  support@devpost.com before deploying it.

At submission time, mark the commit: `git tag submitted-2027-01-11 && git push origin submitted-2027-01-11`,
and keep a copy of the four zips from `dist/zips/` somewhere outside this folder.

## Who to contact

- Challenge questions and any change after the deadline: support@devpost.com (the address the
  rules give).
- Hosting: Cloudflare's status page, https://www.cloudflarestatus.com; the dashboard's support
  link for account problems.
- The hourly check: GitHub's status page, https://www.githubstatus.com.

## Set up the outside monitor (once, about 10 minutes; your account)

Any free uptime service works, for example UptimeRobot or Better Stack. You create the account;
no code or key from this project goes into it.

1. Sign up with the email you want alerts on, and confirm it.
2. Add four monitors of type **HTTP(s)**, one per address in the table above, with the shortest
   interval the free plan offers.
3. If the service offers a keyword check, add one more monitor on https://cornernet.pages.dev that
   expects the word `CornerNet`, so a blank or wrong page counts as down.
4. Turn on email alerts for all of them (and the phone app's push alerts if you use it).
5. Test it: pause one monitor and point it at `https://cornernet.pages.dev/this-page-does-not-exist-404`
   with "expect status 200", confirm the alert arrives, then set it back.
6. During the judging week, keep the phone's sound on for that app or mailbox.

## Test the alert path (once, before Jan 8)

This proves a broken build opens the issue, without touching the live sites.

1. Make a deliberately broken build of CornerNet: `node build.mjs --env prod`, then delete
   `sites/cornernet/agent-manifest.json`, zip `sites/cornernet`, and upload the zip in Cloudflare
   as a **Preview** deployment (not Production). Note its address, such as
   `https://abc123.cornernet.pages.dev`. Run `node build.mjs` afterwards.
2. GitHub → Actions → Site check → Run workflow, with
   `{"cornernet":"https://abc123.cornernet.pages.dev"}` in the override box.
3. The run should fail, an issue "Site check failed" should open, and the email should arrive.
4. Run the workflow again with the box empty: it should pass and close the issue.
5. Delete the preview deployment in Cloudflare.

Done once on Dec 18, 2026 with the preview `alert-test.cornernet.pages.dev`: the run failed 3 of 44
checks, issue 1 opened, and the next normal run closed it.

Locally, the same check was shown to fail on Dec 18, 2026 for: a site that does not answer, the
wrong site at a shop's address, and a local build with one changed bread price (the ₹748 run
failed, everything else passed).
