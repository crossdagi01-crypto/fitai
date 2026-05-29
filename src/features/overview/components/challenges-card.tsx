'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Calendar } from 'lucide-react';
import { toast } from 'sonner';

interface Challenge {
  id: string;
  name: string;
  description: string;
  goal: string;
  targetValue: number;
  startDate: string;
  endDate: string;
  participants: number;
  creatorName: string;
}

export function ChallengesCard() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [joined, setJoined] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/social?type=challenges')
      .then((r) => r.json())
      .then((d) => setChallenges(d.challenges ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function joinChallenge(id: string) {
    const res = await fetch('/api/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'join_challenge', challengeId: id })
    });
    if (res.ok) {
      setJoined((prev) => new Set([...prev, id]));
      toast.success('Joined challenge! 🎯');
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className='p-6'>
          <div className='space-y-3'>
            {[1, 2].map((i) => (
              <div key={i} className='h-16 animate-pulse bg-muted rounded-lg' />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className='pb-3'>
        <CardTitle className='text-base'>🎯 Active Challenges</CardTitle>
      </CardHeader>
      <CardContent className='space-y-3'>
        {challenges.map((c) => {
          const daysLeft = Math.max(
            0,
            Math.ceil((new Date(c.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
          );
          const isJoined = joined.has(c.id);

          return (
            <div
              key={c.id}
              className='rounded-lg border p-3 space-y-2 hover:bg-muted/30 transition-colors'
            >
              <div className='flex items-start justify-between gap-2'>
                <div>
                  <p className='font-medium text-sm'>{c.name}</p>
                  <p className='text-xs text-muted-foreground'>{c.description}</p>
                </div>
                <Button
                  size='sm'
                  variant={isJoined ? 'secondary' : 'default'}
                  onClick={() => !isJoined && joinChallenge(c.id)}
                  disabled={isJoined}
                  className='shrink-0 text-xs h-7'
                >
                  {isJoined ? '✓ Joined' : 'Join'}
                </Button>
              </div>
              <div className='flex items-center gap-3 text-xs text-muted-foreground'>
                <span className='flex items-center gap-1'>
                  <Users size={12} />
                  {c.participants} participants
                </span>
                <span className='flex items-center gap-1'>
                  <Calendar size={12} />
                  {daysLeft} days left
                </span>
                <Badge variant='outline' className='text-xs h-5'>
                  {c.goal}
                </Badge>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
