/**
 * Payment rail abstraction.
 *
 * `SimulatedRail` is the default: it is deterministic, needs no node, and every
 * surface that uses it renders a "SIMULATED RAIL" badge. `FnnRail` talks to a
 * real Fiber node's JSON-RPC (fnn v0.10.1) and is selected with CAIR_RAIL=fnn.
 *
 * Nothing outside this file knows how money actually moves.
 *
 * The fnn shapes below are taken from the node's own RPC reference
 * (crates/fiber-lib/src/rpc/README.md at v0.10.1):
 *   - every u128 travels as a hex string  ("0x2710", not 10000)
 *   - send_payment returns a session that starts `Inflight`; the result must be
 *     polled with get_payment until it leaves `Inflight`
 *   - new_invoice returns { invoice_address, invoice: { payment_hash, ... } }
 *   - node_info carries pubkey/node_name/version, not a channel count
 */
export type RailKind = "simulated" | "fnn";

export type PayoutRequest = {
  workerId: string;
  amountSen: number;
  reference: string;
  targetPubkey: string | null;
};

export type PayoutResult = {
  txRef: string;
  latencyMs: number;
};

export type DepositRequest = {
  employerId: string;
  amountSen: number;
  reference: string;
};

export type DepositResult = {
  txRef: string;
  latencyMs: number;
};

export type RailStatus = {
  kind: RailKind;
  reachable: boolean;
  nodeId: string | null;
  channelCount: number;
  note: string;
  /** Simulated rail only: the next payout attempt is armed to fail once. */
  failureArmed?: boolean;
};

/**
 * What the rail says about a payment it was asked to send.
 * `pending` means the node has not settled it yet; ask again later.
 */
export type PaymentOutcome = "paid" | "failed" | "pending";

export interface PaymentRail {
  readonly kind: RailKind;
  payout(request: PayoutRequest): Promise<PayoutResult>;
  deposit(request: DepositRequest): Promise<DepositResult>;
  status(): Promise<RailStatus>;
  /**
   * Optional: ask the rail what happened to a payment we sent. Used to resolve
   * a payout whose outcome is unknown (a timeout, a crash between the rail
   * call and the ledger update). Without it an unknown stays unknown.
   */
  lookupPayment?(paymentHash: string): Promise<PaymentOutcome>;
}

/**
 * The node refused the request: a JSON-RPC error came back. Nothing was sent,
 * so this is a known failure and the reservation may be reversed.
 */
export class RailRpcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RailRpcError";
  }
}

/**
 * We sent (or tried to send) a payment and never learned its outcome: the
 * request timed out, the connection dropped, or the node kept reporting the
 * payment as in flight past our deadline. This is NOT a failure. Money may have
 * moved, so the caller must keep the reservation and reconcile by hash; the
 * hash is null only when the send request itself never answered.
 */
export class RailUnknownError extends Error {
  constructor(
    message: string,
    readonly paymentHash: string | null = null,
  ) {
    super(message);
    this.name = "RailUnknownError";
  }
}

/** A CKB script, as fnn expects it: the shape of a UDT type script. */
export type CkbScript = {
  code_hash: string;
  hash_type: string;
  args: string;
};

/**
 * RUSD on CKB testnet, as whitelisted in fnn v0.10.1's own testnet config.
 * It is the asset we would settle wages in: a dollar-denominated unit does not
 * move under a worker's feet between clock-in and withdrawal.
 */
export const RUSD_TESTNET: CkbScript = {
  code_hash: "0x1142755a044bf2ee358cba9f2da187ce928c91cd4dc8692ded0337efa677d21a",
  hash_type: "type",
  args: "0x878fcc6f1f08d48e87bb1c3b3d5083f23f8a39c5d5c764f253b55b998526439b",
};

function hex(value: number): string {
  return `0x${Math.max(0, Math.trunc(value)).toString(16)}`;
}

