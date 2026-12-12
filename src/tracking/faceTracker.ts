// カメラ制御と MediaPipe Face Landmarker による顔計測。
// 元LP blink-demo.js の start / stop / loop / measure を UI から切り離したもの。
// 映像はこのブラウザ内の <video> と WASM にしか渡さない（送信・保存しない）。
import type { FaceLandmarker } from "@mediapipe/tasks-vision";

const WASM_PATH = `${import.meta.env.BASE_URL}mediapipe/wasm`; // scripts/copy-wasm.mjs で同梱
const MODEL_URL =
  import.meta.env.VITE_FACE_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const STALL_MS = 1500; // これ以上新しいフレームが来なければ「映像待ち」

export type CameraIssue = "unsupported" | "denied" | "notfound" | "camera" | "model" | "runtime";

export class TrackerError extends Error {
  constructor(readonly issue: CameraIssue) {
    super(issue);
  }
}

export interface FaceFrame {
  now: number;
  /** 虹彩の見かけの直径(px)。顔が取れなかったフレームは null */
  irisPx: number | null;
  /** 左右の eyeBlink ブレンドシェイプの平均（0=開, 1=閉） */
  blink: number;
  videoWidth: number;
}

export interface TrackerHandlers {
  onFrame(frame: FaceFrame): void;
  onStall(): void;
  /** カメラが外部要因で止まった、または計測中に例外が出た */
  onFail(issue: CameraIssue): void;
}

export function cameraSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia && window.isSecureContext;
}

let landmarker: FaceLandmarker | null = null;

async function loadLandmarker(): Promise<FaceLandmarker> {
  if (landmarker) return landmarker;
  const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
  const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
  const create = (delegate: "GPU" | "CPU") =>
    FaceLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: "VIDEO",
      numFaces: 1,
      outputFaceBlendshapes: true,
    });
  try {
    landmarker = await create("GPU");
  } catch {
    landmarker = await create("CPU"); // WebGLが使えない環境向け
  }
  return landmarker;
}

export class FaceTracker {
  private stream: MediaStream | null = null;
  private rafId = 0;
  private running = false;
  private attempt = 0;
  private lastVideoTime = -1;
  private lastFrame = 0;

  constructor(
    private readonly video: HTMLVideoElement,
    private readonly handlers: TrackerHandlers,
  ) {}

  /** カメラ起動 → モデル読み込み → 計測ループ開始。失敗時は TrackerError を投げる。 */
  async start(onPhase: (phase: "camera" | "model") => void): Promise<void> {
    if (!cameraSupported()) throw new TrackerError("unsupported");
    const id = ++this.attempt;
    const cancelled = () => id !== this.attempt;
    onPhase("camera");
    try {
      const camera = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
        audio: false,
      });
      if (cancelled()) {
        camera.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = camera;
      camera.getVideoTracks()[0].onended = () => {
        if (!cancelled()) this.fail("camera");
      };
      this.video.srcObject = camera;
      await this.video.play();
    } catch (error) {
      if (cancelled()) return;
      this.stop();
      const name = error instanceof DOMException ? error.name : "";
      throw new TrackerError(
        name === "NotAllowedError" || name === "SecurityError"
          ? "denied"
          : name === "NotFoundError" || name === "OverconstrainedError"
            ? "notfound"
            : "camera",
      );
    }
    if (cancelled()) return;
    onPhase("model");
    try {
      await loadLandmarker();
    } catch {
      if (cancelled()) return;
      this.stop();
      throw new TrackerError("model");
    }
    if (cancelled()) return;
    this.running = true;
    this.lastVideoTime = -1;
    this.lastFrame = performance.now();
    this.loop();
  }

  stop(): void {
    this.attempt++;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  private fail(issue: CameraIssue): void {
    this.stop();
    this.handlers.onFail(issue);
  }

  private loop = (): void => {
    if (!this.running) return;
    const now = performance.now();
    const v = this.video;
    if (!document.hidden && v.readyState >= 2 && v.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = v.currentTime;
      this.lastFrame = now;
      try {
        this.handlers.onFrame(this.measure(now));
      } catch {
        this.fail("runtime");
      }
    } else if (now - this.lastFrame > STALL_MS) {
      this.handlers.onStall();
    }
    if (this.running) this.rafId = requestAnimationFrame(this.loop);
  };

  private measure(now: number): FaceFrame {
    const v = this.video;
    const frame: FaceFrame = { now, irisPx: null, blink: 0, videoWidth: v.videoWidth };
    const res = landmarker!.detectForVideo(v, now);
    const p = res.faceLandmarks?.[0];
    const cats = res.faceBlendshapes?.[0]?.categories;
    if (!p || !cats) return frame;
    const d = (a: number, b: number) =>
      Math.hypot((p[a].x - p[b].x) * v.videoWidth, (p[a].y - p[b].y) * v.videoHeight);
    // 虹彩の左右端：469–471 と 474–476（両目の平均）
    const size = (d(469, 471) + d(474, 476)) / 2;
    const left = cats.find((c) => c.categoryName === "eyeBlinkLeft")?.score;
    const right = cats.find((c) => c.categoryName === "eyeBlinkRight")?.score;
    if (size > 1 && left !== undefined && right !== undefined && Number.isFinite(left + right)) {
      frame.irisPx = size;
      frame.blink = (left + right) / 2;
    }
    return frame;
  }
}
