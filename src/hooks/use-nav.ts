'use client';

/**
 * Navigation filtering hook — FitLife AI (NextAuth version)
 * Replaces Clerk-based organization RBAC with session role-based filtering
 */

import { useMemo } from 'react';
import { useSession } from '@/hooks/use-session';
import type { NavItem, NavGroup } from '@/types';

export function useFilteredNavItems(items: NavItem[]) {
  const { data: session } = useSession();
  const userRole = session?.user?.role ?? 'CLIENT';

  return useMemo(() => {
    return items
      .filter((item) => {
        if (!item.access?.role) return true;
        return item.access.role.toUpperCase() === userRole;
      })
      .map((item) => {
        if (item.items && item.items.length > 0) {
          return {
            ...item,
            items: item.items.filter((child) => {
              if (!child.access?.role) return true;
              return child.access.role.toUpperCase() === userRole;
            })
          };
        }
        return item;
      });
  }, [items, userRole]);
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const allItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const filteredItems = useFilteredNavItems(allItems);

  return useMemo(() => {
    const filteredSet = new Set(filteredItems.map((item) => item.title));
    return groups
      .map((group) => ({
        ...group,
        items: filteredItems.filter((item) =>
          group.items.some((gi) => gi.title === item.title && filteredSet.has(gi.title))
        )
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, filteredItems]);
}