function fakeTxRef(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `0x${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SimulatedRail implements PaymentRail {
  readonly kind = "simulated" as const;
  private failNextPayout = false;

  constructor(
    private readonly opts: {
      /** 0 = never fail. CAIR_SIM_FAIL_RATE=1 exercises the reversal path. */
      failureRate?: number;
      minLatencyMs?: number;
      maxLatencyMs?: number;
    } = {},
  ) {}

  private async latency(): Promise<number> {
    const min = this.opts.minLatencyMs ?? 190;
    const max = this.opts.maxLatencyMs ?? 480;
    const ms = Math.round(min + Math.random() * (max - min));
    await sleep(ms);
    return ms;
  }

  private maybeFail(): void {
    const rate = this.opts.failureRate ?? 0;
    if (rate > 0 && Math.random() < rate) {
      throw new Error("simulated channel failure: no route with enough capacity");
    }
  }

  /** One-shot switch for the owner console. Not random, not sticky. */
  armFailureOnce(): void {
    this.failNextPayout = true;
  }

  disarmFailure(): void {
    this.failNextPayout = false;
  }

  failureArmed(): boolean {
    return this.failNextPayout;
  }

  async payout(_request: PayoutRequest): Promise<PayoutResult> {
    // Consume at call time: the attempt that arrives while armed fails, even
    // if the owner disarms before the simulated latency finishes.
    const forceFail = this.failNextPayout;
    if (forceFail) this.failNextPayout = false;
    const latencyMs = await this.latency();
    if (forceFail) {
      throw new Error("simulated channel failure: no route with enough capacity");
    }
    this.maybeFail();
    return { txRef: fakeTxRef(), latencyMs };
  }

  async deposit(_request: DepositRequest): Promise<DepositResult> {
    const latencyMs = await this.latency();
    this.maybeFail();
    return { txRef: fakeTxRef(), latencyMs };
  }

  async status(): Promise<RailStatus> {
    return {
      kind: "simulated",
      reachable: true,
      nodeId: "sim-hub-node",
      channelCount: 1,
      note: "Simulated rail. No Fiber node is connected; every movement is labelled SIMULATED in the UI.",
      failureArmed: this.failNextPayout,
    };
  }
}

type PaymentStatus = "Created" | "Inflight" | "Success" | "Failed";

type PaymentResult = {
  payment_hash: string;
  status: PaymentStatus;
  failed_error?: string | null;
  fee?: string;
};

type NodeInfo = {
  pubkey?: string;
  node_name?: string | null;
  version?: string;
  addresses?: string[];
  channel_count?: string;
  peers_count?: string;
};

function fromHex(value: string | undefined | null): number {
  if (!value) return 0;
  return Number.parseInt(value, 16) || 0;
}

/**
 * Real Fiber node adapter (fnn v0.10.1), JSON-RPC over HTTP.
 *
 * This is the only file that knows a method name or a payload shape. If the
 * node disagrees with us, exactly one file changes, and `npm run rail:check`
 * prints the node's own answer so the mismatch is found in seconds.
 */
export type FnnRailOptions = {
  /** One JSON-RPC request. Default 30s. */
  callTimeoutMs?: number;
  /** Poll interval while a payment is in flight. Default 120ms. */
  pollMs?: number;
  /** How long to wait for a sent payment to settle. Default 30s. */
  settleTimeoutMs?: number;
};

export class FnnRail implements PaymentRail {
  readonly kind = "fnn" as const;

  constructor(
    private readonly rpcUrl = process.env.FNN_RPC_URL ?? "http://127.0.0.1:8227",
    private readonly hubPubkey = process.env.FNN_HUB_PUBKEY ?? null,
    /** null pays in CKB (shannons); a script pays in that UDT's smallest unit. */
    private readonly udt: CkbScript | null = null,
    private readonly opts: FnnRailOptions = {},
  ) {}

  private async call<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    // fnn v0.10.1 wraps every named-parameter method one level deeper than a
    // bare JSON-RPC call: the envelope is params: { params: { ...fields } }.
    // Verified against a live testnet node: a flat object is rejected with
    // "missing field `params`".
    const res = await fetch(this.rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method,
        params: { params },
      }),
      signal: AbortSignal.timeout(this.opts.callTimeoutMs ?? 30_000),
    });
    const body = (await res.json()) as {
      result?: T;
      error?: { code: number; message: string };
    };
    if (body.error) throw new RailRpcError(`${method}: ${body.error.message} (${body.error.code})`);
    if (body.result === undefined) throw new RailRpcError(`${method}: empty result`);
    return body.result;
  }

  /**
   * Sends and then *waits*. A payment that is still `Inflight` is not money
   * that arrived, and telling a worker it landed before it did is worse than
   * making her wait another 200ms.
   */
  async payout(request: PayoutRequest): Promise<PayoutResult> {
    if (!request.targetPubkey) {
      throw new Error("worker has no Fiber pubkey: cannot keysend");
    }
    const started = Date.now();
    // No FX conversion happens here: the ledger's integer is sent as the
    // asset's smallest unit (1 sen = 1 unit). With CKB the proof discloses that
    // demo mapping; a priced UDT would need a rate source and is not claimed.
    const params: Record<string, unknown> = {
      target_pubkey: request.targetPubkey,
      amount: hex(request.amountSen),
      keysend: true,
      timeout: hex(30),
    };
    if (this.udt) params.udt_type_script = this.udt;

    let sent: PaymentResult;
    try {
      sent = await this.call<PaymentResult>("send_payment", params);
    } catch (error) {
      // A JSON-RPC error means the node answered and refused the request, so
      // nothing was sent and the caller may reverse. Anything else (timeout,
      // reset, lost response) may have been accepted: unknown, not failed.
      if (error instanceof RailRpcError) throw error;
      throw new RailUnknownError(
        `send_payment did not answer: ${(error as Error).message}`,
        null,
      );
    }

    let status = sent.status;
    let hash = sent.payment_hash;
    let failure = sent.failed_error ?? null;

    // fnn returns as soon as the session exists. Poll until it settles.
    const settleTimeoutMs = this.opts.settleTimeoutMs ?? 30_000;
    const deadline = started + settleTimeoutMs;
    try {
      while (status === "Inflight" || status === "Created") {
        if (Date.now() > deadline) {
          throw new RailUnknownError(
            `send_payment: still in flight after ${settleTimeoutMs}ms`,
            hash,
          );
        }
        await sleep(this.opts.pollMs ?? 120);
        const current = await this.call<PaymentResult>("get_payment", { payment_hash: hash });
        status = current.status;
        hash = current.payment_hash ?? hash;
        failure = current.failed_error ?? failure;
      }
    } catch (error) {
      if (error instanceof RailUnknownError) throw error;
      // We sent a payment and hold its hash, but cannot read the outcome now.
      // Calling it failed would be a guess; keep the hash for reconciliation.
      throw new RailUnknownError(
        `get_payment did not answer: ${(error as Error).message}`,
        hash,
      );
    }

    if (status !== "Success") {
      throw new Error(`payment ${status.toLowerCase()}: ${failure ?? "no route"}`);
    }
    return { txRef: hash, latencyMs: Date.now() - started };
  }

  /** Asks the node what happened to a payment this adapter sent earlier. */
  async lookupPayment(paymentHash: string): Promise<PaymentOutcome> {
    const current = await this.call<PaymentResult>("get_payment", { payment_hash: paymentHash });
    if (current.status === "Success") return "paid";
    if (current.status === "Failed") return "failed";
    return "pending";
  }

  /**
   * A top-up needs an employer-side node to pay the invoice, and this build
   * does not ship one. Creating an invoice is not receiving money, so this
   * refuses instead of crediting a float nobody paid. The seeded float is what
   * the payout proof uses.
   */
  async deposit(_request: DepositRequest): Promise<DepositResult> {
    throw new Error(
      "float top-up is simulated in this build: the node can issue an invoice, " +
        "but there is no employer-side node to pay it. Use the seeded float for the payout demo.",
    );
  }

  async status(): Promise<RailStatus> {
    try {
      const info = await this.call<NodeInfo>("node_info", {});
      return {
        kind: "fnn",
        reachable: true,
        nodeId: info.pubkey ?? this.hubPubkey,
        channelCount: fromHex(info.channel_count),
        note: `${info.node_name ?? "fnn"} ${info.version ?? ""}, ${fromHex(info.peers_count)} peers at ${this.rpcUrl}`,
      };
    } catch (error) {
      return {
        kind: "fnn",
        reachable: false,
        nodeId: this.hubPubkey,
        channelCount: 0,
        note: `Cannot reach ${this.rpcUrl}: ${(error as Error).message}`,
      };
    }
  }
}

/** Reads FNN_UDT_SCRIPT (JSON) or FNN_ASSET=RUSD|ckb. */
function configuredAsset(): CkbScript | null {
  const raw = process.env.FNN_UDT_SCRIPT;
  if (raw) {
    try {
      return JSON.parse(raw) as CkbScript;
    } catch {
      throw new Error("FNN_UDT_SCRIPT must be a JSON {code_hash,hash_type,args}");
    }
  }
  const named = (process.env.FNN_ASSET ?? "").toLowerCase();
  if (named === "rusd") return RUSD_TESTNET;
  if (named === "" || named === "ckb") return null;
  throw new Error(`Unknown FNN_ASSET "${named}". Use RUSD, ckb, or set FNN_UDT_SCRIPT`);
}

let cached: PaymentRail | null = null;

export function getRail(): PaymentRail {
  if (cached) return cached;
  const kind = (process.env.CAIR_RAIL ?? "simulated").toLowerCase();
  if (kind === "fnn") {
    cached = new FnnRail(
      process.env.FNN_RPC_URL ?? "http://127.0.0.1:8227",
      process.env.FNN_HUB_PUBKEY ?? null,
      configuredAsset(),
    );
  } else {
    cached = new SimulatedRail({
      failureRate: Number(process.env.CAIR_SIM_FAIL_RATE ?? "0"),
      minLatencyMs: Number(process.env.CAIR_SIM_MIN_MS ?? "190"),
      maxLatencyMs: Number(process.env.CAIR_SIM_MAX_MS ?? "480"),
    });
  }
  return cached;
}

/** Test seam: forget the cached rail so a new environment is picked up. */
export function resetRail(): void {
  cached = null;
}

/**
 * Arms or disarms the one-shot payout failure on the simulated rail.
 * Returns the new state, or null when the active rail is a real node.
 */
export function setSimulatedFailure(armed: boolean): boolean | null {
  const rail = getRail();
  if (!(rail instanceof SimulatedRail)) return null;
  if (armed) rail.armFailureOnce();
  else rail.disarmFailure();
  return rail.failureArmed();
}
