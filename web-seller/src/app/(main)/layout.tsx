import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/get-session";
import { BottomNavTabs } from "@/shared/components/BottomNavTabs";
import { MainHeader } from "@/shared/components/MainHeader";
import { NotificationToasts } from "@/features/notifications";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <>
      <MainHeader />
      <NotificationToasts />
      <div className="relative pb-28 pt-[calc(4rem+env(safe-area-inset-top))] min-h-screen">
        {children}
      </div>
      <BottomNavTabs />
    </>
  );
}
