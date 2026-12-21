import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';
import { getSessionUser, logoutSession } from '@/modules/auth/session';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Central Hospital — UGD Management System',
  description: 'Unit Gawat Darurat (Emergency Department) Hospital Information System',
};

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard' },
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  async function logout() {
    'use server';
    await logoutSession();
    redirect('/login');
  }
  return (
    <html lang="en">
      <body className="min-h-screen flex bg-slate-50 text-slate-900">
        <aside className="w-60 bg-navy-900 text-white flex flex-col shrink-0">
          <div className="p-5 border-b border-navy-700">
            <div className="text-lg font-semibold tracking-tight">Central Hospital</div>
            <div className="text-xs text-slate-300 mt-0.5">UGD / Emergency Dept.</div>
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {user && NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="block px-3 py-2 rounded-md text-sm text-slate-200 hover:bg-navy-700 hover:text-white transition"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="p-4 border-t border-navy-700 text-xs text-slate-400">
            {user ? <form action={logout}><button type="submit">Sign out</button></form> : <Link href="/login">Sign in</Link>}
          </div>
        </aside>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">{children}</main>
      </body>
    </html>
  );
}
