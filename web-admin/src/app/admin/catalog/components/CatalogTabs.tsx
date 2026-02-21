"use client";

import { usePathname, useRouter } from "next/navigation";
import styles from "./InventoryTabs.module.css";

const tabs = [
  { label: "Productos", path: "/admin/catalog/products" },
  { label: "Categorías", path: "/admin/catalog/categories" },
  { label: "Unidades", path: "/admin/catalog/units" },
];

export default function CatalogTabs() {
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