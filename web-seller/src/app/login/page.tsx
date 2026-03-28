import { getSession } from '@/lib/auth/get-session';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect('/home');
  }

  return <LoginForm />;
}
