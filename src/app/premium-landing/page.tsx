'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icons } from '@/components/icons';

export default function PremiumLanding() {
  return (
    <div className='min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 text-white overflow-hidden'>
      {/* Navigation */}
      <nav className='fixed w-full z-50 bg-slate-900/50 backdrop-blur-md border-b border-slate-700/50'>
        <div className='max-w-7xl mx-auto px-6 lg:px-8 py-4 flex justify-between items-center'>
          <div className='text-2xl font-bold tracking-tight'>
            <span className='bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
              FitLife AI
            </span>
          </div>
          <Link href='/auth/sign-up'>
            <Button className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-full px-8'>
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className='relative pt-32 pb-20 px-6 lg:px-8'>
        <div className='max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center'>
          <div className='space-y-8'>
            <h1 className='text-5xl lg:text-6xl font-bold leading-tight tracking-tight'>
              Perfect Fitness Path With
              <span className='block bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
                FitLife AI
              </span>
            </h1>
            <p className='text-lg text-slate-300 max-w-lg'>
              Transform your body with personalized AI coaching, adaptive meal plans, and real-time
              progress tracking.
            </p>
            <div className='flex gap-4'>
              <Link href='/auth/sign-up'>
                <Button
                  size='lg'
                  className='bg-slate-950 hover:bg-slate-800 border border-slate-700 text-white rounded-full px-8'
                >
                  Get Started
                </Button>
              </Link>
              <Button
                size='lg'
                variant='outline'
                className='border-slate-600 hover:bg-slate-800/50 rounded-full px-8'
              >
                Watch Demo
              </Button>
            </div>
            <div className='flex gap-8 pt-8'>
              <div>
                <div className='text-3xl font-bold'>500K+</div>
                <p className='text-slate-400 text-sm'>Successful Transformations</p>
              </div>
              <div>
                <div className='text-3xl font-bold'>10M+</div>
                <p className='text-slate-400 text-sm'>Active Users Daily</p>
              </div>
              <div>
                <div className='text-3xl font-bold'>4.9/5</div>
                <p className='text-slate-400 text-sm'>User Rating</p>
              </div>
            </div>
          </div>
          <div className='relative h-96 lg:h-full min-h-[500px] bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-3xl border border-slate-700/50 backdrop-blur-sm flex items-center justify-center'>
            <div className='text-center'>
              <div className='w-24 h-24 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full mx-auto mb-4 opacity-50'></div>
              <p className='text-slate-400'>Premium Interface</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className='py-20 px-6 lg:px-8 bg-slate-800/50'>
        <div className='max-w-6xl mx-auto'>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            {[
              {
                icon: <Icons.dashboard className='w-6 h-6' />,
                title: 'AI Coaching',
                description: 'Real-time guidance powered by advanced machine learning'
              },
              {
                icon: <Icons.activity className='w-6 h-6' />,
                title: 'Smart Training',
                description: 'Workouts that adapt to your progress and preferences'
              },
              {
                icon: <Icons.pizza className='w-6 h-6' />,
                title: 'Meal Plans',
                description: 'Personalized nutrition designed for your goals'
              }
            ].map((feature, idx) => (
              <Card
                key={idx}
                className='bg-slate-900/50 border-slate-700/50 hover:border-blue-500/30 transition-all duration-300 group cursor-pointer'
              >
                <CardContent className='p-6 space-y-4'>
                  <div className='w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform text-blue-400'>
                    {feature.icon}
                  </div>
                  <h3 className='text-lg font-semibold'>{feature.title}</h3>
                  <p className='text-slate-400 text-sm'>{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Meal Plans Section */}
      <section className='py-20 px-6 lg:px-8'>
        <div className='max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center'>
          <div className='space-y-6'>
            <h2 className='text-4xl lg:text-5xl font-bold'>
              Fit your body with <span className='text-slate-400'>balanced meals</span>
            </h2>
            <p className='text-lg text-slate-300'>
              With options for every dietary preference—including vegan, keto, calorie-conscious,
              and allergy-friendly choices—our AI adapts to your nutrition.
            </p>
            <div className='flex gap-3'>
              <Button
                variant='outline'
                className='border-slate-600 hover:bg-slate-800/50 rounded-full'
              >
                Non Vegan
              </Button>
              <Button
                variant='outline'
                className='border-slate-600 hover:bg-slate-800/50 rounded-full'
              >
                Vegan
              </Button>
            </div>
          </div>
          <div className='relative h-96 bg-gradient-to-br from-orange-500/20 to-red-500/20 rounded-3xl border border-slate-700/50 backdrop-blur-sm flex items-center justify-center'>
            <div className='text-center'>
              <div className='w-32 h-32 bg-gradient-to-r from-orange-400 to-red-500 rounded-full mx-auto opacity-30'></div>
              <p className='text-slate-400 mt-4'>Balanced Nutrition</p>
            </div>
          </div>
        </div>
      </section>

      {/* Yoga Section */}
      <section className='py-20 px-6 lg:px-8 bg-slate-800/50'>
        <div className='max-w-6xl mx-auto'>
          <h2 className='text-4xl lg:text-5xl font-bold mb-4'>
            Find Your Perfect <span className='text-slate-400'>Yoga style</span>
          </h2>
          <p className='text-slate-400 mb-12 max-w-2xl'>
            Choose from a variety of yoga styles tailored to enhance flexibility, balance, and
            strength.
          </p>

          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            {[
              { name: 'Flexibility Flow', color: 'from-blue-500/20 to-cyan-500/20' },
              { name: 'Balance Boost', color: 'from-purple-500/20 to-pink-500/20' },
              { name: 'Strength Flow', color: 'from-orange-500/20 to-red-500/20' },
              { name: 'Core Power', color: 'from-green-500/20 to-emerald-500/20' },
              { name: 'Relaxation', color: 'from-indigo-500/20 to-blue-500/20' },
              { name: 'Full Body', color: 'from-yellow-500/20 to-orange-500/20' }
            ].map((yoga, idx) => (
              <Card
                key={idx}
                className={`bg-gradient-to-br ${yoga.color} border-slate-700/50 hover:border-white/20 transition-all duration-300 h-64 flex items-center justify-center cursor-pointer group`}
              >
                <CardContent className='text-center'>
                  <h3 className='text-xl font-semibold group-hover:text-white transition-colors'>
                    {yoga.name}
                  </h3>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Events Section */}
      <section className='py-20 px-6 lg:px-8'>
        <div className='max-w-6xl mx-auto'>
          <h2 className='text-4xl lg:text-5xl font-bold mb-4'>
            Upcoming <span className='text-slate-400'>Events</span>
          </h2>
          <p className='text-slate-400 mb-12'>
            Join our community for exclusive workshops and seminars.
          </p>

          <div className='space-y-4'>
            {[
              {
                num: '01',
                title: 'Fitness Expo 2026',
                date: 'Full-day event 01.03.2026',
                location: 'Addis Ababa Stadium'
              },
              {
                num: '02',
                title: 'Nutrition Masterclass',
                date: 'Full-day event 05.03.2026',
                location: 'Premium Venue'
              },
              {
                num: '03',
                title: 'Training Workshop',
                date: 'Full workshop 14.04.2026',
                location: 'Central Stadium'
              },
              {
                num: '04',
                title: 'Meal Planning Seminar',
                date: 'Full-day seminar 23.04.2026',
                location: 'Training Center'
              }
            ].map((event, idx) => (
              <Card
                key={idx}
                className='bg-slate-900/50 border-slate-700/50 hover:border-blue-500/30 transition-all duration-300'
              >
                <CardContent className='p-8 flex justify-between items-center'>
                  <div className='flex gap-8 items-center flex-1'>
                    <span className='text-4xl font-bold text-slate-400'>{event.num}</span>
                    <div>
                      <h3 className='text-xl font-semibold'>{event.title}</h3>
                      <p className='text-slate-400 text-sm mt-1'>
                        {event.date} · {event.location}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant='outline'
                    className='border-slate-600 hover:bg-slate-800/50 rounded-full'
                  >
                    Reserve Spot
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className='py-20 px-6 lg:px-8 bg-gradient-to-r from-blue-600/20 to-purple-600/20'>
        <div className='max-w-2xl mx-auto text-center space-y-8'>
          <h2 className='text-4xl lg:text-5xl font-bold'>
            Stay Updated With Latest
            <br />
            <span className='bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
              FitLife News
            </span>
          </h2>
          <p className='text-lg text-slate-300'>
            Get exclusive tips, workout plans, and nutrition guides delivered to your inbox.
          </p>

          <div className='flex gap-2 max-w-md mx-auto'>
            <input
              type='email'
              placeholder='Enter your email'
              className='flex-1 px-6 py-3 rounded-full bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors'
            />
            <Button className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-full px-8'>
              Subscribe
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className='border-t border-slate-700/50 py-12 px-6 lg:px-8'>
        <div className='max-w-6xl mx-auto'>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-8 mb-8'>
            {[
              { label: 'Product', links: ['Features', 'Pricing', 'Security'] },
              { label: 'Company', links: ['About', 'Blog', 'Careers'] },
              { label: 'Legal', links: ['Privacy', 'Terms', 'Contact'] },
              { label: 'Social', links: ['Twitter', 'Instagram', 'LinkedIn'] }
            ].map((col, idx) => (
              <div key={idx}>
                <h4 className='font-semibold mb-4 text-sm'>{col.label}</h4>
                <ul className='space-y-2'>
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href='#'
                        className='text-slate-400 hover:text-white text-sm transition-colors'
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className='border-t border-slate-700/50 pt-8 text-center text-slate-400 text-sm'>
            <p>&copy; 2026 FitLife AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
