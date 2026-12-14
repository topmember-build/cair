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
              Earned wage, streaming to the minute. A worker earns Rp 2.300 in half an
              hour. No bank or e-wallet will move that amount, because the flat fee is
              larger than the wage. On Fiber it costs nothing and lands in under a second.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary btn-lg" href="/employer">
                Buka konsol pemilik
              </Link>
              <Link className="btn btn-ghost btn-lg" href="/worker">
                Coba sebagai pekerja
              </Link>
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
              The employer funds the float once, over a Fiber channel. Wages are reserved
              before they are earned. This is a settlement product, not a loan, so no
              credit licence and no interest.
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
              remainder automatically. Every movement is a real Fiber payment to the
              worker&apos;s own node.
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
                Fiber channels, invoices, keysend, UDT (RUSD), hosted hub node, browser
                node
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
                <strong>What is real in this build.</strong> Float, accrual, ledger,
                idempotent payouts and the browser wire are real code with tests. Fiat
                cash-out, the employer&apos;s bank top-up and KYC are mocked road-map items
                and are labelled as such in the product.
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
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <RailBadge rail={rail} />
            <span className="tiny">fnn v0.10.1 / CKB testnet</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
