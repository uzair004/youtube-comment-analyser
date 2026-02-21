export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="rounded-md bg-green-500/15 border border-green-500/30 px-4 py-3 text-sm text-green-400">
      {message}
    </div>
  )
}
