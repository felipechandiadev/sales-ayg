"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bell, ArrowLeft, User } from "lucide-react";

interface HeaderProps {
  title?: string;
  variant?: "home" | "section";
  showBack?: boolean;
  onBack?: () => void;
  showNotifications?: boolean;
  isOnline?: boolean;
  userName?: string;
}

interface Notification {
  id: number;
  title: string;
  desc: string;
  time: string;
  read: boolean;
}

export function Header({
  title = "",
  variant = "section",
  showBack = false,
  onBack,
  showNotifications = true,
  isOnline = true,
  userName,
}: HeaderProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const effectiveUserName =
    userName || session?.user?.name || session?.user?.email || "Vendedor";

  const [isOnlineState, setIsOnlineState] = useState<boolean>(isOnline);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 1,
      title: "Venta Activada",
      desc: "Admin activó FA #2024-08",
      time: "10m",
      read: false,
    },
    {
      id: 2,
      title: "Venta Activada",
      desc: "Admin activó FA #2024-09",
      time: "1h",
      read: false,
    },
  ]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.addEventListener) return;

    const updateOnlineStatus = () => {
      setIsOnlineState(window.navigator.onLine);
    };

    window.addEventListener("online", updateOnlineStatus);
    window.addEventListener("offline", updateOnlineStatus);

    return () => {
      window.removeEventListener("online", updateOnlineStatus);
      window.removeEventListener("offline", updateOnlineStatus);
    };
  }, []);

  const markAsRead = (id: number) => {
    setNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, read: true })));
  };

  return (
    <header className="glass fixed inset-x-0 z-50 backdrop-blur-md border-b border-white/10 shadow-lg">
      <div className="mx-auto w-full max-w-md">
        <div className="px-4 py-2 flex justify-between items-center">
          <div className="flex items-center gap-3 flex-1">
            {showBack && (
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 active:scale-90 rounded-xl transition-all"
              >
                <ArrowLeft className="w-5 h-5 text-slate-700" />
              </button>
            )}
            {variant === "home" ? (
              <div className="flex flex-col items-center gap-1">
                <img
                  src="/logo.svg"
                  alt="AYG Logo"
                  className="h-8 w-8 object-contain mx-auto"
                />
                <div className="text-center">
                  <h1 className="text-base font-bold gradient-text leading-tight">
                    Seller App AyG
                  </h1>
                </div>
              </div>
            ) : (
              <div>
                <h1 className="text-2xl font-bold gradient-text leading-tight">
                  {title}
                </h1>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* User badge */}
            <div className="px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all bg-blue-100 text-blue-700">
              <User className="w-3 h-3" />
              <span className="truncate max-w-[120px]">{effectiveUserName}</span>
            </div>

            {/* Notifications */}
            {showNotifications && (
              <div className="flex items-center gap-0.5">
                <button
                  onClick={() => router.push("/notificaciones")}
                  className="p-2 rounded-xl transition-all hover:bg-slate-100"
                >
                  <Bell
                    className={`w-5 h-5 ${
                      unreadCount > 0 ? "text-blue-600" : "text-slate-600"
                    }`}
                  />
                </button>
                {unreadCount > 0 && (
                  <span className="w-5 h-5 bg-blue-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold shadow-lg">
                    {unreadCount}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
