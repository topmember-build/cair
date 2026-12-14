# The demo video

Delivered cut: **1:44.9**, 1920x1080, 30 fps, H.264 + AAC. No voiceover; the
music bed and the UI effects are mixed against the cut, and the narration below
is recorded separately.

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
| 0:05 | 0:12.7 | Worker screen, Rina at Rp 36.378 and climbing | Money already earned is already withdrawable |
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
The employer feed carries its first eight characters and the 377 ms round trip.

## Narration

Recorded in Indonesian, one line per clip, each line starting 0.2 to 0.3 seconds
after the In time. Read at 1.6 to 2.5 words per second. Every number here is on
screen in the shot it is read over.

| In | Line |
| --- | --- |
| 0:00 | Gaji yang cair saat kamu kerja. Ini Cair. |
| 0:05 | Rina sudah kerja sembilan puluh menit. Dia dapat tiga puluh enam ribu, dan bisa ambil sekarang juga. |
| 0:12 | Bukan soal bank. E-wallet potong dua ribu lima ratus sampai enam ribu lima ratus. Upah dua ribu tiga ratus: biayanya lebih besar dari upahnya. |
| 0:22 | Delapan puluh lima koma tujuh juta pekerja informal. Itu lima puluh tujuh koma sembilan persen. |
| 0:28 | Tiga langkah: pemilik isi saldo, gaji naik tiap detik, tarik kapan saja. Pekerja bayar nol. |
| 0:34 | Pemilik laundry isi saldo satu setengah juta lewat satu channel Fiber. Uangnya disisihkan sebelum kerja dimulai, jadi ini bukan pinjaman. Hari ini belum ada yang dibayar, jadi saldo float-nya masih penuh. |
| 0:48 | Saldo Rina naik tiap detik. Dia pilih sepuluh ribu, lalu tarik. |
| 0:54 | Kurang dari setengah detik. Biaya nol. Hash ini dari keysend sungguhan, dan saldo channel benar-benar bergerak. |
| 1:01 | Saldo langsung turun, dan hitungannya jalan lagi. Dia masih di shift. |
| 1:06 | Di sisi pemilik, pembayaran itu muncul: sepuluh ribu, tiga ratus tujuh puluh tujuh milidetik. Float turun, buku tetap seimbang. |
| 1:14 | Bukti dari take yang sama. Node fnn nol koma sepuluh koma satu, satu channel, testnet CKB. |
| 1:20 | ChannelReady. Satu peer, satu channel. Saldo channel itu yang bergerak tadi. Angka pembayaran di video ini datang dari node itu. |
| 1:28 | Demo publik pakai rail simulasi. Video ini pakai Fiber asli. Bedanya kami tulis di produk. |
| 1:34 | Cair. Gaji yang cair saat kamu kerja. Buat pemilik tiga sampai lima puluh orang. Coba di use-cair titik vercel titik app. |

## The mix

- 64 BPM pad, A minor, ducked under the receipt and under the proof hit.
- Effects on the cut: whooshes at each scene change, a click on the 10.000 chip
  and on Tarik, a chime when the receipt lands, type ticks on the hash, key ticks
  in the terminal, a low hit under the proof card and the end card.
- Delivered at -21.0 LUFS integrated, -6.6 dBFS true peak, so a voiceover can sit
  on top without clipping. Pull the bed to about 20% under the voice.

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
