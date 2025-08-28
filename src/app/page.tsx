'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';

export default function Home() {
  const { push } = useRouter();

  return (
    <main
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100vw',
        height: '100vh',
      }}
    >
      <h1>🔥 SV Frontend screening test 🔥</h1>

      <div
        style={{
          display: 'flex',
          gap: '1rem',
        }}
      >
        <Button onClick={() => push('/bouncing-ball')} variant="default">
          GO 1
        </Button>
        <Button onClick={() => push('/road-observer')} variant="default">
          GO 2
        </Button>
      </div>
    </main>
  );
}
