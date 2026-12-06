import { sceneSvg } from "@/lib/scene";
import type { SceneOpts } from "@/lib/types";

/** Illustrated placeholder picture. Fills its positioned parent. */
export function Scene({ o, w = 400, h = 260, className }: { o: SceneOpts; w?: number; h?: number; className?: string }) {
  return <div className={`scene ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: sceneSvg(o, w, h) }} />;
}
