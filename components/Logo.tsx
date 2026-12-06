/* eslint-disable @next/next/no-img-element */
export default function Logo({ src, name, size = 44 }: { src?: string; name: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white" style={{ width: size, height: size }}>
      {src ? <img src={src} alt={`${name} logo`} style={{ width: size * 0.58, height: size * 0.58 }} className="object-contain" /> : <span className="font-semibold">{name[0]}</span>}
    </span>
  );
}
