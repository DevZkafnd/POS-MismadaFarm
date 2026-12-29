/** Bip + getar setelah memindai, supaya kasir tidak perlu menatap layar. */

let audio: AudioContext | null = null;

function bip(frekuensi: number, mulai: number, lama: number): void {
  if (!audio) return;
  const nada = audio.createOscillator();
  const volume = audio.createGain();
  nada.frequency.value = frekuensi;
  volume.gain.value = 0.15;
  nada.connect(volume).connect(audio.destination);
  nada.start(audio.currentTime + mulai);
  nada.stop(audio.currentTime + mulai + lama);
}

export function umpanBalik(jenis: "berhasil" | "gagal"): void {
  try {
    navigator.vibrate?.(jenis === "berhasil" ? 80 : [60, 60, 60]);
    audio ??= new AudioContext();
    void audio.resume();
    if (jenis === "berhasil") {
      bip(1300, 0, 0.09);
    } else {
      bip(330, 0, 0.12);
      bip(330, 0.18, 0.12);
    }
  } catch {
    // Suara hanya pelengkap; hasil pindai tetap tampil di layar.
  }
}
