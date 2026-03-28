import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/get-session';
import { BottomNavTabs } from '@/shared/components/BottomNavTabs';

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <div className="relative pb-24">
      {children}
      <BottomNavTabs />
    </div>
  );
}
