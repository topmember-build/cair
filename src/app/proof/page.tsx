import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CairLogo } from "@/components/CairLogo";

export const metadata: Metadata = {
  title: "Proof: real testnet payments | Cair",
  description:
    "The hosted demo runs a simulated rail. These payments are real keysends on CKB testnet, settled by Cair's own Fiber adapter (fnn 0.10.1).",
};

const REPO = "https://github.com/topmember-build/cair";

type Fact = { k: string; v: ReactNode };

function Facts({ items }: { items: Fact[] }) {
  return (
    <dl className="proof-facts">
      {items.map((f) => (
        <div className="proof-fact" key={f.k}>
          <dt>{f.k}</dt>
          <dd>{f.v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Hash({ value }: { value: string }) {
  return (
    <span className="hash" title={value}>
      {value}
    </span>
  );
}

function Delta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span>{label}</span>
      <span className="mono">{value}</span>
    </div>
  );
}

export default function ProofPage() {
  return (
    <div className="page">
      <nav className="nav">
        <div className="wrap nav-inner">
          <Link className="brand" href="/">
            <CairLogo />
          </Link>
          <div className="nav-links nav-links-proof">
            <Link className="nav-link" href="/employer">
              Konsol pemilik
            </Link>
            <Link className="nav-link" href="/worker">
              Tampilan pekerja
            </Link>
            <span className="badge badge-amber">
              <span className="dot dot-amber" />
              SIMULATED RAIL
            </span>
          </div>
        </div>
      </nav>

      <main className="wrap">
        <header className="proof-hero">
          <div className="eyebrow">Proof / CKB testnet</div>
          <h1 className="h1" style={{ marginTop: 12, maxWidth: 980 }}>
            The demo is simulated. These payments are not.
          </h1>
          <p className="lede" style={{ maxWidth: 820 }}>
            On 14 December 2026 a local build of Cair switched to its real Fiber adapter
            (fnn 0.10.1) and sent keysends over funded CKB testnet channels. The hosted
            demo runs the simulated rail and says so on every screen. Everything below
            comes from the node, not from the mock.
          </p>
        </header>

        <section className="card card-pad" style={{ marginTop: 28 }}>
          <div className="proof-grid">
            <div className="proof-embed">
              <iframe
                src="https://www.youtube-nocookie.com/embed/yhuWsEsiudg"
                title="Cair demo video, 1 minute 45 seconds"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <div>
              <div className="eyebrow">The cut</div>
              <h2 className="h2" style={{ marginTop: 8, fontSize: 28 }}>
                Watch the 1-minute-45 demo.
              </h2>
              <p className="tiny" style={{ marginTop: 8 }}>
                English voiceover, Indonesian and English captions burned in. Every
                number printed on screen is one you can check on this page.
              </p>
              <div className="proof-chapters">
                <div>
                  <span className="mono">00:00</span> Wages that stream while you work
                </div>
                <div>
                  <span className="mono">00:12</span> Why small wages are stuck
                </div>
                <div>
                  <span className="mono">00:28</span> How Cair works: float, accrual,
                  settle
                </div>
                <div>
                  <span className="mono">00:48</span> Rina withdraws Rp 10.000 mid-shift
                </div>
                <div>
                  <span className="mono">01:06</span> The employer&apos;s side: 377 ms,
                  books balance
                </div>
                <div>
                  <span className="mono">01:29</span> Proof from the node, and what is
                  simulated
                </div>
              </div>
              <a
                className="link"
                href="https://youtu.be/yhuWsEsiudg"
                target="_blank"
                rel="noreferrer"
                style={{ display: "inline-block", marginTop: 14 }}
              >
                Open on YouTube
              </a>
            </div>
          </div>
        </section>

        <section className="card card-pad" style={{ marginTop: 28 }}>
          <div className="row-between" style={{ flexWrap: "wrap" }}>
            <div>
              <div className="eyebrow">Take in the video</div>
              <h2 className="h2" style={{ marginTop: 8, fontSize: 30 }}>
                Rp 10.000, 0,38 detik, Rp 0 fee
              </h2>
            </div>
            <span className="badge badge-mint">
              <span className="dot" />
              FIBER TESTNET / 1 CHANNEL
            </span>
          </div>

          <div className="proof-grid" style={{ marginTop: 20 }}>
            <figure style={{ margin: 0 }}>
              <img
                className="proof-shot"
                src="/proof/video-receipt.png"
                width={1920}
                height={1080}
                alt="Cair worker receipt for Rp 10.000 settled over one Fiber testnet channel, showing the payment hash and 0,38 detik"
              />
              <figcaption className="tiny" style={{ marginTop: 8 }}>
                Frame from the delivered cut. The receipt, the owner feed and the proof
                card all show the same hash.
              </figcaption>
            </figure>

            <Facts
              items={[
                { k: "Amount", v: "Rp 10.000 (1.000.000 shannons)" },
                {
                  k: "Latency",
                  v: "0,38 s in the app, 377 ms in the owner feed",
                },
                { k: "Fee", v: "Rp 0 (0x0)" },
                {
                  k: "Rail",
                  v: "one direct channel, ChannelReady, no pending channels",
                },
                {
                  k: "Float",
                  v: "Rp 1.500.000 to Rp 1.490.000, same ledger write",
                },
                {
                  k: "Channel move",
                  v: "A 39.992.990.000 to 39.991.990.000 shannons, B 7.010.000 to 8.010.000",
                },
                {
                  k: "Payment hash",
                  v: (
                    <Hash value="0xd85bf1f2281fce2ca45b8588f2403bd8f4db4e18026bd23125eb43a6c335156f" />
                  ),
                },
              ]}
            />
          </div>
        </section>

        <section style={{ marginTop: 40 }}>
          <div className="eyebrow">The same adapter, two more runs</div>
          <h2 className="h2" style={{ marginTop: 10 }}>
            A direct keysend and a routed one.
          </h2>
          <div className="proof-cards">
            <div className="card card-pad">
              <div className="eyebrow">Direct / A to B</div>
              <h3 className="h3" style={{ marginTop: 8 }}>
                Rp 25.000, 144 ms
              </h3>
              <p className="tiny" style={{ marginTop: 8 }}>
                One hop from the hub to the worker node. Status Success, fee 0x0.
              </p>
              <div className="proof-delta">
                <Delta label="A on A-B" value="-2.500.000 shannons" />
                <Delta label="B on A-B" value="+2.500.000 shannons" />
              </div>
              <div style={{ marginTop: 14 }}>
                <Hash value="0x25c3cc00f67e71af3f7a690227aa43240e2cdc0cb80c2333721d2e3820949b2f" />
              </div>
            </div>

            <div className="card card-pad">
              <div className="eyebrow">Routed / A to B to C</div>
              <h3 className="h3" style={{ marginTop: 8 }}>
                Rp 25.000, 455 ms
              </h3>
              <p className="tiny" style={{ marginTop: 8 }}>
                A has no channel to C. B forwards the full amount and ends net zero.
                Status Success, fee 0x0.
              </p>
              <div className="proof-delta">
                <Delta label="A on A-B" value="-2.500.000 shannons" />
                <Delta label="B on A-B" value="+2.500.000 shannons" />
                <Delta label="B on B-C" value="-2.500.000 shannons" />
                <Delta label="C on B-C" value="+2.500.000 shannons" />
                <Delta label="B net" value="0" />
              </div>
              <div style={{ marginTop: 14 }}>
                <Hash value="0x7f3a87894a10e82fbb3e9456bc159605e6517b2ab25375eebcb941ccb3121196" />
              </div>
            </div>
          </div>
        </section>

        <section style={{ marginTop: 24 }}>
          <div className="note-strip">
            <span className="dot" style={{ marginTop: 6 }} />
            <div>
              <strong>Recheck, 16 December 2026.</strong> After the unknown-outcome
              reconciliation change, the adapter was run again on the same channels: Rp
              25.000, 200 ms, status Success, fee 0x0, hash{" "}
              <span className="mono">0x26e6f2c8...fd320fb2</span>; the A-B channel moved
              by exactly 2.500.000 shannons. That covers the happy path after the
              refactor; no live timeout was forced. Record:{" "}
              <a
                className="link"
                href={`${REPO}/blob/main/docs/fiber-proof.md`}
                target="_blank"
                rel="noreferrer"
              >
                docs/fiber-proof.md
              </a>{" "}
              section 10.
            </div>
          </div>
        </section>

        <section className="split" style={{ marginTop: 40 }}>
          <div className="card card-pad">
            <div className="eyebrow">What this does not prove</div>
            <h2 className="h2" style={{ marginTop: 10, fontSize: 28 }}>
              The boundary, stated plainly.
            </h2>
            <ul className="proof-list">
              <li>
                <strong>Mainnet or independent operators.</strong> All three nodes were
                local fnn v0.10.1 processes we ran on testnet. The routed run proves
                forwarding across two channels, not pathfinding across a public graph or
                liquidity at scale.
              </li>
              <li>
                <strong>The employer float top-up over Fiber.</strong> With no
                employer-side node to pay an invoice, the real adapter refuses a top-up
                rather than credit money nobody sent. The take starts from a seeded
                float.
              </li>
              <li>
                <strong>Fiat cash-out, KYC, and a worker-hosted browser node.</strong>{" "}
                Those are roadmap and labelled in the app and the submission.
              </li>
              <li>
                <strong>Customer traffic and a private hosted demo.</strong> There are no
                users yet. The public site is one shared instance on a temporary database:
                any visitor can change the ledger, and a new instance reseeds it. The unit
                economics in the submission are a model, marked as a model.
              </li>
            </ul>
          </div>

          <div className="stack">
            <div className="card card-pad">
              <div className="eyebrow">Check it yourself</div>
              <code className="cmd">npm test</code>
              <p className="tiny" style={{ marginTop: 8 }}>
                44 tests: accrual, ledger, idempotency (including retries), cross-connection
                reservation, timeout reconciliation against a stub fnn node, the WIB day
                boundary, rail failure and reversal, and the one-shot simulated failure
                switch behind the button in the hosted owner console.
              </p>
              <code className="cmd" style={{ marginTop: 12 }}>
                node scripts/smoke.mjs
              </code>
              <p className="tiny" style={{ marginTop: 8 }}>
                End to end against a running server: double tap pays once, an
                over-withdrawal is refused, a shift settles once, the books balance.
              </p>
              <code className="cmd" style={{ marginTop: 12 }}>
                npm run rail:check
              </code>
              <p className="tiny" style={{ marginTop: 8 }}>
                What a running fnn node actually reports: identity, channels, peers.
              </p>
            </div>

            <div className="note-strip">
              <span className="dot" style={{ marginTop: 6 }} />
              <div>
                <strong>Raw records.</strong> Every number on this page is in the repo:{" "}
                <a
                  className="link"
                  href={`${REPO}/blob/main/docs/fiber-proof.md`}
                  target="_blank"
                  rel="noreferrer"
                >
                  docs/fiber-proof.md
                </a>{" "}
                and the JSON under <span className="mono">docs/proof/</span>.
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap row-between" style={{ flexWrap: "wrap" }}>
          <div>
            <strong style={{ color: "var(--ink)" }}>cair</strong>, earned wage streaming
            to the minute. Built for Show Me the Use Case, the Fiber Network hackathon
          </div>
          <div className="footer-links">
            <Link className="link" href="/">
              Home
            </Link>
            <Link className="link" href="/employer">
              Konsol
            </Link>
            <Link className="link" href="/worker">
              Pekerja
            </Link>
            <a className="link" href="https://youtu.be/yhuWsEsiudg" target="_blank" rel="noreferrer">
              Video
            </a>
            <a className="link" href={`${REPO}/blob/main/docs/submission.md`} target="_blank" rel="noreferrer">
              Submission
            </a>
            <a className="link" href={REPO} target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
