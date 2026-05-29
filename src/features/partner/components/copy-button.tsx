'use client';

export function CopyButton({ value }: { value: string }) {
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(value).catch(console.error);
      }}
      className='rounded-lg border bg-background px-3 py-2 text-sm font-medium hover:bg-muted transition-colors whitespace-nowrap'
    >
      Copy
    </button>
  );
}
