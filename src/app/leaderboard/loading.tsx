export default function Loading() {
  return (
    <div className="flex h-dvh bg-canvas p-2 pl-0">
      <div className="hidden w-[52px] shrink-0 md:block" />
      <div className="ml-2 flex flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel md:ml-0">
        <div className="h-12 border-b border-line" />
        <div className="mx-auto w-full max-w-[1080px] space-y-2 px-6 pt-8">
          <div className="skeleton h-7 w-72" />
          <div className="skeleton h-4 w-96" />
          <div className="h-4" />
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="skeleton h-10" />
          ))}
        </div>
      </div>
    </div>
  );
}
