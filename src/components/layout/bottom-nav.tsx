'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Utensils, Dumbbell, TrendingUp, User, Wallet } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';
import { useSession } from 'next-auth/react';

export function BottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const isPartner = session?.user?.role === 'PARTNER';

  const navItems = isPartner
    ? [
        { href: '/dashboard/partner', label: 'Hub', icon: Home },
        { href: '/dashboard/wallet', label: 'Wallet', icon: Wallet },
        { href: '/dashboard/profile', label: 'Profile', icon: User }
      ]
    : [
        { href: '/dashboard/overview', label: 'Home', icon: Home },
        { href: '/dashboard/meals', label: 'Meals', icon: Utensils },
        { href: '/dashboard/training', label: 'Training', icon: Dumbbell },
        { href: '/dashboard/progress', label: 'Progress', icon: TrendingUp },
        { href: '/dashboard/profile', label: 'Profile', icon: User }
      ];

  return (
    <nav className='fixed bottom-0 left-0 right-0 z-50 md:hidden' aria-label='Mobile navigation'>
      {/* Frosted glass blur panel */}
      <div className='relative border-t border-white/8 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 pb-safe'>
        {/* Active pill indicator */}
        <div className='flex h-16 items-end justify-around px-2 pb-1'>
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'relative flex flex-1 flex-col items-center justify-center gap-1 py-2 h-full transition-all duration-200 min-h-[48px]'
                )}
                aria-current={active ? 'page' : undefined}
              >
                {/* Active background pill */}
                {active && (
                  <motion.div
                    layoutId='bottom-nav-pill'
                    className='absolute top-0 left-1/2 -translate-x-1/2 w-12 h-1 rounded-full bg-gradient-to-r from-primary to-brand-600 shadow-[0_2px_10px_rgba(107,100,216,0.3)]'
                    transition={{ type: 'spring', stiffness: 380, damping: 35 }}
                  />
                )}

                {/* Icon container */}
                <motion.div
                  animate={active ? { scale: 1.1 } : { scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                  className={cn(
                    'relative flex items-center justify-center w-10 h-7 rounded-lg transition-colors duration-200',
                    active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon size={active ? 20 : 19} strokeWidth={active ? 2.5 : 1.8} />
                  {/* Glow when active */}
                  {active && <div className='absolute inset-0 rounded-lg bg-primary/10' />}
                </motion.div>

                {/* Label */}
                <span
                  className={cn(
                    'text-[10px] tracking-tight leading-none transition-all duration-200',
                    active ? 'font-semibold text-primary' : 'font-medium text-muted-foreground'
                  )}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
