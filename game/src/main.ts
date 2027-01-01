import { startGame } from "./game";

const canvas = document.getElementById("game-canvas");
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error("Game canvas is missing");
}

void startGame(canvas).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  const banner = document.createElement("pre");
  banner.textContent = `Sunhold Keep failed to start:\n${message}`;
  banner.style.cssText = "position:fixed;inset:16px;color:#fff;background:#3a1010;padding:16px;z-index:20;white-space:pre-wrap;";
  document.body.appendChild(banner);
  console.error(error);
});
