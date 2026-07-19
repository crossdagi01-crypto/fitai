'use client';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { CustomIcons } from '@/components/custom-icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { navGroups } from '@/config/nav-config';
import { useMediaQuery } from '@/hooks/use-media-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as React from 'react';
import { Icons } from '../icons';
import { useSession } from '@/hooks/use-session';

interface AppSidebarProps {
  defaultRole?: string;
}

export default function AppSidebar({ defaultRole }: AppSidebarProps) {
  const pathname = usePathname();
  const { isOpen } = useMediaQuery();
  const { data: session, signOut } = useSession();
  const router = useRouter();
  const user = session?.user;
  const userRole = defaultRole ?? user?.role ?? 'CLIENT';

  const [balance, setBalance] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (session) {
      fetch('/api/user/balance')
        .then(async (res) => {
          const contentType = res.headers.get('content-type') ?? '';
          if (!res.ok || !contentType.includes('application/json')) {
            throw new Error('Balance endpoint did not return JSON');
          }
          return res.json();
        })
        .then((data) => {
          if (typeof data.balance === 'number') {
            setBalance(data.balance);
          }
        })
        .catch((err) => console.error('Error fetching balance:', err));
    }
  }, [session, pathname]);

  // Filter nav groups based on user role
  const filteredGroups = navGroups.filter((group) => {
    const label = group.label?.toLowerCase();
    const role = userRole?.toLowerCase();
    if (label === 'client') {
      return role === 'client' || role === 'admin' || role === 'partner';
    }
    if (label === 'admin') {
      return role === 'admin';
    }
    if (label === 'partner') {
      return role === 'partner' || role === 'admin';
    }
    if (label === 'coach') {
      return role === 'coach' || role === 'admin' || role === 'client';
    }
    if (label === 'gym & cafe') {
      return role === 'gym' || role === 'cafe' || role === 'admin';
    }
    return true;
  });

  React.useEffect(() => {
    // Side effects based on sidebar state changes
  }, [isOpen]);

  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader className='group-data-[collapsible=icon]:pt-4'>
        {/* FitLife AI Logo */}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size='lg' asChild>
              <Link href='/dashboard'>
                <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-white'>
                  <CustomIcons.Strength size={18} className='text-white' title='FitLife AI' />
                </div>
                <div className='grid flex-1 text-left text-sm leading-tight'>
                  <span className='truncate font-semibold flex items-center justify-between gap-1'>
                    <span>FitLife AI</span>
                    {balance !== null && (
                      <span className='text-[10px] bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-1.5 py-0.5 rounded font-mono font-medium shadow-sm shrink-0'>
                        {balance.toLocaleString()} ETB
                      </span>
                    )}
                  </span>
                  <span className='text-muted-foreground truncate text-xs capitalize'>
                    {userRole === 'CLIENT'
                      ? `${((session?.user as any)?.plan || 'FREE').toLowerCase()} plan`
                      : `${userRole.toLowerCase()} portal`}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className='overflow-x-hidden'>
        {filteredGroups.map((group) => (
          <SidebarGroup key={group.label || 'ungrouped'} className='py-0'>
            {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
            <SidebarMenu>
              {group.items.map((item) => {
                // Hide role-restricted items from users without that role
                if (item.access?.role && item.access.role.toUpperCase() !== userRole) {
                  return null;
                }

                // Hide client-level 'Invite & Earn' if user is already a partner
                if (item.title === 'Invite & Earn' && userRole === 'PARTNER') {
                  return null;
                }

                const isCoachPortal = item.title === 'Coach Dashboard';
                const displayTitle =
                  isCoachPortal && userRole !== 'COACH' && userRole !== 'ADMIN'
                    ? 'Become a Coach'
                    : item.title;

                const Icon = item.icon ? Icons[item.icon as keyof typeof Icons] : Icons.logo;
                return item?.items && item?.items?.length > 0 ? (
                  <Collapsible
                    key={item.title}
                    asChild
                    defaultOpen={
                      item.title === 'Admin Panel' || item.access?.role === 'admin' || item.isActive
                    }
                    className='group/collapsible'
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton tooltip={displayTitle} isActive={pathname === item.url}>
                          {item.icon && <Icon />}
                          <span>{displayTitle}</span>
                          <Icons.chevronRight className='ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items?.map((subItem) => {
                            if (
                              subItem.access?.role &&
                              subItem.access.role.toUpperCase() !== userRole
                            ) {
                              return null;
                            }
                            return (
                              <SidebarMenuSubItem key={subItem.title}>
                                <SidebarMenuSubButton asChild isActive={pathname === subItem.url}>
                                  <Link href={subItem.url}>
                                    <span>{subItem.title}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            );
                          })}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                ) : (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={displayTitle}
                      isActive={pathname === item.url}
                    >
                      <Link href={item.url}>
                        <Icon />
                        <span>{displayTitle}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size='lg'
                  className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
                >
                  <Avatar className='h-8 w-8 rounded-lg'>
                    <AvatarImage src={user?.image ?? ''} alt={user?.name ?? ''} />
                    <AvatarFallback className='rounded-lg bg-gradient-to-br from-[#4F8EF7] to-[#7B5EA7] text-white'>
                      {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div className='grid flex-1 text-left text-sm leading-tight'>
                    <span className='truncate font-semibold'>{user?.name ?? 'User'}</span>
                    <span className='text-muted-foreground truncate text-xs'>{user?.email}</span>
                  </div>
                  <Icons.chevronsDown className='ml-auto size-4' />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
                side='bottom'
                align='end'
                sideOffset={4}
              >
                <DropdownMenuLabel className='p-0 font-normal'>
                  <div className='flex items-center gap-2 px-2 py-2'>
                    <Avatar className='h-8 w-8 rounded-lg'>
                      <AvatarImage src={user?.image ?? ''} />
                      <AvatarFallback className='rounded-lg'>
                        {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className='text-sm font-semibold'>{user?.name}</p>
                      <p className='text-muted-foreground text-xs'>{user?.email}</p>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>
                    <Icons.account className='mr-2 h-4 w-4' />
                    Profile & Goals
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/partner')}>
                    <Icons.workspace className='mr-2 h-4 w-4' />
                    Invite & Earn
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/notifications')}>
                    <Icons.notification className='mr-2 h-4 w-4' />
                    Notifications
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push('/dashboard/billing')}>
                    <Icons.creditCard className='mr-2 h-4 w-4' />
                    Billing
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className='text-red-600 focus:text-red-600'
                  onClick={() => signOut({ callbackUrl: '/auth/sign-in' })}
                >
                  <Icons.logout className='mr-2 h-4 w-4' />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
