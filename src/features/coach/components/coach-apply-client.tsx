'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import {
  IconUserPlus,
  IconFileText,
  IconClock,
  IconArrowRight,
  IconChecks,
  IconUserCheck
} from '@tabler/icons-react';

interface CoachApplyClientProps {
  initialProfile: {
    status: string;
    fullName: string | null;
    email: string | null;
    bio: string | null;
    experienceYears: number | null;
    specialties: string[];
    documentUrl: string | null;
    detailedInfo: string | null;
  } | null;
}

const AVAILABLE_SPECIALTIES = [
  'Weight Loss',
  'Muscle Gain',
  'Strength & Conditioning',
  'Nutrition & Dieting',
  'Cardiovascular Health',
  'Rehabilitation & Injury recovery',
  'Athletic Performance',
  'Yoga & Flexibility'
];

export default function CoachApplyClient({ initialProfile }: CoachApplyClientProps) {
  const [status, setStatus] = useState<string>(initialProfile?.status || 'NOT_SUBMITTED');
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [fullName, setFullName] = useState(initialProfile?.fullName || '');
  const [email, setEmail] = useState(initialProfile?.email || '');
  const [bio, setBio] = useState(initialProfile?.bio || '');
  const [experienceYears, setExperienceYears] = useState<number>(
    initialProfile?.experienceYears || 2
  );
  const [specialties, setSpecialties] = useState<string[]>(initialProfile?.specialties || []);
  const [documentUrl, setDocumentUrl] = useState(initialProfile?.documentUrl || '');
  const [detailedInfo, setDetailedInfo] = useState(initialProfile?.detailedInfo || '');

  const toggleSpecialty = (spec: string) => {
    if (specialties.includes(spec)) {
      setSpecialties(specialties.filter((s) => s !== spec));
    } else {
      setSpecialties([...specialties, spec]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !bio.trim() || !documentUrl.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    if (specialties.length === 0) {
      toast.error('Please select at least one coaching specialty.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/coach/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          bio: bio.trim(),
          experienceYears: Number(experienceYears),
          specialties,
          documentUrl: documentUrl.trim(),
          detailedInfo: detailedInfo.trim() || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit application');

      toast.success('🎉 Application submitted successfully! Under admin review.');
      setStatus('PENDING');
    } catch (err: any) {
      toast.error(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'PENDING') {
    return (
      <div className='max-w-2xl mx-auto py-10'>
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Card className='border border-indigo-500/20 bg-card/60 backdrop-blur-sm shadow-xl overflow-hidden relative'>
            <div className='absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600' />
            <CardHeader className='text-center pb-4 pt-8'>
              <div className='mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 mb-4 border border-amber-500/20'>
                <IconClock size={28} />
              </div>
              <CardTitle className='text-xl font-black text-foreground'>
                Application Under Review
              </CardTitle>
              <CardDescription className='text-xs text-muted-foreground mt-1.5 max-w-md mx-auto'>
                Thank you for applying to join the FitLife AI coaching team. Our administrator group
                is currently reviewing your certificates and credentials.
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-6 pt-2 pb-8'>
              <div className='p-4 bg-muted/20 border border-border/40 rounded-2xl text-xs space-y-3 max-w-md mx-auto'>
                <div className='flex justify-between items-center pb-2 border-b border-border/20'>
                  <span className='text-muted-foreground'>Applicant Name</span>
                  <span className='font-bold'>{fullName || 'Trainer'}</span>
                </div>
                <div className='flex justify-between items-center pb-2 border-b border-border/20'>
                  <span className='text-muted-foreground'>Primary Contact</span>
                  <span className='font-semibold text-zinc-300'>{email}</span>
                </div>
                <div className='flex justify-between items-center pb-2 border-b border-border/20'>
                  <span className='text-muted-foreground'>Experience</span>
                  <span className='font-bold text-amber-500'>{experienceYears} Years</span>
                </div>
                <div className='flex justify-between items-center'>
                  <span className='text-muted-foreground'>Status</span>
                  <Badge className='bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold uppercase text-[9px]'>
                    PENDING APPROVAL
                  </Badge>
                </div>
              </div>

              <div className='text-center'>
                <p className='text-[11px] text-muted-foreground'>
                  Typical approval time is 24-48 hours. Once approved, your role will be upgraded
                  and this dashboard will open automatically.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className='max-w-2xl mx-auto py-6'>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className='space-y-6'
      >
        {status === 'REJECTED' && (
          <div className='p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-red-500 leading-relaxed'>
            <span className='font-bold block mb-1'>✕ Application Rejected</span>
            Your previous trainer application was rejected by the administrator. Please review your
            CV/credentials document link and detailed information, update the fields below, and
            submit again for re-evaluation.
          </div>
        )}

        <Card className='border-border bg-card/60 backdrop-blur-sm shadow-lg overflow-hidden relative'>
          <div className='absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#4F8EF7] to-[#7B5EA7]' />
          <CardHeader className='pb-4'>
            <div className='flex items-center gap-3'>
              <div className='w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary'>
                <IconUserPlus size={20} />
              </div>
              <div>
                <CardTitle className='text-lg font-black tracking-tight'>
                  Become a Trainer / Coach
                </CardTitle>
                <CardDescription className='text-xs'>
                  Apply to unlock the professional coach dashboard, customize programs, and get paid
                  commission splits.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className='pt-2'>
            <form onSubmit={handleSubmit} className='space-y-5'>
              {/* Row 1: Full name & Email */}
              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-1.5'>
                  <Label htmlFor='fullName' className='text-xs font-semibold'>
                    Full Name *
                  </Label>
                  <Input
                    id='fullName'
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder='Coach name, e.g. Dawit Kebede'
                    required
                    className='bg-background border-border text-xs rounded-xl'
                  />
                </div>
                <div className='space-y-1.5'>
                  <Label htmlFor='email' className='text-xs font-semibold'>
                    Professional Email *
                  </Label>
                  <Input
                    id='email'
                    type='email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder='e.g. dawit@fitness.com'
                    required
                    className='bg-background border-border text-xs rounded-xl'
                  />
                </div>
              </div>

              {/* Row 2: Years of Experience */}
              <div className='space-y-1.5'>
                <Label htmlFor='experienceYears' className='text-xs font-semibold'>
                  Years of Coaching Experience *
                </Label>
                <Input
                  id='experienceYears'
                  type='number'
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  placeholder='e.g. 5'
                  required
                  className='bg-background border-border text-xs rounded-xl'
                />
              </div>

              {/* Specialties selection */}
              <div className='space-y-2'>
                <Label className='text-xs font-semibold'>Coaching Specialties *</Label>
                <div className='flex flex-wrap gap-2'>
                  {AVAILABLE_SPECIALTIES.map((spec) => {
                    const selected = specialties.includes(spec);
                    return (
                      <button
                        key={spec}
                        type='button'
                        onClick={() => toggleSpecialty(spec)}
                        className={`text-[10px] font-bold px-3 py-1.5 rounded-full border transition-all ${
                          selected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/40 hover:bg-muted/80 text-muted-foreground border-border'
                        }`}
                      >
                        {selected ? '✓ ' : ''}
                        {spec}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bio */}
              <div className='space-y-1.5'>
                <Label htmlFor='bio' className='text-xs font-semibold'>
                  Public Bio / Summary *
                </Label>
                <Textarea
                  id='bio'
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder='A short tagline or summary introducing yourself to prospective clients...'
                  required
                  className='bg-background border-border text-xs rounded-xl'
                />
              </div>

              {/* Document URL */}
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between'>
                  <Label
                    htmlFor='documentUrl'
                    className='text-xs font-semibold flex items-center gap-1'
                  >
                    <IconFileText size={14} className='text-primary' /> Credentials & Certifications
                    Document *
                  </Label>
                  <span className='text-[10px] text-muted-foreground font-medium'>
                    Link to CV, GDrive, or Portfolio
                  </span>
                </div>
                <Input
                  id='documentUrl'
                  value={documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                  placeholder='e.g. https://drive.google.com/file/d/...'
                  required
                  className='bg-background border-border text-xs rounded-xl'
                />
              </div>

              {/* Detailed Info */}
              <div className='space-y-1.5'>
                <Label htmlFor='detailedInfo' className='text-xs font-semibold'>
                  Additional Detailed Info (Optional)
                </Label>
                <Textarea
                  id='detailedInfo'
                  rows={4}
                  value={detailedInfo}
                  onChange={(e) => setDetailedInfo(e.target.value)}
                  placeholder='Include any licensing boards, gym affiliations, academic degrees, or specialized athlete coaching experience...'
                  className='bg-background border-border text-xs rounded-xl'
                />
              </div>

              {/* Submit button */}
              <div className='pt-2 flex justify-end'>
                <Button
                  type='submit'
                  disabled={submitting}
                  className='bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl gap-2 font-black shadow-lg shadow-indigo-950/20 px-6 py-5 text-xs'
                >
                  {submitting ? 'Submitting App...' : 'Submit Coaching Application'}
                  <IconArrowRight size={16} />
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
