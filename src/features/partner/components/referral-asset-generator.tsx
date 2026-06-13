'use client';

import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { IconDownload, IconPhoto, IconLoader2, IconRefresh } from '@tabler/icons-react';

interface ReferralAssetGeneratorProps {
  referralCode: string;
}

type ThemeType = 'obsidian-gold' | 'teal-brand' | 'cosmic-purple';
type FormatType = 'story' | 'post';

const THEMES: Record<ThemeType, { name: string; colors: [string, string] }> = {
  'obsidian-gold': {
    name: 'Obsidian Gold',
    colors: ['#0A0A0F', '#D4AF37']
  },
  'teal-brand': {
    name: 'Teal Brand',
    colors: ['#0D6E6E', '#14B8A6']
  },
  'cosmic-purple': {
    name: 'Cosmic Purple',
    colors: ['#111118', '#7B5EA7']
  }
};

export function ReferralAssetGenerator({ referralCode }: ReferralAssetGeneratorProps) {
  const [ctaText, setCtaText] = useState('TAKE CONTROL OF YOUR HEALTH');
  const [promoText, setPromoText] = useState('USE CODE FOR PREMIUM OFFERS');
  const [selectedTheme, setSelectedTheme] = useState<ThemeType>('cosmic-purple');
  const [selectedFormat, setSelectedFormat] = useState<FormatType>('story');
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const baseAppUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://fitness.gnexuset.com';
  const referralUrl = `${baseAppUrl}/ref/${referralCode}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(
    referralUrl
  )}&color=0A0A0F&bgcolor=FFFFFF&qzone=2&format=png`;

  // Draw on Canvas and update the preview image
  const generateAsset = async (downloadAfterGen = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsGenerating(true);

    // Set high-res canvas dimensions
    const width = selectedFormat === 'story' ? 1080 : 1080;
    const height = selectedFormat === 'story' ? 1920 : 1080;
    canvas.width = width;
    canvas.height = height;

    try {
      // 1. Draw Background Gradient
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      const themeColors = THEMES[selectedTheme].colors;
      gradient.addColorStop(0, themeColors[0]);
      gradient.addColorStop(1, '#050508');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Premium Abstract Background Grids & Circles
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const step = 60;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Large soft gradient glow
      const radialGlow = ctx.createRadialGradient(
        width / 2,
        height / 2,
        10,
        width / 2,
        height / 2,
        width
      );
      radialGlow.addColorStop(0, themeColors[1] + '15'); // 8% opacity of secondary color
      radialGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = radialGlow;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, width, 0, Math.PI * 2);
      ctx.fill();

      // 3. Draw Branding Header
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 36px sans-serif';
      ctx.fillText('FITLIFE AI', width / 2, selectedFormat === 'story' ? 220 : 120);

      ctx.fillStyle = themeColors[1];
      ctx.font = '900 16px sans-serif';
      ctx.fillText(
        '• YOUR AI HEALTH ECOSYSTEM •',
        width / 2,
        selectedFormat === 'story' ? 260 : 160
      );

      // 4. Draw Main Call To Action Text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 56px sans-serif';

      // Text wrapping for CTA
      const words = ctaText.toUpperCase().split(' ');
      let line = '';
      const lines = [];
      const maxWidth = width - 160;
      const lineHeight = 68;

      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        ctx.font = '900 56px sans-serif';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
          lines.push(line);
          line = words[n] + ' ';
        } else {
          line = testLine;
        }
      }
      lines.push(line);

      let currentY = selectedFormat === 'story' ? 440 : 250;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], width / 2, currentY);
        currentY += lineHeight;
      }

      // 5. Draw QR Code Frame and Load QR Code image
      const qrSize = selectedFormat === 'story' ? 400 : 320;
      const qrX = (width - qrSize) / 2;
      const qrY = selectedFormat === 'story' ? 840 : 440;

      // Draw white rounded background plate for QR code
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(qrX - 24, qrY - 24, qrSize + 48, qrSize + 48, 32);
      ctx.fill();

      // Load QR Code from API server
      const qrImage = new Image();
      qrImage.crossOrigin = 'anonymous';
      qrImage.src = qrCodeUrl;

      await new Promise<void>((resolve, reject) => {
        qrImage.onload = () => {
          ctx.drawImage(qrImage, qrX, qrY, qrSize, qrSize);

          // Draw small "FL" brand icon overlay in center of QR code
          const brandSize = qrSize * 0.16;
          const brandX = qrX + (qrSize - brandSize) / 2;
          const brandY = qrY + (qrSize - brandSize) / 2;

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(
            brandX + brandSize / 2,
            brandY + brandSize / 2,
            brandSize / 2 + 4,
            0,
            Math.PI * 2
          );
          ctx.fill();

          ctx.fillStyle = '#0A0A0F';
          ctx.beginPath();
          ctx.arc(brandX + brandSize / 2, brandY + brandSize / 2, brandSize / 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('FL', brandX + brandSize / 2, brandY + brandSize / 2 + 6);

          resolve();
        };
        qrImage.onerror = () => {
          // Draw standard scannable mockup in case of offline / loading failure
          ctx.fillStyle = '#0A0A0F';
          ctx.fillRect(qrX, qrY, qrSize, qrSize);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText('[ SCAN QR ]', qrX + qrSize / 2, qrY + qrSize / 2);
          resolve();
        };
      });

      // 6. Draw Referral code information details
      const promoY = selectedFormat === 'story' ? 1440 : 860;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText(promoText.toUpperCase(), width / 2, promoY);

      // Draw Promo code pill
      const codeText = referralCode.toUpperCase();
      ctx.font = '900 50px monospace';
      const codeWidth = ctx.measureText(codeText).width + 60;
      const codeHeight = 84;
      const codeX = (width - codeWidth) / 2;
      const codeY = selectedFormat === 'story' ? 1490 : 900;

      ctx.fillStyle = themeColors[1];
      ctx.beginPath();
      ctx.roundRect(codeX, codeY, codeWidth, codeHeight, 20);
      ctx.fill();

      ctx.fillStyle = '#050508';
      ctx.fillText(codeText, width / 2, codeY + 58);

      // Footnote
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '16px sans-serif';
      ctx.fillText(
        'SCAN TO DOWNLOAD & SIGN UP ON FITLIFE AI',
        width / 2,
        selectedFormat === 'story' ? 1720 : 1010
      );

      // Update Preview URL
      const dataUrl = canvas.toDataURL('image/png');
      setPreviewUrl(dataUrl);

      if (downloadAfterGen) {
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = `fitlife-referral-${selectedFormat}-${referralCode}.png`;
        link.click();
        toast.success('Branded banner downloaded successfully!');
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to generate marketing asset.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Automatically refresh preview on text/theme change
  useEffect(() => {
    generateAsset(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctaText, promoText, selectedTheme, selectedFormat]);

  const handleDownload = () => {
    generateAsset(true);
  };

  return (
    <Card className='bg-card/30 backdrop-blur-md border border-border/60 shadow-xl overflow-hidden'>
      <CardHeader className='pb-3 border-b border-border/40 flex flex-row items-center justify-between'>
        <CardTitle className='text-sm font-semibold flex items-center gap-1.5'>
          <IconPhoto className='w-4 h-4 text-[#4F8EF7]' /> Custom Referral Banner Generator
        </CardTitle>
        <Button
          variant='ghost'
          size='icon'
          onClick={() => generateAsset(false)}
          disabled={isGenerating}
          className='h-8 w-8 rounded-lg'
        >
          <IconRefresh className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className='p-6'>
        <div className='grid gap-6 md:grid-cols-2'>
          {/* Controls */}
          <div className='space-y-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='cta'>Headline Call-To-Action</Label>
              <Input
                id='cta'
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                maxLength={40}
                placeholder='TAKE CONTROL OF YOUR HEALTH'
                className='rounded-xl border-border/80'
              />
              <span className='text-[10px] text-muted-foreground self-end'>
                {ctaText.length}/40 characters
              </span>
            </div>

            <div className='space-y-1.5'>
              <Label htmlFor='promo'>Sub-Promo Info</Label>
              <Input
                id='promo'
                value={promoText}
                onChange={(e) => setPromoText(e.target.value)}
                maxLength={40}
                placeholder='USE CODE FOR PREMIUM OFFERS'
                className='rounded-xl border-border/80'
              />
              <span className='text-[10px] text-muted-foreground self-end'>
                {promoText.length}/40 characters
              </span>
            </div>

            <div className='space-y-2'>
              <Label>Design Theme Theme</Label>
              <div className='grid grid-cols-3 gap-2'>
                {(Object.keys(THEMES) as ThemeType[]).map((theme) => (
                  <button
                    key={theme}
                    onClick={() => setSelectedTheme(theme)}
                    className={`h-10 px-2.5 rounded-xl border text-xs font-semibold capitalize flex items-center justify-center gap-1.5 transition-all ${
                      selectedTheme === theme
                        ? 'border-[#4F8EF7] bg-[#4F8EF7]/10 text-[#4F8EF7]'
                        : 'border-border/80 hover:bg-muted/40'
                    }`}
                  >
                    <span
                      className='w-3.5 h-3.5 rounded-full inline-block border border-white/10'
                      style={{ backgroundColor: THEMES[theme].colors[1] }}
                    />
                    {THEMES[theme].name.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>

            <div className='space-y-2'>
              <Label>Layout Format</Label>
              <div className='grid grid-cols-2 gap-2'>
                {(['story', 'post'] as const).map((format) => (
                  <button
                    key={format}
                    onClick={() => setSelectedFormat(format)}
                    className={`h-10 rounded-xl border text-xs font-semibold capitalize flex items-center justify-center gap-1 transition-all ${
                      selectedFormat === format
                        ? 'border-[#7B5EA7] bg-[#7B5EA7]/10 text-[#7B5EA7]'
                        : 'border-border/80 hover:bg-muted/40'
                    }`}
                  >
                    {format === 'story' ? 'Instagram Story (9:16)' : 'Square Feed Post (1:1)'}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={handleDownload}
              disabled={isGenerating}
              className='w-full rounded-xl bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7] hover:opacity-90 text-white font-black py-2.5 gap-2 shadow-lg'
            >
              {isGenerating ? (
                <IconLoader2 className='w-4 h-4 animate-spin' />
              ) : (
                <IconDownload className='w-4 h-4' />
              )}
              Download Social Graphics Banner
            </Button>
          </div>

          {/* Visual Preview */}
          <div className='flex flex-col items-center justify-center border border-dashed border-border/60 rounded-2xl p-4 bg-muted/20 min-h-[350px] relative'>
            <canvas ref={canvasRef} className='hidden' />

            {previewUrl ? (
              <div className='relative max-w-full max-h-[450px] overflow-hidden rounded-xl shadow-2xl border border-white/10 aspect-auto flex items-center justify-center'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt='Branded referral banner preview'
                  className='max-w-full max-h-[400px] object-contain rounded-lg'
                />
              </div>
            ) : (
              <div className='flex flex-col items-center text-center gap-2 text-muted-foreground text-xs'>
                <IconPhoto className='w-12 h-12 stroke-[1.2] opacity-40' />
                Generating Preview...
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
