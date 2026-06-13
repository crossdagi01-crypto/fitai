import { NavGroup } from '@/types';

/**
 * FitLife AI — Navigation Configuration
 *
 * Role-based access:
 * - Client routes: default (all logged-in users)
 * - Admin routes: access: { role: 'admin' }
 * - Partner routes: access: { role: 'partner' }
 */
export const navGroups: NavGroup[] = [
  {
    label: 'Client',
    items: [
      {
        title: 'Dashboard',
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: true,
        shortcut: ['d', 'd'],
        items: []
      },
      {
        title: 'Meal Plan',
        url: '/dashboard/meals',
        icon: 'product',
        isActive: false,
        shortcut: ['m', 'm'],
        items: [
          {
            title: 'My Plan',
            url: '/dashboard/meals',
            icon: 'product'
          },
          {
            title: 'Food Browser',
            url: '/dashboard/meals/foods',
            icon: 'product'
          },
          {
            title: 'Cafe Finder',
            url: '/dashboard/finder?type=cafe',
            icon: 'product'
          },
          {
            title: 'Shopping List',
            url: '/dashboard/meals/shopping',
            icon: 'product'
          }
        ]
      },
      {
        title: 'Training',
        url: '/dashboard/workout',
        icon: 'kanban',
        isActive: false,
        shortcut: ['t', 't'],
        items: [
          {
            title: "Today's Workout",
            url: '/dashboard/workout',
            icon: 'kanban'
          },
          {
            title: 'My Program',
            url: '/dashboard/training',
            icon: 'kanban'
          },
          {
            title: 'Gym Finder',
            url: '/dashboard/finder?type=gym',
            icon: 'kanban'
          },
          {
            title: 'Gym Browser',
            url: '/dashboard/training/exercises',
            icon: 'kanban'
          }
        ]
      },
      {
        title: 'Gym Finder',
        url: '/dashboard/finder?type=gym',
        icon: 'activity',
        isActive: false,
        shortcut: ['g', 'f'],
        items: []
      },
      {
        title: 'Cafe Finder',
        url: '/dashboard/finder?type=cafe',
        icon: 'pizza',
        isActive: false,
        shortcut: ['c', 'f'],
        items: []
      },
      {
        title: 'Progress',
        url: '/dashboard/progress',
        icon: 'dashboard',
        isActive: false,
        shortcut: ['p', 'p'],
        items: []
      },
      {
        title: 'Coach Chat',
        url: '/dashboard/coach',
        icon: 'chat',
        isActive: false,
        shortcut: ['c', 'c'],
        items: []
      },
      {
        title: 'Invite & Earn',
        url: '/dashboard/partner',
        icon: 'workspace',
        isActive: false,
        shortcut: ['i', 'i'],
        items: []
      }
    ]
  },
  {
    label: 'Admin',
    items: [
      {
        title: 'Admin Panel',
        url: '/dashboard/admin',
        icon: 'teams',
        isActive: false,
        shortcut: ['a', 'a'],
        access: { role: 'admin' },
        items: [
          {
            title: 'Clients',
            url: '/dashboard/admin/clients',
            icon: 'teams'
          },
          {
            title: 'Plan Reviews',
            url: '/dashboard/admin/reviews',
            icon: 'teams'
          },
          {
            title: 'Analytics',
            url: '/dashboard/admin/analytics',
            icon: 'dashboard'
          },
          {
            title: 'Revenue',
            url: '/dashboard/admin/revenue',
            icon: 'billing'
          },
          {
            title: 'Financials',
            url: '/dashboard/admin/financials',
            icon: 'billing'
          },
          {
            title: 'Partners',
            url: '/dashboard/admin/partners',
            icon: 'workspace'
          },
          {
            title: 'Referral Program',
            url: '/dashboard/admin/referral-manager',
            icon: 'workspace'
          },
          {
            title: 'AI Config & Costs',
            url: '/dashboard/admin/settings',
            icon: 'notification'
          },
          {
            title: 'System Prompts',
            url: '/dashboard/admin/system-prompts',
            icon: 'post'
          },
          {
            title: 'Meal Content',
            url: '/dashboard/admin/meal-content',
            icon: 'product'
          },
          {
            title: 'Exercise Content',
            url: '/dashboard/admin/exercise-content',
            icon: 'kanban'
          },
          {
            title: 'Locations Directory',
            url: '/dashboard/admin/locations',
            icon: 'workspace'
          },
          {
            title: 'Trainer Management',
            url: '/dashboard/admin/trainers',
            icon: 'user'
          },
          {
            title: 'Audit Log',
            url: '/dashboard/admin/audit-logs',
            icon: 'account'
          },
          {
            title: 'Ads Manager',
            url: '/dashboard/admin/ads',
            icon: 'post'
          },
          {
            title: 'Alert Dispatcher',
            url: '/dashboard/admin/notifications',
            icon: 'notification'
          }
        ]
      }
    ]
  },
  {
    label: 'Partner',
    items: [
      {
        title: 'Partner Hub',
        url: '/dashboard/partner',
        icon: 'workspace',
        isActive: false,
        shortcut: ['r', 'r'],
        access: { role: 'partner' },
        items: [
          {
            title: 'Referrals',
            url: '/dashboard/partner/referrals',
            icon: 'workspace'
          },
          {
            title: 'Commissions',
            url: '/dashboard/partner/commissions',
            icon: 'billing'
          },
          {
            title: 'Payouts',
            url: '/dashboard/partner/payouts',
            icon: 'creditCard'
          }
        ]
      }
    ]
  },
  {
    label: 'Coach',
    items: [
      {
        title: 'Coach Dashboard',
        url: '/dashboard/coach-portal',
        icon: 'user',
        isActive: false
      }
    ]
  },
  {
    label: 'Gym & Cafe',
    items: [
      {
        title: 'Partner Portal',
        url: '/dashboard/partner-portal',
        icon: 'workspace',
        isActive: false
      }
    ]
  },
  {
    label: '',
    items: [
      {
        title: 'Account',
        url: '#',
        icon: 'account',
        isActive: false,
        items: [
          {
            title: 'Profile & Goals',
            url: '/dashboard/profile',
            icon: 'profile',
            shortcut: ['g', 'g']
          },
          {
            title: 'As client',
            url: '/dashboard/overview',
            icon: 'dashboard',
            access: { role: 'admin' }
          },
          {
            title: 'Notifications',
            url: '/dashboard/notifications',
            icon: 'notification',
            shortcut: ['n', 'n']
          },
          {
            title: 'Billing',
            url: '/dashboard/billing',
            icon: 'billing',
            shortcut: ['b', 'b']
          },
          {
            title: 'Wallet',
            url: '/dashboard/wallet',
            icon: 'billing'
          },
          {
            title: 'My Plans',
            url: '/dashboard/plans',
            icon: 'sparkles'
          }
        ]
      }
    ]
  }
];
