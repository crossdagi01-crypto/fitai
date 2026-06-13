import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function ContactPage() {
  return (
    <div className='min-h-screen bg-black text-white'>
      {/* Navigation */}
      <nav className='fixed w-full z-50 bg-black/50 backdrop-blur-md border-b border-white/10'>
        <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center'>
          <Link
            href='/'
            className='text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent hover:opacity-80 transition-opacity'
          >
            FitLife AI
          </Link>
          <Link href='/' className='inline-flex'>
            <Button variant='ghost' className='text-white hover:bg-white/10'>
              Back Home
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className='relative min-h-[50vh] flex items-center justify-center overflow-hidden pt-20'>
        <div className='absolute inset-0 bg-gradient-to-br from-blue-600/20 via-black to-purple-600/20'></div>
        <div className='relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center'>
          <h1 className='text-5xl sm:text-6xl font-bold mb-6'>Get In Touch</h1>
          <p className='text-xl text-gray-400 max-w-2xl mx-auto'>
            Have questions or feedback? We'd love to hear from you. Reach out to our support team.
          </p>
        </div>
      </section>

      {/* Contact Cards */}
      <section className='relative py-24 px-4 sm:px-6 lg:px-8'>
        <div className='max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 mb-16'>
          {/* Email */}
          <Card className='bg-white/5 border-white/10 hover:border-blue-500/50 transition-all'>
            <CardContent className='p-8'>
              <div className='text-4xl mb-4'>📧</div>
              <h3 className='text-2xl font-bold mb-3'>Email Support</h3>
              <p className='text-gray-400 mb-4'>For general inquiries and support requests</p>
              <a
                href='mailto:support@fitlife.ai'
                className='text-blue-400 hover:text-blue-300 transition-colors font-semibold'
              >
                support@fitlife.ai
              </a>
            </CardContent>
          </Card>

          {/* Phone */}
          <Card className='bg-white/5 border-white/10 hover:border-purple-500/50 transition-all'>
            <CardContent className='p-8'>
              <div className='text-4xl mb-4'>📱</div>
              <h3 className='text-2xl font-bold mb-3'>Phone Support</h3>
              <p className='text-gray-400 mb-4'>Available Monday to Friday, 9 AM - 5 PM EST</p>
              <a
                href='tel:+16175551234'
                className='text-purple-400 hover:text-purple-300 transition-colors font-semibold'
              >
                +1 (617) 555-1234
              </a>
            </CardContent>
          </Card>

          {/* Office */}
          <Card className='bg-white/5 border-white/10 hover:border-pink-500/50 transition-all'>
            <CardContent className='p-8'>
              <div className='text-4xl mb-4'>📍</div>
              <h3 className='text-2xl font-bold mb-3'>Headquarters</h3>
              <p className='text-gray-300'>
                FitLife AI
                <br />
                Addis Ababa, Ethiopia
                <br />
                East Africa
              </p>
            </CardContent>
          </Card>

          {/* Social */}
          <Card className='bg-white/5 border-white/10 hover:border-blue-500/50 transition-all'>
            <CardContent className='p-8'>
              <div className='text-4xl mb-4'>🌐</div>
              <h3 className='text-2xl font-bold mb-3'>Follow Us</h3>
              <div className='flex gap-4'>
                <a href='#' className='text-gray-400 hover:text-blue-400 transition-colors'>
                  Twitter
                </a>
                <a href='#' className='text-gray-400 hover:text-blue-400 transition-colors'>
                  Instagram
                </a>
                <a href='#' className='text-gray-400 hover:text-blue-400 transition-colors'>
                  LinkedIn
                </a>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contact Form */}
        <Card className='bg-white/5 border-white/10 max-w-2xl mx-auto'>
          <CardContent className='p-8'>
            <h2 className='text-3xl font-bold mb-8'>Send us a Message</h2>
            <form className='space-y-6'>
              <div>
                <label className='block text-sm font-medium mb-2'>Name</label>
                <input
                  type='text'
                  placeholder='Your name'
                  className='w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500'
                />
              </div>
              <div>
                <label className='block text-sm font-medium mb-2'>Email</label>
                <input
                  type='email'
                  placeholder='your@email.com'
                  className='w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500'
                />
              </div>
              <div>
                <label className='block text-sm font-medium mb-2'>Message</label>
                <textarea
                  placeholder='Your message here...'
                  rows={5}
                  className='w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500'
                ></textarea>
              </div>
              <Button className='w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 cursor-pointer'>
                Send Message
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
