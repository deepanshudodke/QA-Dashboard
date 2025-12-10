'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Home() {
  const router = useRouter();

  return (
    <div className="container">
      <div style={{ textAlign: 'center', padding: '40px 20px' }}>
        <h1 style={{ fontSize: '48px', marginBottom: '20px' }}>Q&A Dashboard</h1>
        <p style={{ fontSize: '20px', marginBottom: '40px', color: '#666' }}>
          Real-time question and answer platform
        </p>
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>
            Login
          </Link>
          <Link href="/register" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            Register
          </Link>
          <Link href="/forum" className="btn btn-success" style={{ textDecoration: 'none' }}>
            View Forum (Guest)
          </Link>
        </div>
      </div>
    </div>
  );
}

