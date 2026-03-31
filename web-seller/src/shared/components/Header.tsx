"use client";

import React, { useState } from "react";
import { Bell, Check, ArrowLeft, Wifi, WifiOff, X } from "lucide-react";

interface HeaderProps {
  title?: string;
  variant?: "home" | "section";
  showBack?: boolean;
  onBack?: () => void;
  showNotifications?: boolean;
  isOnline?: boolean;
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
}: HeaderProps) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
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
            {/* Online Status */}
            <div
              className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                isOnline
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-red-100 text-red-700"
              }`}
            >
              {isOnlineState ? (
                <>
                  <Wifi className="w-3 h-3" />
                  <span>En línea</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3" />
                  <span>Sin conexión</span>
                </>
              )}
            </div>

            {/* Notifications */}
            {showNotifications && (
              <div className="relative">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className={`p-2 rounded-xl transition-all relative ${
                    showNotifDropdown ? "bg-blue-100" : "hover:bg-slate-100"
                  }`}
                >
                  <Bell
                    className={`w-5 h-5 ${
                      unreadCount > 0 ? "text-blue-600" : "text-slate-600"
                    }`}
                  />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-gradient-primary text-white border-2 border-white rounded-full text-[10px] flex items-center justify-center font-bold shadow-lg">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowNotifDropdown(false)}
                    ></div>
                    <div className="absolute right-0 mt-2 w-80 glass rounded-2xl shadow-2xl z-50 overflow-hidden border border-white/20 animate-slideIn">
                      {/* Header */}
                      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-blue-500/5 to-purple-500/5">
                        <div>
                          <h3 className="text-slate-900 text-sm font-bold">
                            Notificaciones
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {unreadCount} sin leer
                          </p>
                        </div>
                        <button
                          onClick={() => setShowNotifDropdown(false)}
                          className="p-1 hover:bg-white/10 rounded-lg transition-all"
                        >
                          <X className="w-4 h-4 text-slate-600" />
                        </button>
                      </div>

                      {/* Notifications List */}
                      <div className="max-h-72 overflow-y-auto">
                        {notifications.length > 0 ? (
                          notifications.map((notif) => (
                            <div
                              key={notif.id}
                              className={`p-4 border-b border-white/5 transition-all hover:bg-white/5 cursor-pointer ${
                                !notif.read ? "bg-blue-50/50" : ""
                              }`}
                            >
                              <div className="flex justify-between items-start gap-3">
                                <div className="flex-1">
                                  <h4 className="text-sm font-bold text-slate-900">
                                    {notif.title}
                                  </h4>
                                  <p className="text-xs text-slate-600 mt-1">
                                    {notif.desc}
                                  </p>
                                  <p className="text-[10px] text-slate-500 mt-2 font-medium">
                                    {notif.time}
                                  </p>
                                </div>
                                {!notif.read && (
                                  <button
                                    onClick={() => markAsRead(notif.id)}
                                    className="p-1.5 hover:bg-blue-100 rounded-lg transition-all flex-shrink-0"
                                  >
                                    <Check className="w-4 h-4 text-blue-600" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-8 text-center">
                            <p className="text-slate-500 text-sm font-medium">
                              Sin notificaciones
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllAsRead}
                          className="w-full p-3 text-center text-sm font-bold text-blue-600 hover:bg-white/5 transition-all border-t border-white/10 bg-blue-50/30"
                        >
                          Marcar todo como leído
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
