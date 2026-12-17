// svga-web 2.x does not expose typings through its package "exports" map.
// This declares the subset the app uses (see components/animations/players.tsx).
declare module "svga-web" {
  export class Downloader {
    get(url: string): Promise<ArrayBuffer>;
  }
  export class Parser {
    do(data: ArrayBuffer): Promise<unknown>;
  }
  export class Player {
    constructor(element: HTMLCanvasElement | string);
    set(options: { loop?: number; fillMode?: "forwards" | "backwards" }): void;
    mount(video: unknown): Promise<void>;
    start(): void;
    stop(): void;
    clear(): void;
    destroy(): void;
    $on(event: "end" | "start" | "stop", fn: () => unknown): this;
  }
}
