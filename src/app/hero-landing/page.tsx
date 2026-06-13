'use client';

import { useState, useEffect } from 'react';
import { Menu, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { TextGradientScroll } from '@/components/ui/text-gradient-scroll';
import { Timeline } from '@/components/ui/timeline';
import { StaggerTestimonials } from '@/components/ui/stagger-testimonials';
import { motion } from 'framer-motion';
import SmoothScrollHero from '@/components/ui/smooth-scroll-hero';
import Chatbot from '@/components/chatbot';
import Link from 'next/link';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6 }
  }
};

export default function HeroLanding() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Auto-rotate carousel every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const slides = [
    {
      image: '/images/hero-slide-1.png',
      alt: 'Athlete in motion with focus'
    },
    {
      image: '/images/hero-slide-2.png',
      alt: 'Woman training with strength and power'
    },
    {
      image: '/images/hero-slide-3.png',
      alt: 'Fitness instructor coaching clients'
    }
  ];

  const navItems = [
    { name: 'Home', href: '#hero' },
    { name: 'Mission', href: '#mission' },
    { name: 'Journey', href: '#journey' },
    { name: 'Stories', href: '#testimonials' },
    { name: 'Transform', href: '#transform' }
  ];

  const missionStatement =
    "At FitLife AI, we believe fitness isn't just a destination, it's a way of life. Born from the vision of transforming lives through intelligent training, we unite fitness enthusiasts from every corner of the globe who share our passion for excellence. Whether you're training for your first 5K or preparing for a championship, we're here to fuel your journey. Our community thrives on the rhythm of progress, the power of consistency, and the joy of shared victories. Join us as we train not just for fitness, but for confidence, health, and the pure love of movement.";

  const timelineEntries = [
    {
      id: 1,
      image: '/images/journey-1.png',
      alt: 'Beginner starting fitness journey',
      title: 'Every Rep Counts',
      description:
        "From your first pushup to your personal record, every athlete has a story. At FitLife AI, we celebrate beginners who are just starting their fitness journey. Your progress doesn't matter—your passion does. Your body is an achievement waiting to be discovered.",
      layout: 'left' as const
    },
    {
      id: 2,
      image: '/images/journey-2.png',
      alt: 'Advanced athlete training with intensity',
      title: 'Find Your Edge',
      description:
        "Whether you're building muscle, burning fat, or chasing performance goals, our AI-powered system adapts to your needs. From strength athletes to endurance champions, from CrossFit enthusiasts to yoga practitioners—there's a place for you here. The only question is: what are you waiting for?",
      layout: 'right' as const
    },
    {
      id: 3,
      image: '/images/journey-3.png',
      alt: 'Community fitness group training together',
      title: 'Join the Movement',
      description:
        "Fitness isn't just about the numbers—it's about the transformation. The early morning workouts, the shared struggles, the collective breakthroughs. At FitLife AI, you're not just joining a platform, you're joining a global family. So lace up, step in, and discover what you're truly capable of.",
      layout: 'left' as const
    }
  ];

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % slides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);

  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
    setIsMenuOpen(false);
  };

  return (
    <div className='min-h-screen bg-white'>
      {/* Hero Section */}
      <div
        id='hero'
        className='relative h-screen w-full overflow-hidden bg-black'
        suppressHydrationWarning
      >
        {/* Background Image */}
        <div
          className='absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000 ease-in-out'
          style={{
            backgroundImage: `url('${slides[currentSlide].image}')`
          }}
          suppressHydrationWarning
        >
          {/* Dark overlay */}
          <div className='absolute inset-0 bg-black/50' />
        </div>

        {/* Navigation */}
        <nav className='relative z-20 flex items-center justify-between p-6 md:p-8'>
          <div className='text-white font-black text-2xl tracking-wider bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent'>
            FITLIFE AI
          </div>

          {/* Desktop Nav */}
          <div className='hidden md:flex items-center space-x-8'>
            {navItems.map((item) => (
              <button
                key={item.name}
                onClick={() => scrollToSection(item.href)}
                className='relative text-white hover:text-blue-400 transition-colors duration-300 font-semibold tracking-wide pb-1 group'
              >
                {item.name}
                <span className='absolute bottom-0 left-0 w-0 h-0.5 bg-blue-400 transition-all duration-300 ease-out group-hover:w-full'></span>
              </button>
            ))}
          </div>

          {/* Mobile Menu */}
          <button
            className='md:hidden text-white hover:text-gray-300 transition-colors'
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className='absolute top-0 left-0 w-full h-full bg-black/95 z-30 md:hidden'>
            <div className='flex flex-col items-center justify-center h-full space-y-8 pt-20'>
              {navItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => scrollToSection(item.href)}
                  className='text-white text-2xl font-bold tracking-wider hover:text-blue-400 transition-colors'
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Hero Content */}
        <motion.div
          className='relative z-10 flex h-full items-center justify-center px-6'
          variants={containerVariants}
          initial='hidden'
          animate='visible'
        >
          <motion.div className='text-center text-white max-w-4xl'>
            <motion.h1
              variants={itemVariants}
              className='text-5xl md:text-7xl lg:text-8xl font-black tracking-wider mb-4 leading-none'
            >
              FITLIFE
              <br />
              AI
            </motion.h1>
            <motion.p
              variants={itemVariants}
              className='text-xl md:text-2xl font-light tracking-wide mb-8 text-gray-200'
            >
              Your Intelligent Fitness Companion
            </motion.p>
            <motion.div variants={itemVariants}>
              <Link href='/auth/sign-up'>
                <button className='bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold px-10 py-4 rounded-full text-lg transition-all hover:scale-105 duration-300'>
                  Start Your Transformation
                </button>
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Slider Controls */}
        <motion.div
          className='absolute bottom-8 left-1/2 transform -translate-x-1/2 z-20'
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <div className='flex items-center space-x-4'>
            <motion.button
              onClick={prevSlide}
              className='text-white hover:text-blue-400 transition-colors p-2'
              aria-label='Previous'
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.95 }}
            >
              <ChevronLeft size={24} />
            </motion.button>
            <div className='flex space-x-2'>
              {slides.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    currentSlide === index ? 'bg-white' : 'bg-white/40 hover:bg-white/60'
                  }`}
                  aria-label={`Slide ${index + 1}`}
                  animate={currentSlide === index ? { scale: 1.3 } : { scale: 1 }}
                  whileHover={{ scale: 1.2 }}
                />
              ))}
            </div>
            <motion.button
              onClick={nextSlide}
              className='text-white hover:text-blue-400 transition-colors p-2'
              aria-label='Next'
              whileHover={{ scale: 1.2 }}
              whileTap={{ scale: 0.95 }}
            >
              <ChevronRight size={24} />
            </motion.button>
          </div>
        </motion.div>

        {/* Side Indicators */}
        <div className='absolute right-8 top-1/2 transform -translate-y-1/2 z-20 hidden md:block'>
          <div className='flex flex-col space-y-3'>
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                className={`w-1 h-8 transition-all duration-300 ${
                  currentSlide === index ? 'bg-white' : 'bg-white/40 hover:bg-white/60'
                }`}
                aria-label={`Slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Mission Section */}
      <section
        id='mission'
        className='relative min-h-screen flex items-center justify-center py-20 bg-white'
      >
        <div className='absolute inset-0 bg-grid-subtle opacity-20 pointer-events-none' />
        <div className='container mx-auto px-6 relative z-10'>
          <div className='max-w-4xl mx-auto text-center'>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
              className='text-4xl md:text-6xl font-black tracking-wider mb-12 text-gray-900'
            >
              OUR MISSION
            </motion.h2>
            <TextGradientScroll
              text={missionStatement}
              className='text-2xl md:text-3xl lg:text-4xl font-medium leading-relaxed text-gray-800'
              type='word'
              textOpacity='soft'
            />
          </div>
        </div>
      </section>

      {/* Journey Timeline */}
      <section id='journey' className='relative py-20 bg-white' suppressHydrationWarning>
        <div className='absolute inset-0 bg-grid-subtle opacity-20 pointer-events-none' />
        <div className='relative z-10'>
          <div className='container mx-auto px-6 mb-16'>
            <motion.div
              className='text-center'
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              viewport={{ once: true }}
            >
              <h2 className='text-4xl md:text-6xl font-black tracking-wider mb-6 text-gray-900'>
                YOUR FITNESS STORY
              </h2>
              <p className='text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto'>
                Every fitness journey is unique. Here are just a few stories from our global
                community.
              </p>
            </motion.div>
          </div>
          <Timeline entries={timelineEntries} />
        </div>
      </section>

      {/* Testimonials */}
      <section id='testimonials' className='relative py-20 bg-white' suppressHydrationWarning>
        <div className='absolute inset-0 bg-grid-subtle opacity-20 pointer-events-none' />
        <div className='container mx-auto px-6 relative z-10'>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            viewport={{ once: true }}
            className='text-center mb-16'
          >
            <h2 className='text-4xl md:text-6xl font-black tracking-wider text-gray-900 mb-6'>
              See what our{' '}
              <span className='bg-gradient-to-r from-blue-600 to-purple-500 bg-clip-text text-transparent'>
                ATHLETES
              </span>{' '}
              say.
            </h2>
            <p className='text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto leading-relaxed mb-12'>
              Real transformations from real people using FitLife AI to achieve their goals.
            </p>
          </motion.div>
          <StaggerTestimonials />
        </div>
      </section>

      {/* Transform Section */}
      <section id='transform' className='relative' suppressHydrationWarning>
        <SmoothScrollHero
          scrollHeight={2500}
          desktopImage='/images/runners-motion.png'
          mobileImage='/images/runners-motion.png'
          initialClipPercentage={30}
          finalClipPercentage={70}
        />
      </section>

      <Chatbot />
    </div>
  );
}
