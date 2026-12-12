/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** TestFlightのパブリックリンク */
  readonly VITE_TESTFLIGHT_URL?: string;
  /** 顔検出モデルを自前ホストする場合のURL（例: /models/face_landmarker.task） */
  readonly VITE_FACE_MODEL_URL?: string;
}
