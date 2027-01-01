export type HudState = {
  wood: number;
  stone: number;
  lodgeLevel: number;
};

export type PanelContent = {
  kicker: string;
  title: string;
  body: string;
  cost?: string;
  canUpgrade: boolean;
  showUpgrade: boolean;
};

export type Quality = "low" | "medium" | "high";

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) {
    throw new Error(`Missing HUD element #${id}`);
  }
  return node as T;
}

export class Hud {
  private readonly woodCount = el<HTMLElement>("wood-count");
  private readonly stoneCount = el<HTMLElement>("stone-count");
  private readonly lodgeLevel = el<HTMLElement>("lodge-level");
  private readonly prompt = el<HTMLElement>("prompt");
  private readonly panel = el<HTMLElement>("panel");
  private readonly panelKicker = el<HTMLElement>("panel-kicker");
  private readonly panelTitle = el<HTMLElement>("panel-title");
  private readonly panelBody = el<HTMLElement>("panel-body");
  private readonly panelCost = el<HTMLElement>("panel-cost");
  private readonly upgradeBtn = el<HTMLButtonElement>("upgrade-btn");
  private readonly titleScreen = el<HTMLElement>("title-screen");
  private readonly startBtn = el<HTMLButtonElement>("start-btn");
  private readonly closeBtn = el<HTMLButtonElement>("panel-close");
  private readonly loading = el<HTMLElement>("loading");
  private readonly perf = el<HTMLElement>("perf");
  private readonly qualityButtons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-quality]"));

  public onStart: (() => void) | null = null;
  public onUpgrade: (() => void) | null = null;
  public onClose: (() => void) | null = null;
  public onQuality: ((quality: Quality) => void) | null = null;

  public constructor() {
    this.startBtn.addEventListener("click", () => this.onStart?.());
    this.upgradeBtn.addEventListener("click", () => this.onUpgrade?.());
    this.closeBtn.addEventListener("click", () => this.onClose?.());
    for (const button of this.qualityButtons) {
      button.addEventListener("click", () => {
        const quality = button.dataset.quality;
        if (quality === "low" || quality === "medium" || quality === "high") {
          this.onQuality?.(quality);
        }
      });
    }
  }

  public hideTitle(): void {
    this.titleScreen.classList.add("hidden");
  }

  public setLoading(text: string | null): void {
    if (!text) {
      this.loading.classList.add("hidden");
      return;
    }
    this.loading.textContent = text;
    this.loading.classList.remove("hidden");
  }

  public setResources(state: HudState): void {
    this.woodCount.textContent = String(state.wood);
    this.stoneCount.textContent = String(state.stone);
    this.lodgeLevel.textContent = String(state.lodgeLevel);
  }

  public setPrompt(text: string | null): void {
    if (!text) {
      this.prompt.classList.add("hidden");
      return;
    }
    this.prompt.innerHTML = text;
    this.prompt.classList.remove("hidden");
  }

  public setPerf(fps: number, quality: Quality): void {
    this.perf.textContent = `${Math.round(fps)} FPS · ${quality}`;
  }

  public setQuality(quality: Quality): void {
    for (const button of this.qualityButtons) {
      button.classList.toggle("active", button.dataset.quality === quality);
    }
  }

  public openPanel(content: PanelContent): void {
    this.panelKicker.textContent = content.kicker;
    this.panelTitle.textContent = content.title;
    this.panelBody.textContent = content.body;
    this.panelCost.textContent = content.cost ?? "";
    this.upgradeBtn.style.display = content.showUpgrade ? "block" : "none";
    this.upgradeBtn.disabled = !content.canUpgrade;
    this.upgradeBtn.textContent = content.canUpgrade ? "Upgrade" : "Need more resources";
    this.panel.classList.remove("hidden");
  }

  public closePanel(): void {
    this.panel.classList.add("hidden");
  }

  public get panelOpen(): boolean {
    return !this.panel.classList.contains("hidden");
  }
}
