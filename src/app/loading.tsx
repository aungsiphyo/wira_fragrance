export default function Loading() {
  return <main className="min-h-dvh bg-background"><div className="mx-auto w-full max-w-md space-y-4 px-4 pb-24 pt-5"><div className="h-12 animate-pulse rounded-lg bg-muted" /><div className="h-8 w-40 animate-pulse rounded bg-muted" /><div className="grid grid-cols-2 gap-3">{[1, 2, 3, 4].map((item) => <div key={item} className="h-72 animate-pulse rounded-lg bg-muted" />)}</div></div></main>;
}
