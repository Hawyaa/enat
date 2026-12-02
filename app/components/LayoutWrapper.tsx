'use client';

import { usePathname } from 'next/navigation';
import Navbar from '@/app/components/Navbar';

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const hideNavbar = pathname.startsWith('/admin');

  return (
    <>
      {!hideNavbar && <Navbar />}
      <main className={hideNavbar ? '' : 'pt-16'}>{children}</main>
    </>
  );
}