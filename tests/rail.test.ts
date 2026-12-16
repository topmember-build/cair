import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { FnnRail, RailUnknownError } from "../src/lib/rail";

type Reply = { result?: unknown; error?: { code: number; message: string } };
type Handler = (
  method: string,
  params: Record<string, unknown>,
  n: number,
) => Reply | Promise<Reply>;

type FakeNode = {
  url: string;
  calls: Array<{ method: string; params: Record<string, unknown> }>;
  close: () => Promise<void>;
};

const open: FakeNode[] = [];

/** A tiny stand-in for fnn's JSON-RPC endpoint, including the nested params envelope. */
async function fakeNode(handler: Handler): Promise<FakeNode> {
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as {
      id?: number;
      method: string;
      params?: { params?: Record<string, unknown> };
    };
    const params = body.params?.params ?? {};
    calls.push({ method: body.method, params });
    const reply = await handler(body.method, params, calls.length);
    if (res.destroyed) return;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, ...reply }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const node: FakeNode = {
    url: `http://127.0.0.1:${port}`,
    calls,
    close: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => resolve());
      }),
  };
  open.push(node);
  return node;
}

afterEach(async () => {
  while (open.length > 0) await open.pop()?.close();
});

const PAYOUT = {
  workerId: "w_rina",
  amountSen: 1_000_000,
  reference: "payout-1",
  targetPubkey: "0xworker",
};

describe("rail: FnnRail payout", () => {
  it("polls an in-flight payment to Success using fnn's params envelope", async () => {
    const node = await fakeNode((method, _params, n) => {
      if (method === "send_payment") {
        return { result: { payment_hash: "0xabc", status: "Inflight" } };
      }
      return {
        result: {
          payment_hash: "0xabc",
          status: n >= 4 ? "Success" : "Inflight",
          fee: "0x0",
        },
      };
    });
    const rail = new FnnRail(node.url, null, null, { pollMs: 1, settleTimeoutMs: 2000 });
    const result = await rail.payout(PAYOUT);

    expect(result.txRef).toBe("0xabc");
    expect(node.calls[0].method).toBe("send_payment");
    expect(node.calls[0].params).toMatchObject({
      target_pubkey: "0xworker",
      amount: "0xf4240",
      keysend: true,
      timeout: "0x1e",
    });
    expect(node.calls[1].method).toBe("get_payment");
    expect(node.calls[1].params).toEqual({ payment_hash: "0xabc" });
    expect(node.calls.filter((c) => c.method === "get_payment").length).toBe(3);
  });

  it("treats a JSON-RPC refusal as a known failure", async () => {
    const node = await fakeNode(() => ({ error: { code: -32000, message: "no route" } }));
    const rail = new FnnRail(node.url, null, null, { pollMs: 1, settleTimeoutMs: 500 });
    const error = await rail.payout(PAYOUT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(RailUnknownError);
    expect((error as Error).message).toMatch(/send_payment: no route/);
  });

  it("treats a Failed payment as a failure, not an unknown", async () => {
    const node = await fakeNode(() => ({
      result: { payment_hash: "0xdef", status: "Failed", failed_error: "no route" },
    }));
    const rail = new FnnRail(node.url, null, null, { pollMs: 1, settleTimeoutMs: 500 });
    const error = await rail.payout(PAYOUT).catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(RailUnknownError);
    expect((error as Error).message).toMatch(/payment failed: no route/);
  });

  it("reports an in-flight timeout as unknown, carrying the hash", async () => {
    const node = await fakeNode((method) =>
      method === "send_payment"
        ? { result: { payment_hash: "0xfeed", status: "Inflight" } }
        : { result: { payment_hash: "0xfeed", status: "Inflight" } },
    );
    const rail = new FnnRail(node.url, null, null, { pollMs: 5, settleTimeoutMs: 40 });
    const error = await rail.payout(PAYOUT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RailUnknownError);
    expect((error as RailUnknownError).paymentHash).toBe("0xfeed");
  });

  it("reports an unanswered send as unknown with no hash", async () => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await fakeNode(async () => {
      await held;
      return { result: {} };
    });
    const node = open[open.length - 1];
    const rail = new FnnRail(node.url, null, null, { callTimeoutMs: 60 });
    const error = await rail.payout(PAYOUT).catch((e: unknown) => e);
    release();
    expect(error).toBeInstanceOf(RailUnknownError);
    expect((error as RailUnknownError).paymentHash).toBeNull();
  });

  it("reports an unreadable poll as unknown with the hash, not as a failure", async () => {
    const node = await fakeNode((method) =>
      method === "send_payment"
        ? { result: { payment_hash: "0xbeef", status: "Inflight" } }
        : { error: { code: -32000, message: "temporary node error" } },
    );
    const rail = new FnnRail(node.url, null, null, { pollMs: 1, settleTimeoutMs: 500 });
    const error = await rail.payout(PAYOUT).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RailUnknownError);
    expect((error as RailUnknownError).paymentHash).toBe("0xbeef");
  });

  it("reads a payment's outcome back from the node", async () => {
    const statuses: Record<string, string> = {
      "0x1": "Success",
      "0x2": "Failed",
      "0x3": "Inflight",
    };
    const node = await fakeNode((_method, params) => ({
      result: { payment_hash: params.payment_hash, status: statuses[String(params.payment_hash)] },
    }));
    const rail = new FnnRail(node.url);
    expect(await rail.lookupPayment("0x1")).toBe("paid");
    expect(await rail.lookupPayment("0x2")).toBe("failed");
    expect(await rail.lookupPayment("0x3")).toBe("pending");
  });
});
