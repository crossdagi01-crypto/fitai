'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CustomIcons } from '@/components/custom-icons';
import { Icons } from '@/components/icons';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'STREAK' | 'WORKOUT' | 'DIET' | 'BILLING' | 'SYSTEM';
  time: string;
  read: boolean;
  color: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    title: 'Streak Milestone!',
    description:
      'Congratulations! You have logged workouts for 7 consecutive days. Keep the momentum going!',
    category: 'STREAK',
    time: '2 hours ago',
    read: false,
    color: 'from-orange-500 to-amber-500'
  },
  {
    id: 'n2',
    title: 'Coach Sarah updated your Meal Plan',
    description:
      'Based on your recent weight log (75.2kg), Sarah Chen tweaked your calorie targets to optimize body fat loss.',
    category: 'DIET',
    time: '5 hours ago',
    read: false,
    color: 'from-blue-500 to-cyan-500'
  },
  {
    id: 'n3',
    title: 'Subscription Activated',
    description:
      'Your FitLife AI Pro Plan is now active. Access to coaches, unlimited custom programs, and analysis unlocked.',
    category: 'BILLING',
    time: '1 day ago',
    read: true,
    color: 'from-purple-500 to-pink-500'
  },
  {
    id: 'n4',
    title: 'Training Plan Generated',
    description:
      'Your 4-day Hypertrophy split has been generated. Ready to log your first session of the week?',
    category: 'WORKOUT',
    time: '2 days ago',
    read: true,
    color: 'from-emerald-500 to-teal-500'
  },
  {
    id: 'n5',
    title: 'Welcome to FitLife AI!',
    description:
      'Onboarding complete! Your personalized fitness timeline is ready. Start by checking your daily overview.',
    category: 'SYSTEM',
    time: '3 days ago',
    read: true,
    color: 'from-[#4F8EF7] to-[#7B5EA7]'
  }
];

export function NotificationsClient() {
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const toggleRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n)));
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className='space-y-6 max-w-2xl'>
      <div className='flex items-center justify-between'>
        <div>
          <h1 className='text-2xl font-bold'>Notifications</h1>
          <p className='text-sm text-muted-foreground mt-1'>
            Stay updated with your daily streaks, goals, and coach updates.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button variant='outline' size='sm' onClick={markAllRead} className='text-xs'>
            Mark all as read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card className='border-dashed flex flex-col items-center justify-center p-12 text-center'>
          <div className='h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3'>
            <CustomIcons.Mailbox size={28} />
          </div>
          <p className='font-semibold'>All caught up!</p>
          <p className='text-xs text-muted-foreground mt-0.5'>No new notifications at this time.</p>
        </Card>
      ) : (
        <div className='space-y-3'>
          <AnimatePresence initial={false}>
            {notifications.map((n) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: 8 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                <Card
                  className={`overflow-hidden transition-all duration-200 ${
                    n.read
                      ? 'opacity-70 bg-background/50'
                      : 'bg-gradient-to-r from-background via-background to-muted/20 border-l-4'
                  }`}
                  style={!n.read ? { borderLeftColor: 'rgb(79, 142, 247)' } : {}}
                >
                  <CardContent className='p-4 flex gap-4 items-start justify-between'>
                    <div className='flex gap-3 items-start'>
                      <div
                        className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br ${n.color} text-white font-bold shrink-0 text-sm shadow-sm`}
                      >
                        {n.category.charAt(0)}
                      </div>
                      <div className='space-y-1'>
                        <div className='flex items-center gap-2'>
                          <p
                            className={`font-semibold text-sm ${!n.read ? 'text-foreground' : 'text-muted-foreground'}`}
                          >
                            {n.title}
                          </p>
                          {!n.read && <span className='h-1.5 w-1.5 rounded-full bg-[#4F8EF7]' />}
                        </div>
                        <p className='text-xs text-muted-foreground leading-relaxed'>
                          {n.description}
                        </p>
                        <span className='text-[10px] text-muted-foreground block mt-1'>
                          {n.time}
                        </span>
                      </div>
                    </div>

                    <div className='flex items-center gap-1 shrink-0'>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground'
                        onClick={() => toggleRead(n.id)}
                      >
                        <Icons.eyeOff size={14} />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        className='h-7 w-7 rounded-lg text-muted-foreground hover:text-red-500'
                        onClick={() => deleteNotification(n.id)}
                      >
                        <span className='text-xs'>✕</span>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
