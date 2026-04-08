"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bell, ArrowLeft, User } from "lucide-react";
import { useNotifications } from "@/features/notifications";

interface HeaderProps {
  title?: string;
  variant?: "home" | "section";
  showBack?: boolean;
  onBack?: () => void;
  showNotifications?: boolean;
  isOnline?: boolean;
  userName?: string;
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
  const { unreadCount, isConnected } = useNotifications();
  const effectiveUserName =
    userName || session?.user?.name || session?.user?.email || "Vendedor";

  const [isOnlineState, setIsOnlineState] = useState<boolean>(isOnline);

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

  return (
    <header className="glass fixed inset-x-0 z-50 backdrop-blur-md border-b border-white/10 shadow-lg">
      <div className="mx-auto w-full max-w-md">
        <div className="px-4 py-2 flex justify-between items-center" suppressHydrationWarning>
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
              <div>
                <h1 className="text-base font-bold gradient-text leading-tight">
                  Seller App AyG
                </h1>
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
              <div className="flex items-center gap-0.5 relative">
                <button
                  onClick={() => router.push("/(main)/notificaciones")}
                  className="p-2 rounded-xl transition-all hover:bg-slate-100 relative"
                  title={isConnected ? "Conectado" : "Conectando..."}
                >
                  <Bell
                    className={`w-5 h-5 ${
                      unreadCount > 0 ? "text-blue-600" : "text-slate-600"
                    } ${!isConnected ? "opacity-60" : ""}`}
                  />
                  {/* Indicador de conexión WebSocket */}
                  <div
                    className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ${
                      isConnected ? "bg-green-500" : "bg-yellow-400 animate-pulse"
                    }`}
                  />
                </button>
                {unreadCount > 0 && (
                  <span className="w-5 h-5 bg-red-600 text-white rounded-full text-[10px] flex items-center justify-center font-bold shadow-lg">
                    {unreadCount > 99 ? "99+" : unreadCount}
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
