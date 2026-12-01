import { cn } from "@/lib/utils";

/** As três bolinhas oficiais, sempre na sequência rosa → roxo → azul. */
export function BrandDots({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-center gap-1", className)}>
      <span className="size-2.5 rounded-full" style={{ background: "var(--vibez-pink)" }} />
      <span className="size-2.5 rounded-full" style={{ background: "var(--vibez-purple)" }} />
      <span className="size-2.5 rounded-full" style={{ background: "var(--vibez-blue-bright)" }} />
    </span>
  );
}

/** Wordmark oficial (preto) sobre chip claro — o asset real, sem filtros nem redesenho. */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-xl bg-white px-3 py-1.5", className)}>
      <img src="/assets/vibez-logo.png" alt="vibez" className="h-6 w-auto" />
    </span>
  );
}

/** Slogan oficial "created by makers and doers." (crop do asset real) para áreas claras. */
export function BrandSlogan({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block rounded-xl bg-white px-4 py-2", className)}>
      <img src="/assets/vibez-slogan.png" alt="created by makers and doers." className="h-10 w-auto" />
    </span>
  );
}
