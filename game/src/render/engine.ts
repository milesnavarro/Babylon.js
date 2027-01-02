import { Engine, WebGPUEngine, type AbstractEngine } from "@babylonjs/core";
import glsl from "@babylonjs/core/assets/glslang/glslang.js?url";
import glslBin from "@babylonjs/core/assets/glslang/glslang.wasm?url";
import tint from "@babylonjs/core/assets/twgsl/twgsl.js?url";
import tintBin from "@babylonjs/core/assets/twgsl/twgsl.wasm?url";
export async function renderer(canvas: HTMLCanvasElement, webgl: boolean): Promise<AbstractEngine> {
  if (!webgl) {
    let gpu: WebGPUEngine | undefined;
    try {
      const browser = navigator as Navigator & {
        gpu?: { requestAdapter(): Promise<{ info?: { isFallbackAdapter?: boolean; architecture?: string } } | null> };
      };
      const adapter = await browser.gpu?.requestAdapter();
      const info = adapter?.info;
      // Headless Chrome can advertise SwiftShader even when it cannot retain a WebGPU device.
      if (adapter && !info?.isFallbackAdapter && !/swiftshader|llvmpipe/i.test(info?.architecture ?? "")) {
        gpu = new WebGPUEngine(canvas, {
          antialias: false,
          glslangOptions: { jsPath: glsl, wasmPath: glslBin },
          twgslOptions: { jsPath: tint, wasmPath: tintBin },
        });
        await gpu.initAsync();
        gpu.onContextLostObservable.addOnce(() => {
          // WebGPU owns the canvas after configuration. Restart on a fresh WebGL canvas.
          gpu?.stopRenderLoop();
          const url = new URL(location.href);
          url.searchParams.set("webgl", "");
          location.replace(url.href);
        });
        return gpu;
      }
    } catch {
      gpu?.dispose();
      const fresh = canvas.cloneNode() as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
    }
  }
  return new Engine(canvas, false, { stencil: true, preserveDrawingBuffer: false });
}
