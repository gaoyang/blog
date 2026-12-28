export default function Loading() {
  return (
    <div className='bg-dot-grid flex min-h-[calc(100dvh-6rem)] items-center justify-center px-4'>
      <div className='flex items-center gap-2 font-mono text-sm text-muted'>
        <span className='text-accent'>$</span>
        <span>fetching notion blocks</span>
        <span
          aria-hidden='true'
          className='inline-block h-4 w-2 bg-accent animate-cursor'
        />
      </div>
    </div>
  )
}
