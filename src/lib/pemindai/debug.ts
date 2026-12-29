/**
 * Mode ukur pemindai untuk uji di HP pengguna. Nyalakan dengan membuka
 * `/jual?debug=1`, matikan dengan `/jual?debug=0`.
 */
const KUNCI = "mismada_debug_pindai";

export function modeUkur(): boolean {
  try {
    const minta = new URLSearchParams(window.location.search).get("debug");
    if (minta === "1") localStorage.setItem(KUNCI, "1");
    if (minta === "0") localStorage.removeItem(KUNCI);
    return localStorage.getItem(KUNCI) === "1";
  } catch {
    return false;
  }
}
