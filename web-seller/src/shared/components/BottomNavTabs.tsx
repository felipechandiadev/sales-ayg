"use client";

import React, { useState, useEffect } from "react";
import { Home, Users, History, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";

type TabType = "home" | "clientes" | "ventas" | "perfil";

interface BottomNavTabsProps {
  activeTab?: TabType;
}

export function BottomNavTabs({ activeTab }: BottomNavTabsProps) {
  const pathname = usePathname();
  const [currentTab, setCurrentTab] = useState<TabType | null>(null);
  const [isMounted, setIsMounted] = useState(false);

  // Determine which tab should be active based on pathname
  useEffect(() => {
    setIsMounted(true);
    
    let tab: TabType | null = null;
    
    // Don't highlight any tab if we're in intermediate routes
    if (pathname.includes("nueva-venta")) {
      tab = null;
    } else if (pathname.includes("cobranza")) {
      tab = null;
    } else if (pathname.includes("notificaciones")) {
      tab = null;
    } else if (pathname === "/home" || pathname === "/") {
      tab = "home";
    } else if (pathname.includes("clientes")) {
      tab = "clientes";
    } else if (pathname.includes("ventas")) {
      tab = "ventas";
    } else if (pathname.includes("perfil")) {
      tab = "perfil";
    } else {
      tab = null;
    }
    
    setCurrentTab(tab);
  }, [pathname]);

  const tabs = [
    {
      id: "home" as TabType,
      label: "Inicio",
      href: "/home",
      icon: Home,
      color: "from-blue-500 to-blue-600",
    },
    {
      id: "clientes" as TabType,
      label: "Clientes",
      href: "/clientes",
      icon: Users,
      color: "from-purple-500 to-purple-600",
    },
    {
      id: "ventas" as TabType,
      label: "Historial",
      href: "/ventas",
      icon: History,
      color: "from-amber-500 to-amber-600",
    },
    {
      id: "perfil" as TabType,
      label: "Perfil",
      href: "/perfil",
      icon: User,
      color: "from-pink-500 to-pink-600",
    },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 w-full z-50" suppressHydrationWarning>
      <div className="mx-auto w-full max-w-md">
        {/* Blur background */}
        <div className="absolute inset-0 glass rounded-t-3xl border-t border-white/20"></div>

        {/* Tab container */}
        <div className="relative flex justify-around items-end px-2 sm:px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))] gap-2 min-w-full">
          {isMounted && tabs.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            
            // Insert logo after Clientes tab (index 1)
            const showLogo = index === 1;

            return (
              <React.Fragment key={`tab-${tab.id}`}>
                <Link
                  href={tab.href}
                  className={`flex flex-col items-center transition-all duration-300 relative group ${
                    isActive ? "scale-110" : "hover:scale-105"
                  }`}
                >
                {/* Active indicator background */}
                {isActive && (
                  <div
                    className={`absolute -inset-3 bg-gradient-to-b ${tab.color} rounded-2xl opacity-10 blur-lg`}
                  ></div>
                )}

                {/* Icon circle */}
                <div
                  className={`relative flex items-center justify-center w-12 h-12 rounded-2xl transition-all duration-300 ${
                    isActive
                      ? `bg-gradient-to-b ${tab.color} text-white shadow-lg shadow-blue-500/30`
                      : "bg-white/5 text-slate-400 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                {/* Label */}
                <span
                  className={`text-[10px] font-bold uppercase mt-1 tracking-widest transition-all duration-300 ${
                    isActive
                      ? "text-slate-900 font-black"
                      : "text-slate-500 group-hover:text-slate-600"
                  }`}
                >
                  {tab.label}
                </span>

                {/* Active dot - REMOVED */}
              </Link>
              {showLogo && (
                <div className="flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-blue-500 to-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/30 p-2">
                    <Image
                      src="/logo.svg"
                      alt="AyG Logo"
                      width={24}
                      height={24}
                      className="w-6 h-6"
                    />
                  </div>
                </div>
              )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
