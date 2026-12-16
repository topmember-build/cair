export type RailSummary = {
  kind: string;
  reachable: boolean;
  nodeId: string | null;
  channelCount: number;
  note: string;
  failureArmed?: boolean;
};

/**
 * The rail badge is the honesty switch for the whole product: any screen that
 * shows money moving also says whether that movement was real. A node that is
 * up but has no funded channel is not able to pay, and the badge says so
 * rather than implying the money moved on a testnet.
 */
export function RailBadge({ rail }: { rail?: RailSummary | null }) {
  if (!rail) {
    return <span className="badge">rail: unknown</span>;
  }

  if (rail.kind !== "fnn") {
    return (
      <span className="badge badge-amber" title={rail.note}>
        <span className="dot dot-amber" />
        SIMULATED RAIL
      </span>
    );
  }

  if (!rail.reachable) {
    return (
      <span className="badge badge-coral" title={rail.note}>
        <span className="dot" />
        FIBER UNREACHABLE
      </span>
    );
  }

  if (rail.channelCount === 0) {
    return (
      <span className="badge badge-amber" title={rail.note}>
        <span className="dot dot-amber" />
        FIBER / NO CHANNEL
      </span>
    );
  }

  return (
    <span className="badge badge-mint" title={rail.note}>
      <span className="dot" />
      FIBER TESTNET / {rail.channelCount}
      {rail.channelCount === 1 ? " CHANNEL" : " CHANNELS"}
    </span>
  );
}
