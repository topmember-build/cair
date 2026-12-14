# The demo video (about 100 seconds)

One take is enough if the script is tight. The rule for this video: **state the
impossible thing first, prove it second, be honest third.** Judges watch dozens of these
and remember one number.

## Pre-flight (5 minutes)

1. Node A is running with a `ChannelReady` channel to node B, and the app is started with
   `CAIR_RAIL=fnn`, `FNN_RPC_URL=http://127.0.0.1:8227` and
   `CAIR_DEMO_PUBKEY=<B pubkey>`. Confirm with `npm run rail:check`.
2. Open `http://localhost:3000/employer` and `/worker` in two windows.
3. Press **Reset demo** on the console. The worker screen should read **Rp 36.xxx** and
   counting. Rina is 90 minutes into her shift.
4. Browser zoom at 110% on the record machine, so the money is readable on a phone.
5. Close every other tab. The dev indicator is disabled in `next.config.ts`; do not
   start a server with build errors.
6. Record at 1920x1080, 30fps, cursor visible, no music under the voice until the last
   ten seconds.

## Script

| Time | On screen | Voice |
| --- | --- | --- |
| 0:00 | Landing page, the fee comparison card | "A laundry worker in Bandung earns twenty-four thousand rupiah an hour. Mid-shift, she has already earned thirty-six thousand." |
| 0:07 | Zoom the two bars: Rp 2.500-6.500 vs Rp 0 | "No app will move that money a few thousand rupiah at a time. On ten thousand, the flat fee is up to sixty-five percent. So her wages wait for Saturday, and when cash runs out on Wednesday, she borrows." |
| 0:15 | Cut to `/employer` | "Cair removes the wait. Bu Sari runs a laundry with six staff. She funds a float once, from her own wallet. This is her money, set aside before any work happens, so this is settlement, not a loan." |
| 0:25 | Point at the float card, **Rp 1.500.000** | "Bu Sari set this float aside before the shift. The bank top-up is the one simulated step in this build; the payout you are about to see is not." |
| 0:34 | Switch to `/worker?w=w_rina` | "This is Rina's phone. She is on shift, and her balance is already moving, every second, from the same function the server uses." |
| 0:42 | Let the counter tick. Point at the per-second line | "Six point seven rupiah a second. Not a projection: money she has already earned." |
| 0:50 | Tap **Rp 10.000**, tap **Tarik** | "She takes ten thousand. Right now. Mid-shift, without asking anyone." |
| 0:55 | Receipt: *Rp 10.000 masuk di bawah 1 detik. Biaya Rp 0* | "Under a second. Zero fee. At an agent, that same withdrawal costs five thousand rupiah, half of what she just moved." |
| 1:02 | Cut to `/employer`, feed shows the same tx | "The owner sees the same payment, with the same hash. The books recompute themselves on every load: float equals top-ups minus payouts." |
| 1:10 | Worker screen: **Selesai kerja & cairkan sisa** | "At the end of the shift the remainder settles in one final payment. Nothing is held back, nothing is owed." |
| 1:17 | Terminal: `npm run rail:check`; `list_channels` shows `ChannelReady` | "This is not a mock-up rail. A real Fiber node, v0.10.1 on CKB testnet, with a funded channel to the worker's node." |
| 1:27 | Worker receipt from the take, zoomed: its own hash and latency, **FIBER TESTNET / 1 CHANNEL** | "That receipt is a real keysend from this take: its own payment hash, zero fee, and the channel balance moved by exactly the amount paid. One hop, testnet. We say that too." |
| 1:36 | Employer feed with the same hash; footer `fnn v0.10.1 / CKB testnet` | "The hosted demo runs the simulated rail and shows that badge. This run does not." |
| 1:43 | End card: **Cair: gaji yang cair saat kamu kerja** | "Nearly fifty-eight percent of Indonesian workers are informal. Fiber is the first rail where paying them to the minute is not absurd." |

## Two alternative openings if the fee comparison feels abstract

- **Open on the worker's hand.** A phone showing "Rp 16.000 earned". Then the agent's
  receipt: "biaya Rp 5.000". No words for three seconds.
- **Open on the sentence.** "She has already earned this money. She cannot have it."
  Then the cut to the counter.

## Do not do

- Do not show a fake success receipt while `CAIR_RAIL=simulated` without saying so. The
  badge is on screen for exactly this reason; if it is hidden in the frame, say it.
- Do not call this take multi-hop or mainnet. The recording is one direct channel on
  testnet; the separate routed run (A -> B -> C) is documented in `fiber-proof.md` and
  is not in this video.
- Do not read the archived `0x25c3...` hash over the take's receipt. The take produces
  its own hash and latency; read those off the screen. The archived direct and routed
  runs are in `fiber-proof.md`.
- Do not speed up the counter. Real time is the argument.
- Do not read the roadmap. The last ten seconds are for the one sentence that makes
  someone want to try it.
