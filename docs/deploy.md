# Deploying Cair

Cair is a stock Next.js app with one non-stock dependency: it keeps its ledger in
SQLite via `node:sqlite`, so it needs a **Node 24+** runtime. There is no build step
beyond `next build`, no database to provision, and no secret required to boot.

```bash
npm install
npm run build      # verified clean
npm start          # http://localhost:3000
```

## Vercel (what we used)

1. **Import the repo.** Open <https://vercel.com/new> and choose
   `topmember-build/cair`. Framework preset *Next.js* is detected. Leave build and
   output settings alone.
2. **Node version.** `package.json` pins `"engines": { "node": "24.x" }`. Node 24 is
   the first LTS where `node:sqlite` runs without a flag; on Node 22 the app would
   fail at import with `ERR_UNKNOWN_BUILTIN_MODULE`. If the project was created
   before this pin, set *Settings > General > Node.js Version* to 24.x and redeploy.
3. **Region.** Choose Singapore (`sin1`) under *Settings > Functions > Region*; that is
   the sensible choice for an Indonesian product, and the default US region adds
   ~200 ms to every request for no reason.
4. **Environment variables.** None are required. The defaults are:

   | Variable | Default | Meaning |
   | --- | --- | --- |
   | `CAIR_RAIL` | `simulated` | `fnn` switches to a real node; the UI badge changes with it |
   | `CAIR_DB` | `.data/cair.db`, then the temp dir, then memory | where the ledger lives |
   | `FNN_RPC_URL` | `http://127.0.0.1:8227` | only read when `CAIR_RAIL=fnn` |
   | `FNN_ASSET` | `ckb` | `RUSD` or `ckb`; a UDT selects the asset script. No FX conversion in this build (1 sen = 1 smallest unit) |

   Do **not** set `CAIR_RAIL=fnn` on Vercel: the node runs on a laptop, and a
   deployed function cannot reach `127.0.0.1`. The app would show **FIBER
   UNREACHABLE**, which is honest but makes the demo look broken.

5. **Deploy**, then open `/` and click through to `/employer` and `/worker`.

### What "persistent" means on Vercel

Vercel has no writable disk outside `/tmp`, and `/tmp` belongs to one function
instance. `src/lib/db.ts` therefore falls back from `.data/cair.db` to the temp
directory and seeds the demo shop on first use. The consequence, stated plainly:

- A judge clicking the link gets a **fresh, correctly seeded demo**: funded float,
  Rina 90 minutes into a shift, on whatever instance answers first.
- Within that instance everything behaves: withdrawals reserve, settle, and appear
  in the owner's feed.
- That instance is **shared by every visitor**: another visitor's top-up, withdrawal
  or armed failure test is the state the next visitor sees, until the instance is
  recycled or a new one answers. If Rina is off shift, press **Mulai kerja**.
- If the instance is recycled, an idle visitor may land on a different instance and
  see the demo reset. **Reset demo** makes that a supported action rather than a
  surprise (off in production unless `CAIR_ALLOW_RESET=1`).

That is fine for a judged demo and wrong for a product. For an honest deploy, run
the app where it owns a disk:

```bash
docker build -t cair .
docker run -p 3000:3000 -v cair-data:/app/.data cair
```

`CAIR_DB=/app/.data/cair.db` inside the `Dockerfile` keeps the ledger across
restarts. Any host with a volume works: Railway, Fly, Render, a VPS.

One caveat, stated because we have not earned the right to state it otherwise:
**there is no Docker on the machine this was built on, so the image is written but
not run.** `npm ci && npm run build && npm start` on Node 24 is what was actually
verified. If the image matters, run those two commands once before trusting them.

## Checking a deploy

```bash
curl -s https://use-cair.vercel.app/api/health
```

```json
{ "ok": true, "database": "temporary", "rail": { "kind": "simulated", ... }, "checks": [ ... ] }
```

`ok: true` means the ledger balances: float = top-ups - payouts, nothing stuck in
flight, and no worker paid more than they earned. If it is `false`, the deploy is
broken in a way a judge would find. Do not submit it. `database: "temporary"` is
expected on Vercel and means the shop reseeds on a new instance.

## After deploying

- Put the URL in `docs/submission.md` and in the CKBoost form.
- Record the video against the **deployed** URL if the laptop is not on the same
  screen as the judge; otherwise record locally, where timings are predictable.
- Keep `CAIR_RAIL=simulated` on this host. No Fiber node is reachable from Vercel; the
  real keysend proof was run locally and is recorded in `docs/fiber-proof.md`. The badge
  is the product's honesty mechanism; do not hide it in the edit.
