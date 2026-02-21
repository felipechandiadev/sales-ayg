"use client";

import { usePathname, useRouter } from "next/navigation";
import styles from "./InventoryTabs.module.css";

const tabs = [
  { label: "Productos", path: "/admin/inventory/products" },
  { label: "Categorías", path: "/admin/inventory/categories" },
  { label: "Unidades", path: "/admin/inventory/units" },
];

export default function InventoryTabs() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className={styles.tabs}>
      {tabs.map((tab) => (
        <button
          key={tab.path}
          className={`${styles.tab} ${pathname === tab.path ? styles.active : ""}`}
          onClick={() => router.push(tab.path)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}