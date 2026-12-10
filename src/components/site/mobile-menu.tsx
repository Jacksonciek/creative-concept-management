"use client";

import { useEffect, useId, useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";

type Props = {
  items: { href: string; label: string }[];
  consultLabel: string;
  openLabel: string;
  closeLabel: string;
};

export function MobileMenu({ items, consultLabel, openLabel, closeLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const pathname = usePathname();
  const id = useId();
  // Close automatically after navigating (the path differs from where it was opened).
  const isOpen = open && openedAt === pathname;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => {
          setOpen(!isOpen);
          setOpenedAt(pathname);
        }}
        className="rounded-lg border border-border px-3 py-1.5 text-sm"
      >
        {isOpen ? closeLabel : openLabel}
      </button>
      {isOpen && (
        <div id={id} className="glass absolute inset-x-3 top-full mt-2 rounded-2xl p-4 sm:inset-x-6">
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-lg px-3 py-3 text-base hover:bg-white/5">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/register/client"
            className="bg-gradient-accent mt-3 block rounded-xl px-4 py-3 text-center font-semibold sm:hidden"
          >
            {consultLabel}
          </Link>
        </div>
      )}
    </div>
  );
}
