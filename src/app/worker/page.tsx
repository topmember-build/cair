"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CairLogo } from "@/components/CairLogo";
import { RailBadge, type RailSummary } from "@/components/RailBadge";
import { accruedSen } from "@/lib/accrual";
import { keyForWithdrawal, type PendingWithdrawal } from "@/lib/idempotency";
import { formatIDR, formatNumber, parseRupiahInput } from "@/lib/money";
import { useApi } from "@/lib/useApi";
import type { Payout, WorkerState } from "@/lib/store";

type WorkerPayload = WorkerState & { rail: RailSummary; now: number };

/** "0,38" for a 380 ms payment. Indonesian decimals use a comma. */
function seconds(ms: number): string {
  return (ms / 1000).toFixed(2).replace(".", ",");
}
type Bootstrap = {
  workers: Array<{ id: string; name: string; role: string; ratePerHourSen: number }>;
};

const CHIPS = [5_000, 10_000, 25_000];

export default function WorkerPage() {
  const [workerId, setWorkerId] = useState("w_rina");
  const [now, setNow] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [customText, setCustomText] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "ok" | "bad"; text: string } | null>(null);
  const [receipt, setReceipt] = useState<Payout | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const withdrawButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const pendingWithdrawalRef = useRef<PendingWithdrawal | null>(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("w");
    if (param) setWorkerId(param);
  }, []);

  const { data, error, refetch } = useApi<WorkerPayload>(`/api/worker/${workerId}`, 5000);
  const { data: boot } = useApi<Bootstrap>("/api/bootstrap", 30_000);

  const shift = data?.shift ?? null;
  const shiftId = shift?.id ?? null;
  const rate = data?.worker.ratePerHourSen ?? 0;

  // Tick only while a shift is open. The ticker is the same pure function the
  // server uses, so there is nothing to "sync", just a clock.
  useEffect(() => {
    if (!shiftId) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [shiftId]);

  useEffect(() => {
    if (!receipt) return;
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setReceipt(null);
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialog.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      const previous = lastFocusRef.current;
      // The withdraw button is disabled while the request is in flight, so the
      // browser has already blurred it by the time the dialog opens. Fall back
      // to it explicitly so closing the receipt always returns the user there.
      if (previous && previous !== document.body && document.contains(previous)) {
        previous.focus();
      } else {
        withdrawButtonRef.current?.focus();
      }
    };
  }, [receipt]);

  const clock = now || data?.now || 0;

  const liveAccrued = useMemo(() => {
    if (!data) return 0;
    if (!shift) return data.accruedSen;
    return accruedSen(rate, shift, clock);
  }, [data, shift, rate, clock]);

  const earnedNow = (data?.earnedSen ?? 0) + (liveAccrued - (data?.accruedSen ?? 0));
  const available = Math.max(
    0,
    earnedNow - (data?.paidSen ?? 0) - (data?.inFlightSen ?? 0),
  );
  const allSen = Math.floor(available / 100) * 100;
  const defaultAmount = Math.min(10_000 * 100, allSen);
  const customTyped = customText.trim() !== "";
  const customSen = customTyped ? parseRupiahInput(customText) : null;
  const customInvalid = customTyped && customSen === null;
  const amount = customTyped ? (customSen ?? 0) : Math.min(selected ?? defaultAmount, allSen);
  const exceedsAvailable = customTyped && customSen !== null && customSen > allSen;
  const canWithdraw =
    !!data && available > 0 && !busy && amount > 0 && amount <= allSen;

  async function withdraw() {
    if (!data || amount <= 0 || amount > allSen) return;
    setBusy(true);
    setToast(null);
    // One key per withdrawal intent: a retry of the same worker and amount
    // reuses the key, so a response lost after the rail paid is replayed
    // instead of paying twice. Only a terminal answer drops the intent.
    const intent = keyForWithdrawal(
      pendingWithdrawalRef.current,
      workerId,
      amount,
      () => crypto.randomUUID(),
    );
    pendingWithdrawalRef.current = intent;
    let keepIntent = true;
    try {
      const res = await fetch(`/api/worker/${workerId}/payout`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amountSen: intent.amountSen, idempotencyKey: intent.key }),
      });
      const json = await res.json();
      if (!res.ok) {
        const code = json?.error?.code;
        if (code === "rail_failed") {
          keepIntent = false;
          await refetch();
          setToast({
            kind: "bad",
            text: "Rail menolak pembayaran. Saldo sudah dikembalikan penuh; tidak ada yang hilang.",
          });
          return;
        }
        if (code === "rail_unknown") {
          // The node did not answer. Keep the intent key and the reservation:
          // a fresh withdrawal before the hash is reconciled could pay twice.
          await refetch();
          setToast({
            kind: "bad",
            text: "Status pembayaran belum pasti. Jangan tarik ulang; tekan Cek status di riwayat.",
          });
          return;
        }
        if (res.status < 500) keepIntent = false;
        throw new Error(json?.error?.message ?? "Gagal mengirim");
      }
      const payout = json.payout as Payout;
      // A replay of an in-flight request is not a receipt yet. Only a paid
      // payout closes the intent and opens the proof dialog.
      if (payout.status !== "paid") {
        throw new Error("Pembayaran belum selesai. Coba lagi sebentar.");
      }
      keepIntent = false;
      // Keep the proof on screen: the full payment hash is the difference
      // between a demo of a receipt and the receipt.
      setReceipt(payout);
      setToast(null);
      setSelected(null);
      setCustomText("");
      await refetch();
    } catch (err) {
      // A network error or a failed body parse is ambiguous: the payment may
      // have succeeded. Pin the attempted amount so the retry sends the same
      // request and reuses the same key.
      if (keepIntent && !customTyped) setSelected(intent.amountSen);
      setToast({ kind: "bad", text: (err as Error).message });
    } finally {
      if (!keepIntent) pendingWithdrawalRef.current = null;
      setBusy(false);
    }
  }

  /** Ask the rail what happened to a payment whose outcome was unknown. */
  async function checkPayout(payoutId: string) {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(`/api/payouts/${payoutId}/reconcile`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Gagal memeriksa status");
      const payout = json.payout as Payout;
      if (payout.status === "paid") {
        setReceipt(payout);
        setToast(null);
      } else if (payout.status === "failed") {
        setToast({ kind: "ok", text: "Rail melaporkan gagal. Dana sudah dikembalikan penuh." });
      } else {
        setToast({ kind: "bad", text: "Masih menunggu konfirmasi node. Coba lagi sebentar." });
      }
      await refetch();
    } catch (err) {
      setToast({ kind: "bad", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function shiftAction(action: "start" | "stop") {
    setBusy(true);
    setToast(null);
    try {
      const res = await fetch(`/api/worker/${workerId}/shift`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.error?.code === "rail_failed") {
          await refetch();
          setToast({
            kind: "bad",
            text:
              action === "stop"
                ? "Shift selesai, tetapi pembayaran sisa gagal di rail. Saldo tetap bisa ditarik; tidak ada yang hilang."
                : "Rail menolak pembayaran. Saldo sudah dikembalikan penuh.",
          });
          return;
        }
        if (json?.error?.code === "rail_unknown") {
          await refetch();
          setToast({
            kind: "bad",
            text:
              action === "stop"
                ? "Shift selesai, tetapi pembayaran sisa belum pasti. Jangan ulangi; tekan Cek status di riwayat."
                : "Status pembayaran belum pasti. Jangan tarik ulang; tekan Cek status di riwayat.",
          });
          return;
        }
        throw new Error(json?.error?.message ?? "Gagal");
      }
      if (action === "stop") {
        const settled = json.settled as Payout | null;
        setToast({
          kind: "ok",
          text: settled
            ? `Shift selesai. Sisa ${formatIDR(settled.amountSen)} masuk otomatis.`
            : "Shift selesai. Tidak ada sisa yang perlu dibayar.",
        });
      } else {
        setToast({ kind: "ok", text: "Shift dimulai. Penghasilan mulai berjalan." });
      }
      await refetch();
    } catch (err) {
      setToast({ kind: "bad", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  const initials = (data?.worker.name ?? "R").slice(0, 1).toUpperCase();
  const history = data?.history ?? [];
  const isRealRail = data?.rail?.kind === "fnn" && data.rail.reachable;

  return (
    <div className="page">
      <nav className="nav">
        <div className="wrap nav-inner">
          <Link className="brand" href="/">
            <CairLogo />
          </Link>
          <div className="nav-links">
            <Link className="nav-link" href="/employer">
              Konsol pemilik
            </Link>
            <RailBadge rail={data?.rail} />
          </div>
        </div>
      </nav>

      <main className="wrap worker-stage">
        <div className="worker-copy">
          <div className="eyebrow">Tampilan pekerja</div>
          <h2 className="h2" style={{ marginTop: 10 }}>
            Money she has already earned should not wait for payday.
          </h2>
          <p>
            Rina earns Rp 24.000 an hour. Ninety minutes into her shift she has earned
            Rp 36.000, and she can take any part of it right now, without asking the
            owner, without a loan, and without a fee.
          </p>
          <p>
            Nothing here is a credit line. The money is already reserved in the
            employer&apos;s float before the work starts; a withdrawal is only the moment
            that reserved money is settled. On the Fiber rail it lands in the worker&apos;s
            own node; this hosted demo runs the simulated rail.
          </p>

          <div style={{ marginTop: 22, maxWidth: 320 }}>
            <label className="stat-label" htmlFor="worker">
              Lihat sebagai
            </label>
            <select
              id="worker"
              className="select"
              style={{ marginTop: 8 }}
              value={workerId}
              onChange={(event) => {
                setWorkerId(event.target.value);
                setSelected(null);
                setCustomText("");
                pendingWithdrawalRef.current = null;
                setToast(null);
              }}
            >
              {(boot?.workers ?? []).map((worker) => (
                <option key={worker.id} value={worker.id}>
                  {worker.name} ({worker.role})
                </option>
              ))}
            </select>
          </div>

          <dl className="kv">
            <dt>Tarif</dt>
            <dd>{formatIDR(rate)} / jam</dd>
            <dt>Status shift</dt>
            <dd>{shift ? "Sedang bekerja" : "Belum ada shift berjalan"}</dd>
            <dt>Sudah diterima</dt>
            <dd>{formatIDR(data?.paidSen ?? 0)}</dd>
            <dt>Biaya tarik</dt>
            <dd>Rp 0, tanpa minimum</dd>
          </dl>

          <p className="tiny" style={{ marginTop: 14, maxWidth: 340 }}>
            Shared demo: every visitor changes the same ledger, so the balance may
            reflect another visitor&apos;s last action. If Rina is off shift, press{" "}
            <strong>Mulai kerja</strong>. A new server instance reseeds the shop.
          </p>

          {error ? (
            <div className="toast toast-bad" style={{ marginTop: 18 }}>
              {error}
            </div>
          ) : null}
        </div>

        <div className="phone-shell">
          <div className="phone">
            <div className="phone-top">
              <div className="phone-person">
                <div className="phone-avatar">{initials}</div>
                <div>
                  <div className="phone-name">{data?.worker.name ?? "Memuat..."}</div>
                  <div className="phone-role">
                    {data?.worker.role ?? ""} / {formatIDR(rate)}/jam
                  </div>
                </div>
                <div style={{ marginLeft: "auto" }}>
                  {shift ? (
                    <span className="badge badge-mint">
                      <span className="dot dot-live" />
                      Bekerja
                    </span>
                  ) : (
                    <span className="badge">Istirahat</span>
                  )}
                </div>
              </div>
            </div>

            <div className="phone-body">
              <div className="earned-label">Bisa ditarik sekarang</div>
              <div className="big-money">
                <small>Rp</small>
                {formatNumber(available)}
              </div>
              <div className="rate-line">
                <span className="dot dot-live" />
                <span>
                  naik sekitar Rp {((rate / 100) / 3600).toFixed(1).replace(".", ",")} per detik,
                  sudah diterima {formatIDR(data?.paidSen ?? 0)}
                </span>
              </div>

              <div className="chips">
                {CHIPS.map((rupiah) => {
                  const value = rupiah * 100;
                  const disabled = value > allSen;
                  return (
                    <button
                      key={rupiah}
                      className="chip"
                      data-active={!customTyped && selected === value}
                      disabled={disabled}
                      onClick={() => {
                        setCustomText("");
                        setSelected(value);
                      }}
                    >
                      {formatNumber(value)}
                    </button>
                  );
                })}
                <button
                  className="chip"
                  data-active={!customTyped && selected !== null && selected >= allSen && allSen > 0}
                  disabled={allSen <= 0}
                  onClick={() => {
                    setCustomText("");
                    setSelected(allSen);
                  }}
                >
                  Semua
                </button>
              </div>

              <label className="stat-label custom-label" htmlFor="custom-amount">
                Atau tulis nominal lain (Rp)
              </label>
              <div className="custom-amount">
                <span>Rp</span>
                <input
                  id="custom-amount"
                  className="input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder={formatNumber(defaultAmount)}
                  value={customText}
                  aria-invalid={customInvalid || exceedsAvailable}
                  onChange={(event) => {
                    setCustomText(event.target.value);
                    setSelected(null);
                    setToast(null);
                  }}
                />
              </div>

              {customInvalid || exceedsAvailable ? (
                <div className="custom-error" role="alert">
                  {customInvalid
                    ? "Nominal tidak valid. Tulis angka rupiah, misalnya 7500."
                    : `Maksimal yang bisa ditarik sekarang ${formatIDR(allSen)}.`}
                </div>
              ) : null}

              {data?.rail?.failureArmed ? (
                <div className="phone-test" role="status">
                  <strong>Uji pembatalan aktif.</strong> Tarikan berikutnya akan gagal
                  di rail dan saldo tetap utuh.
                </div>
              ) : null}

              {shift || available > 0 ? (
                <button
                  className="btn btn-mint btn-lg btn-block"
                  ref={withdrawButtonRef}
                  disabled={!canWithdraw || amount <= 0}
                  onClick={withdraw}
                >
                  {busy ? "Mengirim..." : `Tarik ${formatIDR(amount)}`}
                </button>
              ) : null}

              <div className="phone-note">
                {shift
                  ? "Masuk ke dompetmu dalam < 1 detik, biaya Rp 0"
                  : available > 0
                    ? "Sisa upah shift sebelumnya masih bisa ditarik"
                    : "Mulai shift untuk menghitung penghasilan per detik"}
              </div>

              {toast ? (
                <div
                  className={`toast ${toast.kind === "ok" ? "toast-ok" : "toast-bad"}`}
                  aria-live="polite"
                >
                  {toast.text}
                </div>
              ) : null}

              {shift ? (
                <button
                  className="btn btn-ghost btn-block"
                  style={{ marginTop: 10 }}
                  disabled={busy}
                  onClick={() => shiftAction("stop")}
                >
                  Selesai kerja &amp; cairkan sisa
                </button>
              ) : (
                <button
                  className="btn btn-primary btn-block"
                  style={{ marginTop: 10 }}
                  disabled={busy}
                  onClick={() => shiftAction("start")}
                >
                  Mulai kerja
                </button>
              )}

              <div className="history">
                <div className="stat-label" style={{ marginBottom: 6 }}>
                  Riwayat
                </div>
                {history.length === 0 ? (
                  <div className="tiny" style={{ padding: "10px 0" }}>
                    Belum ada penarikan.
                  </div>
                ) : (
                  history.slice(0, 6).map((item) => (
                    <div className="hist-item" key={item.id}>
                      <div className="hist-left">
                        <span
                          className="hist-amount"
                          style={item.status === "failed" ? { color: "var(--coral)" } : undefined}
                        >
                          {item.status === "failed" ? "Gagal / dikembalikan" : formatIDR(item.amountSen)}
                        </span>
                        <span className="hist-meta">
                          {item.kind === "settle" ? "Sisa shift" : "Tarik manual"} /{" "}
                          {new Date(item.createdAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                            timeZone: "Asia/Jakarta",
                          })}{" "}
                          WIB
                          {item.latencyMs ? ` / ${seconds(item.latencyMs)} detik` : ""}
                          {item.status === "paying" ? " / menunggu konfirmasi" : ""}
                        </span>
                      </div>
                      {item.status === "paying" ? (
                        <button
                          className="chip"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                          disabled={busy}
                          onClick={() => checkPayout(item.id)}
                        >
                          Cek status
                        </button>
                      ) : (
                        <span className="mono muted">
                          {item.txRef
                            ? `${item.txRef.slice(0, 8)}...`
                            : item.status === "failed"
                              ? "dibatalkan"
                              : "menunggu"}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {receipt ? (
        <div className="receipt-overlay" onClick={() => setReceipt(null)}>
          <div
            className="receipt-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            tabIndex={-1}
            ref={dialogRef}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="receipt-head">
              <div className="receipt-check" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12.5l5.2 5.2L20 6.8" />
                </svg>
              </div>
              <div>
                <div className="eyebrow">
                  {isRealRail ? "Pembayaran Fiber terkirim" : "Pembayaran simulasi terkirim"}
                </div>
                <div className="receipt-title" id="receipt-title">
                  {formatIDR(receipt.amountSen)}
                </div>
                <div className="receipt-sub">
                  Masuk dalam {seconds(receipt.latencyMs ?? 0)} detik / biaya Rp 0
                </div>
              </div>
            </div>

            <div className="receipt-grid">
              <div>
                <div className="stat-label">Rail</div>
                <div style={{ marginTop: 6 }}>
                  <RailBadge rail={data?.rail} />
                </div>
              </div>
              <div>
                <div className="stat-label">Status</div>
                <div className="receipt-strong">Terselesaikan</div>
              </div>
            </div>

            <div className="receipt-hash">
              <div className="stat-label">Payment hash</div>
              <code>{receipt.txRef ?? "menunggu"}</code>
            </div>

            <div className="receipt-note">
              {isRealRail
                ? "Keysend nyata di CKB testnet. Saldo channel bergerak sebesar jumlah ini."
                : "Pembayaran disimulasikan. Tidak ada dana nyata yang bergerak di layar ini."}
            </div>

            <button
              className="btn btn-primary btn-block"
              ref={closeButtonRef}
              onClick={() => setReceipt(null)}
            >
              Tutup bukti
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
