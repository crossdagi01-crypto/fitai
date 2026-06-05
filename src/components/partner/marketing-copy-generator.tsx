'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import {
  IconBrandInstagram,
  IconVideo,
  IconBrandTwitter,
  IconMail,
  IconBrain,
  IconCopy,
  IconLoader2
} from '@tabler/icons-react';

export function MarketingCopyGenerator() {
  const [platform, setPlatform] = useState('instagram');
  const [tone, setTone] = useState('motivating');
  const [topic, setTopic] = useState('general');
  const [customTopic, setCustomTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedCopy, setGeneratedCopy] = useState<string | null>(null);

  const platforms = [
    { id: 'instagram', label: 'Instagram Caption', icon: IconBrandInstagram },
    { id: 'tiktok', label: 'TikTok/Reels Script', icon: IconVideo },
    { id: 'twitter', label: 'Twitter/X Post', icon: IconBrandTwitter },
    { id: 'email', label: 'Email / Newsletter', icon: IconMail }
  ];

  const tones = [
    { id: 'motivating', label: 'Motivating 🔥' },
    { id: 'scientific', label: 'Scientific 🔬' },
    { id: 'casual', label: 'Casual 💬' },
    { id: 'salesy', label: 'Salesy 💰' }
  ];

  const topics = [
    { id: 'general', label: 'General Invite' },
    { id: 'weight_loss', label: 'Weight Loss & Diet' },
    { id: 'muscle_gain', label: 'Muscle Gain & Strength' },
    { id: 'habits', label: 'Daily Habits & Streaks' },
    { id: 'custom', label: 'Custom Niche...' }
  ];

  const handleGenerate = async () => {
    setIsGenerating(true);
    setGeneratedCopy(null);

    const actualTopic = topic === 'custom' ? customTopic || 'general fitness' : topic;

    try {
      const response = await fetch('/api/partner/marketing-copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          tone,
          topic: actualTopic
        })
      });

      if (!response.ok) {
        throw new Error('Failed to generate marketing copy');
      }

      const data = await response.json();
      setGeneratedCopy(data.copy);
      toast.success('AI Marketing Copy generated!');
    } catch (error) {
      console.error(error);
      toast.error('AI Generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success('Copied copy to clipboard!'))
      .catch(() => toast.error('Failed to copy text'));
  };

  return (
    <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-xl overflow-hidden'>
      <CardHeader className='pb-3 border-b border-border/40'>
        <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
          <IconBrain className='w-4 h-4 text-[#7B5EA7]' /> AI Partner Marketing Assistant
        </CardTitle>
      </CardHeader>
      <CardContent className='p-5 space-y-4'>
        <div className='grid gap-4 sm:grid-cols-2'>
          {/* Select Platform */}
          <div className='space-y-1.5'>
            <label
              htmlFor='platform-group'
              className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
            >
              Target Channel
            </label>
            <div
              id='platform-group'
              role='group'
              aria-label='Target channel'
              className='grid grid-cols-2 gap-2'
            >
              {platforms.map((p) => {
                const PlatformIcon = p.icon;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPlatform(p.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                      platform === p.id
                        ? 'bg-[#7B5EA7]/10 border-[#7B5EA7] text-[#7B5EA7]'
                        : 'border-border/60 bg-background/30 text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                    }`}
                  >
                    <PlatformIcon className='w-4 h-4 shrink-0' />
                    {p.label.split(' ')[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Select Tone */}
          <div className='space-y-1.5'>
            <label
              htmlFor='tone-group'
              className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
            >
              Copy Tone
            </label>
            <div
              id='tone-group'
              role='group'
              aria-label='Copy tone'
              className='grid grid-cols-2 gap-2'
            >
              {tones.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTone(t.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                    tone === t.id
                      ? 'bg-[#7B5EA7]/10 border-[#7B5EA7] text-[#7B5EA7]'
                      : 'border-border/60 bg-background/30 text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Niche/Topic selection */}
        <div className='space-y-2'>
          <label
            htmlFor='topic-group'
            className='text-xs font-bold text-muted-foreground uppercase tracking-wider'
          >
            Campaign Niche / Focus Topic
          </label>
          <div
            id='topic-group'
            role='group'
            aria-label='Campaign niche'
            className='flex flex-wrap gap-2'
          >
            {topics.map((t) => (
              <button
                key={t.id}
                onClick={() => setTopic(t.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
                  topic === t.id
                    ? 'bg-[#4F8EF7]/10 border-[#4F8EF7] text-[#4F8EF7]'
                    : 'border-border/50 bg-background/20 text-muted-foreground hover:bg-muted/40 hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {topic === 'custom' && (
            <input
              type='text'
              placeholder='e.g., Post-pregnancy fitness, office posture alignment...'
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              className='w-full mt-2 rounded-xl border bg-background/40 px-3.5 py-2.5 text-xs placeholder:text-muted-foreground/60 border-border/80 focus:outline-none focus:border-[#7B5EA7]'
            />
          )}
        </div>

        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          className='w-full rounded-xl bg-gradient-to-r from-[#7B5EA7] to-[#4F8EF7] hover:opacity-90 text-white font-bold gap-2 text-xs py-2.5'
        >
          {isGenerating ? (
            <>
              <IconLoader2 className='w-4 h-4 animate-spin' />
              Generating Marketing Copy with AI...
            </>
          ) : (
            <>
              <IconBrain className='w-4 h-4' />
              Generate Marketing Assets
            </>
          )}
        </Button>

        {/* Output */}
        {generatedCopy && (
          <div className='mt-4 p-4 rounded-xl border bg-background/30 border-border/60 space-y-3'>
            <div className='flex items-center justify-between'>
              <span className='text-[10px] font-black text-[#7B5EA7] uppercase tracking-widest'>
                AI Generated Options
              </span>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => handleCopy(generatedCopy)}
                className='h-7 text-[10px] font-semibold gap-1 text-[#7B5EA7] hover:bg-[#7B5EA7]/10'
              >
                <IconCopy className='w-3 h-3' /> Copy All
              </Button>
            </div>
            <div className='text-xs text-foreground/90 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto font-sans pr-1 scrollbar-thin'>
              {generatedCopy}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
