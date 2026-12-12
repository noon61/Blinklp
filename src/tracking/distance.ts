// 虹彩の見かけの大きさから画面との距離を推定する（元LP blink-demo.js と同じ式）。
//   距離(cm) = 焦点距離(px) × 虹彩の実寸(cm) ÷ 虹彩の見かけの直径(px)

/** 人の虹彩の直径はほぼ一定（約11.7mm）であることを利用する */
export const IRIS_CM = 1.17;
/** 未補正時に仮定するカメラの水平画角の半分（度）。一般的なWebカメラの約62°を想定 */
const HALF_FOV_DEG = 31;
const STORAGE_KEY = "blink_focalPx"; // 元LPと同じキー

export function defaultFocalPx(videoWidth: number): number {
  return videoWidth / (2 * Math.tan((HALF_FOV_DEG * Math.PI) / 180));
}

export function distanceCm(focalPx: number, irisPx: number): number {
  return (focalPx * IRIS_CM) / irisPx;
}

/** 定規で測った実距離から焦点距離を逆算する（任意の補正） */
export function focalFromKnownDistance(irisPx: number, knownCm: number): number {
  return (irisPx * knownCm) / IRIS_CM;
}

export function loadSavedFocal(): number | null {
  try {
    const saved = parseFloat(localStorage.getItem(STORAGE_KEY) ?? "");
    return Number.isFinite(saved) && saved > 0 ? saved : null;
  } catch {
    return null;
  }
}

export function saveFocal(focalPx: number | null): void {
  try {
    if (focalPx === null) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, String(focalPx));
  } catch {
    /* 保存できない環境では補正をその場限りにする */
  }
}
