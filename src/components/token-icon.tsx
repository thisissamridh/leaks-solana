type IconToken = { imageUrl: string | null; symbol: string };

export function TokenIcon({ p, size }: { p: IconToken; size: number }) {
  if (p.imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.imageUrl} alt="" width={size} height={size} className="shrink-0 rounded-full bg-raised" />;
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full bg-raised text-[8px] font-[590] text-fg-3"
      style={{ width: size, height: size }}
    >
      {p.symbol.slice(0, 1)}
    </span>
  );
}
