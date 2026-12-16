# The demo video

Delivered cut: **1:44.9**, 1920x1080, 30 fps, H.264 + AAC, English voiceover,
and burned-in bilingual captions: Indonesian on top, English underneath. Hosted
copy: <https://youtu.be/yhuWsEsiudg>. The cut
and the underlying shots are unchanged from the silent master; the captions are
burned on top of the picture.

The rule stays the same: **state the impossible thing first, prove it second,
be honest third.** The hosted demo is simulated. This footage is a local build
against `fnn 0.10.1` on CKB testnet, one direct channel. The video says both, on
screen, twice.

Every shot moves. The cards are rendered frame by frame at 3840x2160 with their
animations stepped from a paused clock, so counters, bars and typing land on
exact frames. Every camera move is applied on that same 4K canvas and then
downsampled to 1080p with lanczos, which keeps a slow push from stepping one
output pixel at a time. The grade is a small contrast and saturation lift plus a
light grain over the whole cut.

## The cut

| In | Out | On screen | What it proves |
| --- | --- | --- | --- |
| 0:00 | 0:05 | Title card: "Gaji yang cair saat kamu kerja" | The product in one line |
| 0:05 | 0:12.7 | Worker screen, Rina's balance climbing | Money already earned is already withdrawable |
| 0:12.7 | 0:22.2 | Landing page, fee bars: Rp 2.500-6.500 vs Rp 0 | Why these wages never streamed |
| 0:22.2 | 0:28.4 | Market card: 85,7 juta, 57,9% | Who this is for |
| 0:28.4 | 0:34.4 | Three steps card, pricing | Float, accrual, settle; workers pay Rp 0 |
| 0:34.4 | 0:48.4 | Employer console, float Rp 1.500.000, Rp 0 paid today | Settlement from a reserved float, not a loan |
| 0:48.4 | 0:54.2 | Worker accrual, picks Rp 10.000, taps Tarik | Any amount, mid-shift, no approval |
| 0:54.2 | 1:01.2 | Receipt modal: Rp 10.000, 0,38 detik, hash, FIBER TESTNET / 1 CHANNEL | A real keysend, with its own hash |
| 1:01.2 | 1:06.1 | Balance after payout: Rp 26.xxx, history row | The counter kept earning |
| 1:06.1 | 1:14.1 | Employer feed: Tarik / Rina, 377 ms, float Rp 1.490.000 | The same payment on the other side; books balance |
| 1:14.1 | 1:20.7 | Proof card with the take's full hash | Not an animation: the take's own values |
| 1:20.7 | 1:28.9 | Terminal: `node_info`, `list_channels`, `ChannelReady`, 1 peer | The node behind the payment |
| 1:28.9 | 1:34.9 | Real vs simulated card | The honest boundary |
| 1:34.9 | 1:44.9 | End card: URL, settlement, worker fee, rail | Close and call to action |

The receipt and the proof card carry the same hash:
`0xd85bf1f2281fce2ca45b8588f2403bd8f4db4e18026bd23125eb43a6c335156f`.
The employer feed carries its first eight characters and the 377 ms round trip. The
float was seeded for the take, and the employer feed says `Saldo awal demo`; the
three-step card says the float is set aside, not funded over Fiber. The raw values are
recorded in `docs/proof/video-take.json`.

## Narration

Recorded in English by the owner over the cut. 196 words in 102.6 seconds of
speech, about 1.9 words per second. Every number here is on screen in the shot
it is read over.

The captions are part of the delivered picture: 29 cues, Indonesian above and
English below, timed to the recorded take and to the cuts. Long lines are split
into two cues so the pair stays readable, and the card sits above the in-video
footers. Because they are burned in, they play in any player and on any phone.

| In | Line |
| --- | --- |
| 0:00 | Wages that stream while you work. This is Cair. |
| 0:05 | Rina has worked ninety minutes. She has earned thirty-six thousand rupiah, and can take it now. |
| 0:12 | E-wallets charge two thousand five hundred to six thousand five hundred. On ten thousand rupiah, that is twenty-five to sixty-five percent. |
| 0:22 | Eighty-five point seven million informal workers. Fifty-seven point nine percent. |
| 0:28 | Three steps. Float set aside. Accrue per second. Withdraw anytime. Workers pay zero. |
| 0:35 | The float is one and a half million rupiah, set aside before work starts. It is not a loan. Nothing paid yet. |
| 0:48 | Rina's balance rises every second. She picks ten thousand, and withdraws. |
| 0:54 | Under half a second. Zero fee. A real keysend. The channel balance moved. |
| 1:01 | The balance drops, then climbs again. Still on shift. |
| 1:06 | The payout appears: ten thousand, three hundred seventy-seven milliseconds. The float drops, the books balance. |
| 1:14 | Proof from the same take. fnn 0.10.1, testnet CKB. |
| 1:20 | ChannelReady. One peer, one channel. That is where it settled. The payment numbers came from that node. |
| 1:28 | The demo is simulated. This video is real Fiber on testnet. |
| 1:35 | Cair. Wages that stream while you work. For shops of three to fifty. Try use-cair dot vercel dot app. |

## The mix

- 64 BPM pad, A minor, ducked under the receipt and under the proof hit.
- Effects on the cut: whooshes at each scene change, a click on the 10.000 chip
  and on Tarik, a chime when the receipt lands, type ticks on the hash, key ticks
  in the terminal, a low hit under the proof card and the end card.
- The delivered mix measures -14.2 LUFS integrated, -1.0 dBFS true peak, LRA
  2.3, and no clipped samples. That is the owner's mix plus a constant 3.5 dB
  and a peak-only limiter at -1.2 dBFS: no compression and no gain riding, so
  the read and the bed keep the balance they were mixed with. Only the audio
  layer was re-encoded; the picture is the same stream, byte for byte.

## Do not

- Do not show a success receipt while `CAIR_RAIL=simulated` without saying so.
- Do not call this take mainnet, multi-hop, or production. It is one direct
  channel on testnet; the routed run is in `fiber-proof.md` and is not this cut.
- Do not read the archived `0x25c3...` hash over this take. The receipt and the
  proof card show the take's own hash and latency.
- Do not speed up the counter. Real time is the argument.
- Do not read the roadmap in the last ten seconds. The last line is the one
  sentence that makes someone want to try it.

## Retakes

1. Node A is up with a `ChannelReady` channel to node B; start the app with
   `CAIR_RAIL=fnn`, `FNN_RPC_URL=http://127.0.0.1:8227` and
   `CAIR_DEMO_PUBKEY=<B pubkey>`. Confirm with `npm run rail:check`.
2. `POST /api/demo/reset` before every take, so the float is Rp 1.500.000 and the
   payout history is empty.
3. Record at 1920x1080, 30 fps, with the app zoomed so the money reads on a
   phone. One take, one hash: if the hash changes, the receipt, the employer feed
   and the proof card must be re-cut from that same take.
