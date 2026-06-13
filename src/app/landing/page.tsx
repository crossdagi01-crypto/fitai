import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icons } from '@/components/icons';

export default function LandingPage() {
  return (
    <div className='min-h-screen bg-black text-white overflow-hidden'>
      {/* Navigation */}
      <nav className='fixed w-full z-50 bg-black/50 backdrop-blur-md border-b border-white/10'>
        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center'>
          <Link
            href='/'
            className='text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity'
          >
            FitLife AI
          </Link>
          <div className='flex gap-4'>
            <Link href='/auth/sign-in' className='inline-flex'>
              <Button variant='ghost' className='text-white hover:bg-white/10'>
                Sign In
              </Button>
            </Link>
            <Link href='/auth/sign-up' className='inline-flex'>
              <Button className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'>
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className='relative min-h-screen flex items-center justify-center overflow-hidden pt-20'>
        {/* Animated Background */}
        <div className='absolute inset-0'>
          <div className='absolute inset-0 bg-gradient-to-br from-blue-600/20 via-black to-purple-600/20'></div>
          <div className='absolute top-20 left-10 w-96 h-96 bg-blue-500/20 rounded-full mix-blend-screen filter blur-3xl animate-pulse'></div>
          <div className='absolute bottom-20 right-10 w-96 h-96 bg-purple-500/20 rounded-full mix-blend-screen filter blur-3xl animate-pulse'></div>
        </div>

        {/* Content */}
        <div className='relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center'>
          {/* Badge */}
          <div className='inline-block mb-8'>
            <div className='px-4 py-2 rounded-full bg-blue-500/20 border border-blue-500/50 text-sm font-medium backdrop-blur-md hover:border-blue-400 transition-colors'>
              ✨ AI-Powered Fitness Revolution
            </div>
          </div>

          {/* Heading */}
          <h1 className='text-6xl sm:text-7xl lg:text-8xl font-bold mb-6 leading-tight'>
            Your Personal{' '}
            <span className='bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent'>
              AI Fitness Coach
            </span>
          </h1>

          {/* Subheading */}
          <p className='text-xl sm:text-2xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed'>
            Transform your body in 90 days with personalized meal plans, adaptive training programs,
            and 24/7 AI coaching powered by advanced machine learning.
          </p>

          {/* CTA Buttons */}
          <div className='flex flex-col sm:flex-row gap-4 justify-center items-center mb-20'>
            <Link href='/auth/sign-up' className='inline-flex w-full sm:w-auto'>
              <Button
                size='lg'
                className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8 py-6 text-lg w-full sm:w-auto cursor-pointer'
              >
                Start Free Trial
              </Button>
            </Link>
            <Link href='/auth/sign-in' className='inline-flex w-full sm:w-auto'>
              <Button
                size='lg'
                variant='outline'
                className='px-8 py-6 text-lg border-gray-600 hover:bg-white/10 w-full sm:w-auto cursor-pointer'
              >
                Watch Demo
              </Button>
            </Link>
          </div>

          {/* Stats */}
          <div className='grid grid-cols-3 gap-8 max-w-2xl mx-auto'>
            <div className='text-center hover:scale-105 transition-transform'>
              <div className='text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
                10K+
              </div>
              <div className='text-gray-400 text-sm mt-2'>Active Users</div>
            </div>
            <div className='text-center hover:scale-105 transition-transform'>
              <div className='text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent'>
                95%
              </div>
              <div className='text-gray-400 text-sm mt-2'>Success Rate</div>
            </div>
            <div className='text-center hover:scale-105 transition-transform'>
              <div className='text-4xl font-bold bg-gradient-to-r from-pink-400 to-blue-500 bg-clip-text text-transparent'>
                24/7
              </div>
              <div className='text-gray-400 text-sm mt-2'>AI Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className='relative py-32 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-black via-blue-950/10 to-black'>
        <div className='max-w-7xl mx-auto'>
          <div className='text-center mb-20'>
            <h2 className='text-5xl sm:text-6xl font-bold mb-6'>
              Everything You Need to{' '}
              <span className='bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
                Succeed
              </span>
            </h2>
            <p className='text-gray-400 text-xl max-w-2xl mx-auto'>
              Comprehensive features powered by cutting-edge AI technology
            </p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'>
            {[
              {
                icon: <Icons.dashboard className='w-8 h-8 text-blue-400' />,
                title: 'AI Meal Plans',
                description:
                  'Personalized nutrition plans tailored to your goals and dietary restrictions',
                color: 'from-blue-500/20 to-purple-500/20'
              },
              {
                icon: <Icons.kanban className='w-8 h-8 text-purple-400' />,
                title: 'Adaptive Training',
                description: 'Workout routines that evolve with your progress and fitness level',
                color: 'from-purple-500/20 to-pink-500/20'
              },
              {
                icon: <Icons.chat className='w-8 h-8 text-pink-400' />,
                title: 'AI Coach',
                description: 'Real-time guidance, form correction, and motivation 24/7',
                color: 'from-pink-500/20 to-red-500/20'
              },
              {
                icon: <Icons.activity className='w-8 h-8 text-green-400' />,
                title: 'Progress Tracking',
                description: 'Detailed analytics and insights to monitor your success',
                color: 'from-green-500/20 to-blue-500/20'
              },
              {
                icon: <Icons.user className='w-8 h-8 text-blue-400' />,
                title: 'Coach Network',
                description: 'Connect with certified fitness professionals anytime',
                color: 'from-blue-500/20 to-cyan-500/20'
              },
              {
                icon: <Icons.notification className='w-8 h-8 text-orange-400' />,
                title: 'Smart Reminders',
                description: 'Personalized notifications to keep you motivated and on track',
                color: 'from-orange-500/20 to-yellow-500/20'
              }
            ].map((feature, idx) => (
              <Card
                key={idx}
                className='bg-white/5 border-white/10 hover:border-blue-500/50 transition-all duration-300 group cursor-pointer'
              >
                <CardContent className='p-8'>
                  <div className='mb-4 inline-block p-3 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-xl group-hover:scale-110 transition-transform'>
                    {feature.icon}
                  </div>
                  <h3 className='text-xl font-bold mb-3 group-hover:text-blue-400 transition-colors'>
                    {feature.title}
                  </h3>
                  <p className='text-gray-300 text-sm leading-relaxed'>{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className='relative py-32 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-7xl mx-auto'>
          <div className='text-center mb-20'>
            <h2 className='text-5xl sm:text-6xl font-bold mb-6'>
              Simple, Transparent{' '}
              <span className='bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
                Pricing
              </span>
            </h2>
            <p className='text-gray-400 text-xl'>Start free, upgrade when you need more</p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto'>
            {[
              {
                title: 'Essentials',
                price: '0',
                description: 'Perfect for getting started',
                features: [
                  'Basic AI meal planning',
                  'Simple workout routines',
                  'Progress tracking',
                  'Email support'
                ],
                popular: false
              },
              {
                title: 'Pro',
                price: '29',
                description: 'For serious fitness enthusiasts',
                features: [
                  'Advanced AI coaching',
                  'Personalized training',
                  'Nutrition optimization',
                  'Priority support',
                  'Performance analytics'
                ],
                popular: true
              },
              {
                title: 'Elite',
                price: '59',
                description: 'Full access + coach marketplace',
                features: [
                  'Everything in Pro',
                  'Coach marketplace access',
                  'Custom meal plans',
                  'Body composition analysis',
                  'VIP support'
                ],
                popular: false
              }
            ].map((plan, idx) => (
              <div key={idx} className={`relative group ${plan.popular ? 'md:scale-105' : ''}`}>
                {plan.popular && (
                  <div className='absolute -top-4 left-1/2 -translate-x-1/2 z-20'>
                    <div className='px-4 py-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full text-sm font-bold'>
                      Most Popular
                    </div>
                  </div>
                )}
                <Card
                  className={`relative overflow-hidden backdrop-blur-xl transition-all duration-300 ${plan.popular ? 'bg-gradient-to-br from-blue-600/30 to-purple-600/30 border-blue-500/50 hover:border-blue-400' : 'bg-white/5 border-white/10 hover:border-white/30'}`}
                >
                  <CardContent className='p-8'>
                    <h3 className='text-2xl font-bold mb-2'>{plan.title}</h3>
                    <div className='mb-6'>
                      <span className='text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent'>
                        ${plan.price}
                      </span>
                      <span className='text-gray-400 ml-2'>/month</span>
                    </div>
                    <p className='text-gray-300 mb-6'>{plan.description}</p>
                    <Link href='/auth/sign-up' className='block mb-8'>
                      <Button
                        className={`w-full ${plan.popular ? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700' : 'border border-gray-600 hover:bg-white/10'}`}
                      >
                        Start Free Trial
                      </Button>
                    </Link>
                    <ul className='space-y-3'>
                      {plan.features.map((feature, fidx) => (
                        <li key={fidx} className='flex items-center gap-2 text-sm'>
                          <Icons.check className='w-4 h-4 text-green-500 flex-shrink-0' />
                          <span className='text-gray-300'>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Deep Dive */}
      <section className='relative py-32 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-black via-purple-950/10 to-black'>
        <div className='max-w-7xl mx-auto'>
          <div className='text-center mb-20'>
            <h2 className='text-5xl sm:text-6xl font-bold mb-6'>
              Powered by Advanced{' '}
              <span className='bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
                Machine Learning
              </span>
            </h2>
            <p className='text-gray-400 text-xl max-w-2xl mx-auto'>
              Our AI models learn from millions of workouts and meal plans to deliver personalized
              results just for you.
            </p>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-12'>
            <div className='space-y-6'>
              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-blue-500/20 text-blue-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>Real-Time Adaptation</h3>
                  <p className='text-gray-400'>
                    Your AI coach learns from every workout and adjusts your program in real-time
                    for maximum results.
                  </p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-purple-500/20 text-purple-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>Personalized Nutrition</h3>
                  <p className='text-gray-400'>
                    Get meal plans that adapt to your taste preferences, allergies, and dietary
                    restrictions.
                  </p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-pink-500/20 text-pink-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>Progress Prediction</h3>
                  <p className='text-gray-400'>
                    Our AI predicts your progress and helps you stay motivated with achievable
                    milestones.
                  </p>
                </div>
              </div>
            </div>

            <div className='space-y-6'>
              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-green-500/20 text-green-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>Form Correction</h3>
                  <p className='text-gray-400'>
                    AI-powered video analysis provides real-time feedback on your form to prevent
                    injuries.
                  </p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-cyan-500/20 text-cyan-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>Injury Prevention</h3>
                  <p className='text-gray-400'>
                    Smart algorithms identify overtraining patterns and recommend recovery
                    strategies.
                  </p>
                </div>
              </div>

              <div className='flex gap-4'>
                <div className='flex-shrink-0'>
                  <div className='flex items-center justify-center h-12 w-12 rounded-md bg-orange-500/20 text-orange-400'>
                    <Icons.check className='h-6 w-6' />
                  </div>
                </div>
                <div>
                  <h3 className='text-lg font-semibold mb-2'>24/7 Availability</h3>
                  <p className='text-gray-400'>
                    Your AI coach is always available for guidance, motivation, and support whenever
                    you need it.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className='relative py-32 px-4 sm:px-6 lg:px-8 overflow-hidden'>
        <div className='absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20'></div>
        <div className='relative z-10 max-w-4xl mx-auto text-center'>
          <h2 className='text-5xl sm:text-6xl font-bold mb-8'>Ready to Transform Your Fitness?</h2>
          <p className='text-xl text-gray-300 mb-12'>
            Join thousands of users achieving their goals with FitLife AI. Start your free trial
            today - no credit card required.
          </p>
          <Link href='/auth/sign-up' className='inline-flex'>
            <Button
              size='lg'
              className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-12 py-6 text-lg cursor-pointer'
            >
              Start Free Trial Now
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className='relative border-t border-white/10 py-12 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-7xl mx-auto'>
          <div className='grid grid-cols-2 md:grid-cols-4 gap-8 mb-8'>
            {[
              { label: 'Product', links: ['Features', 'Pricing', 'Security'] },
              { label: 'Company', links: ['About', 'Blog', 'Contact'] },
              { label: 'Legal', links: ['Privacy', 'Terms', 'Cookies'] },
              { label: 'Follow', links: ['Twitter', 'Instagram', 'LinkedIn'] }
            ].map((col, idx) => (
              <div key={idx}>
                <h4 className='font-semibold mb-4'>{col.label}</h4>
                <ul className='space-y-2'>
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href='#'
                        className='text-gray-400 hover:text-white transition-colors text-sm'
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className='border-t border-white/10 pt-8 text-center text-gray-400'>
            <p>&copy; 2026 FitLife AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
