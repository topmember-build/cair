"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CairLogo } from "@/components/CairLogo";
import { RailBadge, type RailSummary } from "@/components/RailBadge";
import { formatIDR } from "@/lib/money";
import { useApi } from "@/lib/useApi";
import type { EmployerView } from "@/lib/store";

type Health = {
  ok: boolean;
  checks: Array<{ name: string; ok: boolean; detail: string }>;
};

type EmployerPayload = EmployerView & {
  rail: RailSummary;
  health: Health;
  database: "file" | "temporary" | "memory" | "unopened";
  resetEnabled: boolean;
  now: number;
};

type FeedEvent = {
  id: string;
  direction: "in" | "out";
  amountSen: number;
  at: number;
  title: string;
  sub: string;
  failed?: boolean;
  paying?: boolean;
  payoutId?: string;
};

export default function EmployerPage() {
  const { data, error, refetch } = useApi<EmployerPayload>("/api/employer", 5000);
  const [busy, setBusy] = useState<number | null>(null);
  const [togglingFailure, setTogglingFailure] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const wasArmedRef = useRef(false);

  const workers = data?.workers ?? [];

  // Once the armed test has been consumed (or disarmed elsewhere), replace
  // the "next withdrawal will fail" notice so it never contradicts the card.
  useEffect(() => {
    const armed = !!data?.rail?.failureArmed;
    if (wasArmedRef.current && !armed) {
      setToast((current) =>
        current?.kind === "ok" && current.text.startsWith("Uji aktif.")
          ? { kind: "ok", text: "Uji selesai: rail menolak, dana dikembalikan." }
          : current,
      );
    }
    wasArmedRef.current = armed;
  }, [data?.rail?.failureArmed]);

  const avgRate = useMemo(() => {
    if (workers.length === 0) return 0;
    return Math.round(
      workers.reduce((sum, w) => sum + w.worker.ratePerHourSen, 0) / workers.length,
    );
  }, [workers]);

  const feed = useMemo<FeedEvent[]>(() => {
    if (!data) return [];
    const events: FeedEvent[] = [];

    for (const topup of data.topups) {
      if (topup.status !== "paid") continue;
      events.push({
        id: `t_${topup.id}`,
        direction: "in",
        amountSen: topup.amountSen,
        at: topup.createdAt,
        title: "Saldo float diisi",
        sub:
          topup.txRef === "0xseed"
            ? "Saldo awal demo"
            : topup.rail === "fnn" && topup.txRef
              ? `Fiber / ${topup.txRef.slice(0, 10)}...`
              : topup.txRef
                ? `Simulasi / ${topup.txRef.slice(0, 10)}...`
                : "Simulasi",
      });
    }

    for (const state of workers) {
      for (const payout of state.history) {
        const paying = payout.status === "paying";
        events.push({
          id: `p_${payout.id}`,
          payoutId: payout.id,
          paying,
          direction: "out",
          amountSen: payout.amountSen,
          at: payout.createdAt,
          title:
            payout.status === "failed"
              ? `Gagal bayar ${state.worker.name}`
              : paying
                ? `Menunggu konfirmasi / ${state.worker.name}`
                : `${payout.kind === "settle" ? "Sisa shift" : "Tarik"} / ${state.worker.name}`,
          sub:
            payout.status === "failed"
              ? "Gagal di rail / dana dikembalikan"
              : paying
                ? `${payout.txRef?.slice(0, 10) ?? "tanpa hash"}... / belum pasti`
                : `${payout.latencyMs ?? 0} ms / ${payout.txRef?.slice(0, 10) ?? ""}...`,
          failed: payout.status === "failed",
        });
      }
    }

    return events.sort((a, b) => b.at - a.at).slice(0, 8);
  }, [data, workers]);

  async function checkPayout(payoutId: string) {
    setToast(null);
    try {
      const res = await fetch(`/api/payouts/${payoutId}/reconcile`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memeriksa status");
      const payout = json.payout as { status: string };
      setToast({
        kind: payout.status === "paying" ? "bad" : "ok",
        text:
          payout.status === "paid"
            ? "Node mengonfirmasi pembayaran masuk."
            : payout.status === "failed"
              ? "Node melaporkan gagal. Reservasi sudah dikembalikan."
              : "Masih menunggu konfirmasi node. Coba lagi sebentar.",
      });
      await refetch();
    } catch (err) {
      setToast({ kind: "bad", text: (err as Error).message });
    }
  }

  async function topUp(amountRupiah: number) {
    setBusy(amountRupiah);
    setToast(null);
    try {
      const res = await fetch("/api/employer/topup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amountRupiah, idempotencyKey: crypto.randomUUID() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal mengisi saldo");
      setToast({
        kind: "ok",
        text: `Float bertambah ${formatIDR(amountRupiah * 100)}. Saldo ${formatIDR(json.floatSen)}`,
      });
      await refetch();
    } catch (err) {
      setToast({ kind: "bad", text: (err as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function toggleFailure(armed: boolean) {
    setTogglingFailure(true);
    setToast(null);
    try {
      const res = await fetch("/api/demo/fail-next", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ armed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal mengatur uji");
      await refetch();
      setToast({
        kind: "ok",
        text: armed
          ? "Uji aktif. Tarikan pekerja berikutnya akan gagal dan dananya dikembalikan."
          : "Uji dibatalkan. Tarikan berjalan normal.",
      });
    } catch (err) {
      setToast({ kind: "bad", text: (err as Error).message });
    } finally {
      setTogglingFailure(false);
    }
  }

  async function resetDemo() {
    const res = await fetch("/api/demo/reset", { method: "POST" });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setToast({
        kind: "bad",
        text: json?.error?.message ?? "Reset is disabled on this deployment.",
      });
      return;
    }
    setToast({ kind: "ok", text: "Demo direset ke kondisi awal." });
    await refetch();
  }

  return (
    <div className="page">
      <nav className="nav">
        <div className="wrap nav-inner">
          <Link className="brand" href="/">
            <CairLogo />
          </Link>
          <div className="nav-links">
            <Link className="nav-link" href="/worker">
              Tampilan pekerja
            </Link>
            <RailBadge rail={data?.rail} />
          </div>
        </div>
      </nav>

      <main className="wrap appbar">
        <div className="appbar-row">
          <div>
            <div className="eyebrow">Konsol pemilik</div>
            <div className="shop-name">{data?.employer.name ?? "Memuat..."}</div>
            <div className="tiny">
              {data?.employer.city ? `${data.employer.city}, ` : ""}
              {workers.length} pekerja, tarif rata-rata {formatIDR(avgRate)}/jam
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="btn btn-primary"
              disabled={busy !== null}
              onClick={() => topUp(500_000)}
            >
              {busy === 500_000 ? "Mengirim..." : "+ Rp 500.000"}
            </button>
            <button
              className="btn btn-ghost"
              disabled={busy !== null}
              onClick={() => topUp(1_000_000)}
            >
              {busy === 1_000_000 ? "Mengirim..." : "+ Rp 1.000.000"}
            </button>
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat">
            <div className="stat-label">Saldo float</div>
            <div className="stat-value">{formatIDR(data?.floatSen ?? 0)}</div>
            <div className="stat-hint">Terkunci untuk upah, bukan pinjaman</div>
          </div>
          <div className="stat">
            <div className="stat-label">Sedang bekerja</div>
            <div className="stat-value">
              {data?.activeCount ?? 0}
              <span style={{ fontSize: 16, color: "var(--ink-50)" }}> / {workers.length}</span>
            </div>
            <div className="stat-hint">Berjalan per detik</div>
          </div>
          <div className="stat">
            <div className="stat-label">Dibayar hari ini</div>
            <div className="stat-value">{formatIDR(data?.paidTodaySen ?? 0)}</div>
            <div className="stat-hint">Sejak 00.00 WIB: penarikan + sisa shift</div>
          </div>
          <div className="stat">
            <div className="stat-label">Biaya ke pekerja</div>
            <div className="stat-value">Rp 0</div>
            <div className="stat-hint">
              {data?.rail?.kind === "fnn"
                ? "Fiber keysend; routing fees, if any, are employer-side"
                : "On the Fiber rail; this hosted demo is simulated"}
            </div>
          </div>
        </div>

        {toast ? (
          <div
            className={`toast ${toast.kind === "ok" ? "toast-ok" : "toast-bad"}`}
            style={{ marginTop: 16 }}
            aria-live="polite"
          >
            {toast.text}
          </div>
        ) : null}
        {error ? (
          <div className="toast toast-bad" style={{ marginTop: 16 }}>
            {error}
          </div>
        ) : null}

        <div className="split">
          <div className="card" style={{ overflow: "hidden" }}>
            <div className="panel-head">
              <div>
                <div className="h3">Tim hari ini</div>
                <div className="tiny">Klik nama untuk membuka tampilan pekerja</div>
              </div>
              <span className="badge">{workers.length} orang</span>
            </div>
            <div className="table-scroll">
              <table className="table">
                <thead>
                  <tr>
                    <th>Pekerja</th>
                    <th>Status</th>
                    <th>Penghasilan shift</th>
                    <th>Bisa ditarik</th>
                  </tr>
                </thead>
                <tbody>
                  {workers.map((state) => (
                    <tr key={state.worker.id}>
                      <td>
                        <Link
                          className="who"
                          href={`/worker?w=${state.worker.id}`}
                          style={{ textDecoration: "none", color: "inherit" }}
                        >
                          <span className="avatar">{state.worker.name.slice(0, 1)}</span>
                          <span>
                            <span className="who-name">{state.worker.name}</span>
                            <span className="who-role" style={{ display: "block" }}>
                              {state.worker.role}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td>
                        {state.shift ? (
                          <span className="badge badge-mint">
                            <span className="dot dot-live" />
                            bekerja
                          </span>
                        ) : (
                          <span className="badge">istirahat</span>
                        )}
                      </td>
                      <td className="num">{formatIDR(state.accruedSen)}</td>
                      <td className="num-mint">{formatIDR(state.availableSen)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="stack">
            <div className="card" style={{ overflow: "hidden" }}>
              <div className="panel-head">
                <div className="h3">Arus kas</div>
                <span className="tiny">terbaru</span>
              </div>
              <div className="feed">
                {feed.length === 0 ? (
                  <div className="feed-item">
                    <span className="tiny">Belum ada pergerakan.</span>
                  </div>
                ) : (
                  feed.map((event) => (
                    <div
                      className={`feed-item ${event.failed ? "feed-item-failed" : ""}`}
                      key={event.id}
                    >
                      <span
                        className={`feed-icon ${
                          event.direction === "in" ? "feed-icon-in" : "feed-icon-out"
                        }`}
                      >
                        {event.failed ? "!" : event.direction === "in" ? "+" : "-"}
                      </span>
                      <span className="feed-main">
                        <span className="feed-title" style={{ display: "block" }}>
                          {event.title}
                        </span>
                        <span className="tiny">{event.sub}</span>
                      </span>
                      <span
                        className="num"
                        style={{
                          marginLeft: "auto",
                          color: event.failed ? "var(--coral)" : "var(--ink)",
                          textDecoration: event.failed ? "line-through" : "none",
                        }}
                      >
                        {formatIDR(event.amountSen)}
                      </span>
                      {event.paying && event.payoutId ? (
                        <button
                          className="chip"
                          style={{ padding: "4px 10px", fontSize: 11, marginLeft: 8 }}
                          disabled={busy !== null}
                          onClick={() => checkPayout(event.payoutId as string)}
                        >
                          Cek status
                        </button>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>

            {data?.rail?.kind === "simulated" ? (
              <div
                className={`card card-pad rail-test ${data.rail.failureArmed ? "rail-test-armed" : ""}`}
              >
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <div className="eyebrow">Uji pembatalan</div>
                    <div className="h3" style={{ marginTop: 8 }}>
                      Gagalkan tarikan berikutnya
                    </div>
                  </div>
                  <span
                    className={`badge ${data.rail.failureArmed ? "badge-coral" : ""}`}
                    aria-live="polite"
                  >
                    <span className="dot dot-amber" />
                    {data.rail.failureArmed ? "AKAN GAGAL" : "SIAP"}
                  </span>
                </div>
                <p className="tiny" style={{ marginTop: 10 }}>
                  Satu kali, hanya di rail simulasi. Float disisihkan lebih dulu, rail
                  menolak, lalu jurnal pembalik mengembalikan dananya. Baris gagal tetap
                  tercatat di riwayat dan arus kas.
                </p>
                {data.rail.failureArmed ? (
                  <div className="rail-test-live" role="status">
                    <strong>Berikutnya gagal.</strong> Buka{" "}
                    <Link
                      className="link"
                      href="/worker?w=w_rina"
                      target="_blank"
                      rel="noreferrer"
                    >
                      tampilan pekerja
                    </Link>{" "}
                    di tab baru, lalu tekan Tarik. Saldo Rina tidak berkurang.
                  </div>
                ) : null}
                <button
                  className="btn btn-ghost btn-block"
                  style={{ marginTop: 12 }}
                  disabled={togglingFailure || busy !== null}
                  aria-pressed={!!data.rail.failureArmed}
                  onClick={() => toggleFailure(!data.rail?.failureArmed)}
                >
                  {togglingFailure
                    ? "Mengatur..."
                    : data.rail.failureArmed
                      ? "Batalkan uji"
                      : "Uji: gagalkan penarikan berikutnya"}
                </button>
              </div>
            ) : null}

            <div className={`health ${data?.health.ok === false ? "health-bad" : ""}`}>
              <span className={`dot ${data?.health.ok === false ? "" : ""}`} />
              {data?.health.ok === false
                ? `Buku kas bermasalah: ${
                    data.health.checks.find((c) => !c.ok)?.name ?? "periksa sebelum demo"
                  }.`
                : "Buku kas seimbang: float = isi saldo - pembayaran, dan upah dibayar <= penghasilan."}
            </div>

            {data?.database && data.database !== "file" ? (
              <div className="note-strip">
                <span className="dot dot-amber" style={{ marginTop: 6 }} />
                <div>
                  <strong>Demo data is {data.database}.</strong> A new server instance
                  reseeds the shop; the ledger does not persist across instances. Run the
                  Dockerfile with a volume for a persistent demo.
                </div>
              </div>
            ) : null}

            <div className="note-strip">
              <span className="dot dot-amber" style={{ marginTop: 6 }} />
              <div>
                <strong>One shared demo instance.</strong> Every visitor changes the same
                ledger, so another visitor&apos;s top-ups, withdrawals or armed test persist
                until a new instance starts. If Rina is off shift, open{" "}
                <Link className="link" href="/worker?w=w_rina">
                  tampilan pekerja
                </Link>{" "}
                and press <strong>Mulai kerja</strong>.
              </div>
            </div>

            <div className="note-strip">
              <span className="dot" style={{ marginTop: 6 }} />
              <div>
                <strong>Why the float has to exist.</strong> Every payout is checked
                against earned wages <em>and</em> against the funded float. A worker can
                never withdraw money the shop has not set aside, so this never turns into
                hidden credit.
              </div>
            </div>

            {data?.resetEnabled ? (
              <button className="btn btn-ghost btn-block" onClick={resetDemo}>
                Reset demo
              </button>
            ) : null}
          </div>
        </div>
      </main>

      <footer className="footer">
        <div className="wrap row-between" style={{ flexWrap: "wrap" }}>
          <span className="tiny">
            Simulasi biaya: tarik tunai e-wallet Rp 2.500-6.500 per transaksi; Fiber
            keysend Rp 0 di rail Fiber.
          </span>
          <span className="tiny">
            {data?.rail?.kind === "fnn"
              ? "fnn v0.10.1 / CKB testnet"
              : "simulated rail / no node connected"}
          </span>
        </div>
      </footer>
    </div>
  );
}
