import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '../../server/auth';
import { LoginForm } from './login-form';

export default async function LoginPage() {
  if (await getServerSession(authOptions)) redirect('/');

  return (
    <main className="login-panel">
      <Link href="/">Phish Bingo</Link>
      <LoginForm />
    </main>
  );
}
