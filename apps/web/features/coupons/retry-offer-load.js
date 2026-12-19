'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export default function RetryOfferLoad() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      className="offer-action"
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isPending}
    >
      {isPending ? 'Retrying…' : 'Try again'}
    </button>
  );
}
