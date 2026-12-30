/** Steps through the listed threads the way fansites linked to each other. */
export function LuckyWebRing({
  order,
  current,
  onGo,
}: {
  readonly order: ReadonlyArray<string>;
  readonly current: string | null;
  readonly onGo: (rowKey: string) => void;
}) {
  if (order.length < 2) return null;
  const at = current === null ? -1 : order.indexOf(current);
  const go = (index: number) => {
    const key = order[(index + order.length) % order.length];
    if (key !== undefined) onGo(key);
  };
  const random = () => {
    const step = 1 + Math.floor(Math.random() * (order.length - 1));
    go((at < 0 ? 0 : at) + step);
  };
  return (
    <div className="lucky-ring">
      <b>Thread web ring</b>
      <div>
        <button type="button" onClick={() => go(at < 0 ? 0 : at - 1)} aria-label="Previous thread">
          {"<< Prev"}
        </button>
        {" | "}
        <button type="button" onClick={random} aria-label="Random thread">
          Random
        </button>
        {" | "}
        <button type="button" onClick={() => go(at + 1)} aria-label="Next thread">
          {"Next >>"}
        </button>
      </div>
    </div>
  );
}
