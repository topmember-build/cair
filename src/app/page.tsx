import Link from "next/link";
import { CairLogo } from "@/components/CairLogo";
import { RailBadge } from "@/components/RailBadge";
import { getRail, type RailStatus } from "@/lib/rail";

export const dynamic = "force-dynamic";

export default async function Home() {
  let rail: RailStatus | null = null;
  try {
    rail = await getRail().status();
  } catch {
    rail = null;
  }

  return (
    <div className="page">
      <nav className="nav">
        <div className="wrap nav-inner">
          <Link className="brand" href="/">
            <CairLogo />
          </Link>
          <div className="nav-links nav-links-landing">
            <Link className="nav-link" href="/employer">
              Konsol pemilik
            </Link>
            <Link className="nav-link" href="/worker">
              Tampilan pekerja
            </Link>
            <Link className="nav-link" href="/proof">
              Proof
            </Link>
            <RailBadge rail={rail} />
          </div>
        </div>
      </nav>

      <main>
      <header className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="eyebrow">Show Me the Use Case / Fiber Network</div>
            <h1 className="h1">
              Gaji yang cair
              <br />
              saat kamu kerja.
            </h1>
            <p className="lede">
              Earned wage, streaming to the minute. A worker earns Rp 16.000 in forty
              minutes. Moving it through a bank or e-wallet costs a flat Rp 2.500-6.500,
              16 to 41 percent of the money. On Fiber it costs nothing and lands in
              under a second.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/employer">
                Buka konsol pemilik
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/worker">
                Coba sebagai pekerja
              </Link>
            </div>
            <div style={{ marginTop: 14, fontSize: 14 }}>
              <a
                className="link"
                href="https://youtu.be/yhuWsEsiudg"
                target="_blank"
                rel="noreferrer"
              >
                Tonton demo 1 menit 45 detik di YouTube
              </a>
            </div>
            <div className="hero-meta">
              <span>
                <strong>85,7 juta</strong> pekerja informal di Indonesia
              </span>
              <span>
                <strong>57,9%</strong> dari 147,98 juta pekerja (BPS, Agustus 2026)
              </span>
            </div>
          </div>

          <div className="card fee-card">
            <div className="fee-head">
              <div>
                <div className="stat-label">Biaya memindahkan Rp 10.000</div>
                <div className="h3" style={{ marginTop: 6 }}>
                  Hari ini, di Indonesia
                </div>
              </div>
            </div>

            <div className="fee-row">
              <div className="fee-row-top">
                <span>E-wallet / agen tarik tunai</span>
                <span>Rp 2.500-6.500</span>
              </div>
              <div className="fee-track">
                <div className="fee-fill fee-fill-bad" style={{ width: "64%" }} />
              </div>
            </div>

            <div className="fee-row">
              <div className="fee-row-top">
                <span>Fiber keysend</span>
                <span>Rp 0</span>
              </div>
              <div className="fee-track">
                <div className="fee-fill fee-fill-good" style={{ width: "2%" }} />
              </div>
            </div>

            <div className="fee-foot">
              A flat fee does not care how small the wage is. That is the entire reason
              daily and hourly workers are paid weekly, and why this product could not
              exist before Fiber.
            </div>
          </div>
        </div>
      </header>

      <section className="wrap" style={{ paddingTop: 8 }}>
        <div className="note-strip">
          <span className="dot" style={{ marginTop: 6 }} />
          <div>
            <strong>The name.</strong> In Indonesian, <em>cair</em> means liquid; of
            money it also means paid out. <em>Gaji cair</em> is wages that have landed,{" "}
            <em>mencairkan</em> is to cash out, and{" "}
            <em>Gaji yang cair saat kamu kerja</em> means &ldquo;wages that become liquid
            while you work.&rdquo; Earnings are made every second, but weekly payroll
            keeps them frozen; Cair makes what has already been earned liquid the moment
            it is earned.
          </div>
        </div>
      </section>

      <section className="wrap section" style={{ paddingTop: 40 }}>
        <div className="eyebrow">Cara kerja</div>
        <h2 className="h2" style={{ marginTop: 10 }}>
          Tiga langkah, satu saldo yang tidak pernah tidur.
        </h2>
        <div className="steps">
          <div className="step">
            <div className="step-n">01 / FLOAT</div>
            <h3>Pemilik mengisi saldo</h3>
            <p>
              The employer sets aside a float up front. Wages are reserved before they are
              earned. In this demo the float is seeded; the real top-up is the next
              integration. This is a settlement product, not a loan, so no credit licence
              and no interest.
            </p>
          </div>
          <div className="step">
            <div className="step-n">02 / ACCRUAL</div>
            <h3>Pekerja mulai kerja</h3>
            <p>
              Clock in at the shop. Earnings accrue per second from one pure function used
              by both the worker&apos;s screen and the server. The counter and the payout
              can never disagree.
            </p>
          </div>
          <div className="step">
            <div className="step-n">03 / SETTLE</div>
            <h3>Tarik, atau tunggu selesai</h3>
            <p>
              Withdraw any amount at any time, or let the end of the shift settle the
              remainder automatically. On the Fiber rail every payout is a real keysend to
              the worker&apos;s node. This hosted demo runs the simulated rail and says so in
              the badge, so nothing here leaves the app.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ paddingBottom: 24 }}>
        <div className="split">
          <div className="card card-pad">
            <div className="eyebrow">Kenapa Fiber</div>
            <h2 className="h2" style={{ marginTop: 10, fontSize: 28 }}>
              Bukan pembayaran yang lebih murah. Pembayaran yang sebelumnya tidak mungkin.
            </h2>
            <p className="lede" style={{ fontSize: 16 }}>
              Card rails charge a fixed fee per movement. Bank transfers batch and settle
              later. Layer 1 fees and confirmation times make micro-settlements absurd.
              Payment channels change the shape of the cost curve: the ten-thousandth
              payment of the day costs the same as the first: nothing.
            </p>
            <dl className="kv">
              <dt>Primitives</dt>
              <dd>
                Fiber channels, invoices and keysend. The adapter can carry a UDT script
                (RUSD); a hosted hub node and a browser node are road map, not shipped.
              </dd>
              <dt>Reserve</dt>
              <dd>Employer float, reserved before work begins</dd>
              <dt>Close-out</dt>
              <dd>Shift-end auto-settlement; weekly receipt on CKB (road map)</dd>
            </dl>
          </div>

          <div className="stack">
            <div className="note-strip">
              <span className="dot dot-amber" style={{ marginTop: 6 }} />
              <div>
                <strong>What is real in this build.</strong> Float accounting, accrual,
                the ledger, idempotent payouts and direct Fiber keysend are real code with
                tests. Seeded float top-up, fiat cash-out and KYC are road map and are
                labelled as such. This hosted demo runs the simulated rail.{" "}
                <Link className="link" href="/proof">
                  See the real testnet payments
                </Link>
                .
              </div>
            </div>
            <div className="note-strip">
              <span className="dot dot-amber" style={{ marginTop: 6 }} />
              <div>
                <strong>Hosted demo data.</strong> The public site runs on a serverless
                instance with a temporary database, so a new instance reseeds the shop.
                It is also one shared instance: every visitor changes the same ledger,
                and another visitor&apos;s top-ups or withdrawals persist until a new
                instance starts. Press <strong>Mulai kerja</strong> on the worker screen
                if Rina is off shift. The Dockerfile plus a volume is the persistent path.
              </div>
            </div>
            <div className="note-strip">
              <span className="dot" style={{ marginTop: 6 }} />
              <div>
                <strong>Who pays.</strong> The employer: Rp 5.000 per active worker per
                month, or 0.5% of withdrawn volume. Workers never pay, and never wait for
                payday.
              </div>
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
            <a
              className="link"
              href="https://youtu.be/yhuWsEsiudg"
              target="_blank"
              rel="noreferrer"
            >
              Video
            </a>
            <Link className="link" href="/proof">
              Proof
            </Link>
            <a
              className="link"
              href="https://github.com/topmember-build/cair"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
            <RailBadge rail={rail} />
            <span className="tiny">
              {rail?.kind === "fnn"
                ? "fnn v0.10.1 / CKB testnet"
                : "simulated rail / no node connected"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
