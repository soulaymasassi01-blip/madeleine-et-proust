import type { Media, Ton } from "@/domain/types";
import { sources } from "@/lib/img";
export function Photo({ media, ton, sizes = "100vw", alt, prioritaire = false, pos }: { media?: Media | null; ton: Ton; sizes?: string; alt?: string; prioritaire?: boolean; pos?: string }) {
  const s = sources(media, ton);
  return (
    <picture>
      {s.avif && !globalThis.__MATIERES__ && <source type="image/avif" srcSet={s.avif} sizes={sizes} />}
      <img src={s.src} srcSet={globalThis.__MATIERES__ && s.provisoire ? undefined : s.set} sizes={sizes} alt={s.provisoire ? "" : alt ?? s.alt} width={media?.width ?? 1600} height={media?.height ?? 1067}
        loading={prioritaire ? "eager" : "lazy"} fetchPriority={prioritaire ? "high" : undefined} decoding="async" style={{ objectPosition: pos ?? s.pos }} />
    </picture>
  );
}
