# The 90-second demo video

One take is enough if the script is tight. The rule for this video: **state the
impossible thing first, prove it second, be honest third.** Judges watch dozens of these
and remember one number.

## Pre-flight (5 minutes)

1. `npm run dev`, open `http://localhost:3000/employer` and `/worker` in two windows.
2. Press **Reset demo** on the console. The worker screen should read **Rp 36.xxx** and
   counting — Rina is 90 minutes into her shift.
3. Browser zoom at 110% on the record machine, so the money is readable on a phone.
4. Close every other tab. The dev indicator is disabled in `next.config.ts`; do not
   start a server with build errors.
5. Record at 1920×1080, 30fps, cursor visible, no music under the voice until the last
   ten seconds.

## Script

| Time | On screen | Voice |
| --- | --- | --- |
| 0:00 | Landing page, the fee comparison card | "A laundry worker in Bandung earns twenty-four thousand rupiah an hour. Forty minutes in, she has earned sixteen thousand." |
| 0:07 | Zoom the two bars: Rp 2.500–6.500 vs Rp 0 | "No app will move sixteen thousand rupiah for her. The fee is a fifth of the money. So her wages wait for Saturday — and when cash runs out on Wednesday, she borrows." |
| 0:15 | Cut to `/employer` | "Cair removes the wait. Bu Sari runs a laundry with six staff. She funds a float once, from her own wallet — this is her money, set aside before any work happens, so this is settlement, not a loan." |
| 0:25 | Click **+ Rp 500.000**, feed updates | "That top-up is one Fiber invoice. The float is now the channel liquidity behind every wage on this screen." |
| 0:34 | Switch to `/worker?w=w_rina` | "This is Rina's phone. She is on shift, and her balance is already moving — every second, from the same function the server uses." |
| 0:42 | Let the counter tick. Point at the per-second line | "Six point seven rupiah a second. Not a projection — money she has already earned." |
| 0:50 | Tap **Rp 10.000**, tap **Tarik** | "She takes ten thousand. Right now. Mid-shift, without asking anyone." |
| 0:55 | Receipt: *Rp 10.000 masuk dalam 0,46 detik · biaya Rp 0* | "Under half a second. Zero fee. At an agent, that same withdrawal costs five thousand rupiah — half of what she just moved." |
| 1:02 | Cut to `/employer`, feed shows the same tx | "The owner sees the same payment, with the same hash. The books recompute themselves on every load: float equals top-ups minus payouts." |
| 1:10 | Worker screen: **Selesai kerja & cairkan sisa** | "At the end of the shift the remainder settles in one final payment. Nothing is held back, nothing is owed." |
| 1:17 | Terminal: `npm run rail:check` against the live node | "And this is not a mock-up rail. There is a real Fiber node behind this — v0.10.1 on testnet. It answers, it issues real invoices with real payment hashes." |
| 1:26 | Terminal shows *Insufficient balance: max outbound liquidity 0* | "The one thing we have not done is fund a channel — that needs testnet CKB from a browser faucet. The adapter is verified up to liquidity, and we say so instead of faking a receipt." |
| 1:35 | Landing page footer, the SIMULATED RAIL badge | "Every screen that moves money tells you which rail moved it. That badge is the honest part of this product." |
| 1:41 | End card: **Cair — gaji yang cair saat kamu kerja** | "Fifty-eight percent of Indonesian workers are paid like this. Fiber is the first rail where paying them to the minute is not absurd." |

## Two alternative openings if the fee comparison feels abstract

- **Open on the worker's hand.** A phone showing "Rp 16.000 earned". Then the agent's
  receipt: "biaya Rp 5.000". No words for three seconds.
- **Open on the sentence.** "She has already earned this money. She cannot have it."
  Then the cut to the counter.

## Do not do

- Do not show a fake success receipt while `CAIR_RAIL=simulated` without saying so. The
  badge is on screen for exactly this reason; if it is hidden in the frame, say it.
- Do not speed up the counter. Real time is the argument.
- Do not read the roadmap. The last ten seconds are for the one sentence that makes
  someone want to try it.
