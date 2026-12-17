"use client";

import { useEffect, useRef } from "react";
import type { AnimationFormat } from "@/lib/animation";

/** Minimal handle shared by lottie-web and dotlottie-web instances. */
type Handle = { destroy: () => void; addEventListener: (event: string, fn: () => void) => unknown };

export type PlayerProps = {
  url: string;
  loop: boolean;
  onDone?: () => void;
  onError?: () => void;
};

/** Plays an SVGA file on a canvas. Libraries load in the browser only. */
export function SvgaPlayer({ url, loop, onDone, onError }: PlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let player: { destroy: () => void; clear: () => void } | null = null;

    (async () => {
      try {
        const { Downloader, Parser, Player } = await import("svga-web");
        const data = await new Downloader().get(url);
        const video = await new Parser().do(data);
        if (cancelled || !canvasRef.current) return;
        const p = new Player(canvasRef.current);
        player = p;
        p.set({ loop: loop ? 0 : 1, fillMode: "forwards" });
        await p.mount(video);
        if (!loop) p.$on("end", () => !cancelled && onDone?.());
        p.start();
      } catch {
        if (!cancelled) onError?.();
      }
    })();

    return () => {
      cancelled = true;
      player?.clear();
      player?.destroy();
    };
    // Callbacks are read once per URL. Parents keep them stable through keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, loop]);

  return <canvas ref={canvasRef} width={400} height={400} className="h-full w-full" />;
}

/** Plays a Lottie .json file with lottie-web (SVG renderer). */
export function LottieJsonPlayer({ url, loop, onDone, onError }: PlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let handle: Handle | null = null;

    (async () => {
      try {
        const lottie = (await import("lottie-web")).default;
        if (cancelled || !containerRef.current) return;
        const anim = lottie.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop,
          autoplay: true,
          path: url,
        }) as unknown as Handle;
        handle = anim;
        if (!loop) anim.addEventListener("complete", () => !cancelled && onDone?.());
        anim.addEventListener("data_failed", () => !cancelled && onError?.());
      } catch {
        if (!cancelled) onError?.();
      }
    })();

    return () => {
      cancelled = true;
      handle?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, loop]);

  return <div ref={containerRef} className="h-full w-full" />;
}

/** Plays a .lottie (dotLottie) file on a canvas. */
export function DotLottiePlayer({ url, loop, onDone, onError }: PlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let player: Handle | null = null;

    (async () => {
      try {
        const { DotLottie } = await import("@lottiefiles/dotlottie-web");
        if (cancelled || !canvasRef.current) return;
        const dl = new DotLottie({ canvas: canvasRef.current, src: url, autoplay: true, loop }) as unknown as Handle;
        player = dl;
        if (!loop) dl.addEventListener("complete", () => !cancelled && onDone?.());
        dl.addEventListener("loadError", () => !cancelled && onError?.());
      } catch {
        if (!cancelled) onError?.();
      }
    })();

    return () => {
      cancelled = true;
      player?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, loop]);

  return <canvas ref={canvasRef} width={400} height={400} className="h-full w-full" />;
}

/** Picks the right player for a file format. */
export function AnimationPlayer({ format, ...props }: PlayerProps & { format: AnimationFormat }) {
  if (format === "SVGA") return <SvgaPlayer {...props} />;
  if (format === "DOTLOTTIE") return <DotLottiePlayer {...props} />;
  return <LottieJsonPlayer {...props} />;
}
