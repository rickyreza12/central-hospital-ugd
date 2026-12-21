import { redirect } from 'next/navigation';
import { getSessionUser, loginWithPassword } from '@/modules/auth/session';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getSessionUser()) redirect('/');
  const { error } = await searchParams;
  async function login(form: FormData) {
    'use server';
    const email = form.get('email');
    const password = form.get('password');
    if (typeof email !== 'string' || typeof password !== 'string' || !await loginWithPassword(email, password)) redirect('/login?error=invalid');
    redirect('/');
  }
  return <div className="max-w-md mx-auto mt-16 bg-white border border-slate-200 rounded-lg p-8">
    <h1 className="text-2xl font-semibold text-navy-900 mb-2">Staff sign in</h1>
    <p className="text-sm text-slate-600 mb-6">Development prototype • fictional records only</p>
    <form action={login} className="space-y-4">
      {error && <p role="alert" className="text-red-700">Invalid email or password.</p>}
      <label className="block text-sm">Email<input name="email" type="email" required className="block w-full border rounded p-2 mt-1" autoComplete="username" /></label>
      <label className="block text-sm">Password<input name="password" type="password" required className="block w-full border rounded p-2 mt-1" autoComplete="current-password" /></label>
      <button className="bg-navy-900 text-white w-full rounded p-2">Sign in</button>
    </form>
  </div>;
}
