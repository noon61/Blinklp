// MediaPipe の WASM ランタイムを public/ に同梱する（CDNに依存せず、自サイトから配信するため）。
import { cpSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
mkdirSync(root + "public/mediapipe", { recursive: true });
cpSync(root + "node_modules/@mediapipe/tasks-vision/wasm", root + "public/mediapipe/wasm", { recursive: true });
