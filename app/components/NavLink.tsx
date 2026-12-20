"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { forwardRef, useCallback, type ComponentPropsWithoutRef } from "react";
import { saveDataOn } from "../../ui/garden/search-full.mjs";

type LinkProps = ComponentPropsWithoutRef<typeof Link>;

const prefetched = new Set<string>();

function hrefString(href: LinkProps["href"]): string | null {
  if (typeof href === "string") return href;
  if (href && typeof href === "object" && typeof href.pathname === "string") {
    return `${href.pathname}${href.search ?? ""}${href.hash ?? ""}`;
  }
  return null;
}

function useOptionalRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

/**
 * Internal navigation link that avoids viewport prefetch storms on index/list
 * pages (home, archive, columns, handbook nav) and prefetches only the single
 * route the reader shows intent toward (pointer enter, focus, or touch start).
 */
export const NavLink = forwardRef<HTMLAnchorElement, LinkProps>(function NavLink(
  { href, onPointerEnter, onFocus, onTouchStart, ...props },
  ref,
) {
  const router = useOptionalRouter();
  const warm = useCallback(() => {
    if (!router) return;
    if (process.env.NODE_ENV !== "production") return;
    if (saveDataOn()) return;
    const target = hrefString(href);
    if (!target || target.startsWith("#") || prefetched.has(target)) return;
    prefetched.add(target);
    try {
      router.prefetch(target);
    } catch {
      prefetched.delete(target);
    }
  }, [href, router]);

  return (
    <Link
      ref={ref}
      href={href}
      prefetch={false}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        warm();
      }}
      onFocus={(event) => {
        onFocus?.(event);
        warm();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        warm();
      }}
      {...props}
    />
  );
});
