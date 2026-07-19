'use client';

import type React from 'react';
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const SQRT_5000 = Math.sqrt(5000);

// AI-powered fitness platform testimonials
const testimonials = [
  {
    tempId: 0,
    testimonial:
      "FitLife AI changed my fitness journey. From struggling to run 5 minutes to completing my first half-marathon, this AI coach believed in me when I didn't believe in myself.",
    by: 'Sarah Chen, Marathon Finisher',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=SarahChen&backgroundColor=3b82f6&textColor=ffffff'
  },
  {
    tempId: 1,
    testimonial:
      'I was intimidated by fitness apps, but FitLife AI made it simple and welcoming. Now I have lifelong habits and the confidence to chase any goal.',
    by: 'Marcus Johnson, Home Workout Enthusiast',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=MarcusJohnson&backgroundColor=10b981&textColor=ffffff'
  },
  {
    tempId: 2,
    testimonial:
      "The AI coaching at FitLife AI is incredible. Whether you're fast or slow, everyone gets personalized plans. It's not about competition—it's about progress.",
    by: 'Priya Patel, 5K Finisher',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=PatelPriya&backgroundColor=8b5cf6&textColor=ffffff'
  },
  {
    tempId: 3,
    testimonial:
      'After years of working out alone, finding FitLife AI was a game-changer. The AI-generated plans pushed me to new personal bests I never thought possible.',
    by: 'David Rodriguez, Strength Builder',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=DavidRodriguez&backgroundColor=ef4444&textColor=ffffff'
  },
  {
    tempId: 4,
    testimonial:
      "FitLife AI taught me that fitness isn't just exercise—it's therapy, discipline, and transformation all rolled into one. This app saved my mental health.",
    by: 'Emma Thompson, Mindful Mover',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=EmmaThompson&backgroundColor=f59e0b&textColor=ffffff'
  },
  {
    tempId: 5,
    testimonial:
      "From couch to 10K in 6 months with FitLife AI's coaching. They meet you where you are and help you discover where you can go. Pure magic.",
    by: 'James Wilson, Beginner Success',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=JamesWilson&backgroundColor=6366f1&textColor=ffffff'
  },
  {
    tempId: 6,
    testimonial:
      "The morning workout routines with FitLife AI are life-changing. There's something powerful about starting each day with purpose guided by AI.",
    by: 'Aisha Mohammed, Dawn Disciplinarian',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=AishaMohammed&backgroundColor=ec4899&textColor=ffffff'
  },
  {
    tempId: 7,
    testimonial:
      'I joined FitLife AI after moving to a new city. Not only did I find my fitness routine, but I found my motivation. Movement truly is lifestyle here.',
    by: 'Alex Kim, Community Builder',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=AlexKim&backgroundColor=06b6d4&textColor=ffffff'
  },
  {
    tempId: 8,
    testimonial:
      'FitLife AI celebrates every victory, no matter how small. My first mile felt like winning the Olympics with this AI cheering me on.',
    by: 'Lisa Garcia, First Mile Hero',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=LisaGarcia&backgroundColor=f97316&textColor=ffffff'
  },
  {
    tempId: 9,
    testimonial:
      'The training plans at FitLife AI are incredible. I went from barely finishing a 5K to qualifying for my first triathlon in just two years.',
    by: 'Michael Chen, Triathlon Qualifier',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=MichaelChen&backgroundColor=84cc16&textColor=ffffff'
  },
  {
    tempId: 10,
    testimonial:
      'What I love about FitLife AI is the diversity. Athletes of all ages, backgrounds, and abilities come together with one shared passion: becoming better.',
    by: 'Sofia Rodriguez, Wellness Champion',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=SofiaRodriguez&backgroundColor=a855f7&textColor=ffffff'
  },
  {
    tempId: 11,
    testimonial:
      'The accountability at FitLife AI is unmatched. When you know your AI coach is tracking your progress, you show up no matter what.',
    by: 'Tyler Brooks, Consistency King',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=TylerBrooks&backgroundColor=059669&textColor=ffffff'
  },
  {
    tempId: 12,
    testimonial:
      "FitLife AI's running plans introduced me to the most beautiful routes I never knew existed. Running became my way to explore the world.",
    by: 'Nina Patel, Trail Explorer',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=NinaPatel&backgroundColor=0ea5e9&textColor=ffffff'
  },
  {
    tempId: 13,
    testimonial:
      'The insights from FitLife AI are as valuable as the workouts themselves. We solve our limits one rep at a time.',
    by: 'Robert Kim, Philosophy Athlete',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=RobertKim&backgroundColor=dc2626&textColor=ffffff'
  },
  {
    tempId: 14,
    testimonial:
      "I never thought I'd be an athlete, but FitLife AI's beginner-friendly approach made it possible. Now I can't imagine life without movement.",
    by: 'Jessica Martinez, Late Bloomer',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=JessicaMartinez&backgroundColor=7c3aed&textColor=ffffff'
  },
  {
    tempId: 15,
    testimonial:
      'The recovery guidance at FitLife AI is incredible. When I was sidelined, they kept me motivated and helped me come back stronger.',
    by: 'Daniel Park, Comeback Story',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=DanielPark&backgroundColor=ea580c&textColor=ffffff'
  },
  {
    tempId: 16,
    testimonial:
      "FitLife AI's community challenges give my workouts meaning. We're not just exercising for ourselves, we're growing together.",
    by: 'Rachel Green, Challenge Champion',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=RachelGreen&backgroundColor=16a34a&textColor=ffffff'
  },
  {
    tempId: 17,
    testimonial:
      "The form analysis at FitLife AI transformed my technique. I'm stronger and injury-free thanks to their AI-powered guidance.",
    by: 'Kevin Wong, Form Perfectionist',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=KevinWong&backgroundColor=2563eb&textColor=ffffff'
  },
  {
    tempId: 18,
    testimonial:
      "FitLife AI's home workouts during busy periods kept me consistent. Even when I couldn't go to the gym, I stayed connected to my goals.",
    by: 'Amanda Foster, Home Warrior',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=AmandaFoster&backgroundColor=be185d&textColor=ffffff'
  },
  {
    tempId: 19,
    testimonial:
      'The coaching at FitLife AI is life-changing. AI-driven plans adapt to my schedule and share their wisdom through data-driven insights.',
    by: 'Carlos Mendez, Grateful Achiever',
    imgSrc:
      'https://api.dicebear.com/7.x/initials/svg?seed=CarlosMendez&backgroundColor=0891b2&textColor=ffffff'
  }
];

interface TestimonialCardProps {
  position: number;
  testimonial: (typeof testimonials)[0];
  handleMove: (steps: number) => void;
  cardSize: number;
}

const TestimonialCard: React.FC<TestimonialCardProps> = ({
  position,
  testimonial,
  handleMove,
  cardSize
}) => {
  const isCenter = position === 0;
  return (
    <div
      onClick={() => handleMove(position)}
      className={cn(
        'absolute left-1/2 top-1/2 cursor-pointer border-2 p-8 transition-all duration-500 ease-in-out',
        isCenter
          ? 'z-10 bg-gray-900 text-white border-gray-900'
          : 'z-0 bg-white text-gray-900 border-gray-200 hover:border-gray-400'
      )}
      style={{
        width: cardSize,
        height: cardSize,
        clipPath: `polygon(50px 0%, calc(100% - 50px) 0%, 100% 50px, 100% 100%, calc(100% - 50px) 100%, 50px 100%, 0 100%, 0 0)`,
        transform: `
          translate(-50%, -50%) 
          translateX(${(cardSize / 1.5) * position}px)
          translateY(${isCenter ? -65 : position % 2 ? 15 : -15}px)
          rotate(${isCenter ? 0 : position % 2 ? 2.5 : -2.5}deg)
        `,
        boxShadow: isCenter ? '0px 8px 0px 4px hsl(var(--border))' : '0px 0px 0px 0px transparent'
      }}
    >
      <span
        className='absolute block origin-top-right rotate-45 bg-gray-300'
        style={{
          right: -2,
          top: 48,
          width: SQRT_5000,
          height: 2
        }}
      />
      <img
        src={testimonial.imgSrc || '/placeholder.svg'}
        alt={`${testimonial.by.split(',')[0]}`}
        className='mb-4 h-14 w-12 bg-gray-100 object-cover object-top'
        style={{
          boxShadow: '3px 3px 0px hsl(var(--background))'
        }}
      />
      <h3
        className={cn(
          'text-base sm:text-xl font-medium',
          isCenter ? 'text-white' : 'text-gray-900'
        )}
      >
        "{testimonial.testimonial}"
      </h3>
      <p
        className={cn(
          'absolute bottom-8 left-8 right-8 mt-2 text-sm italic',
          isCenter ? 'text-gray-300' : 'text-gray-600'
        )}
      >
        - {testimonial.by}
      </p>
    </div>
  );
};

export const StaggerTestimonials: React.FC = () => {
  const [cardSize, setCardSize] = useState(365);
  const [testimonialsList, setTestimonialsList] = useState(testimonials);

  const handleMove = (steps: number) => {
    const newList = [...testimonialsList];
    if (steps > 0) {
      for (let i = steps; i > 0; i--) {
        const item = newList.shift();
        if (!item) return;
        newList.push({ ...item, tempId: Math.random() });
      }
    } else {
      for (let i = steps; i < 0; i++) {
        const item = newList.pop();
        if (!item) return;
        newList.unshift({ ...item, tempId: Math.random() });
      }
    }
    setTestimonialsList(newList);
  };

  useEffect(() => {
    const updateSize = () => {
      const { matches } = window.matchMedia('(min-width: 640px)');
      setCardSize(matches ? 365 : 290);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  return (
    <div className='relative w-full overflow-hidden bg-white' style={{ height: 600 }}>
      {testimonialsList.map((testimonial, index) => {
        const position =
          testimonialsList.length % 2
            ? index - (testimonialsList.length + 1) / 2
            : index - testimonialsList.length / 2;
        return (
          <TestimonialCard
            key={testimonial.tempId}
            testimonial={testimonial}
            handleMove={handleMove}
            position={position}
            cardSize={cardSize}
          />
        );
      })}
      <div className='absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2'>
        <button
          onClick={() => handleMove(-1)}
          className={cn(
            'flex h-14 w-14 items-center justify-center text-2xl transition-colors',
            'bg-white border-2 border-gray-300 hover:bg-gray-900 hover:text-white',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2'
          )}
          aria-label='Previous testimonial'
        >
          <ChevronLeft />
        </button>
        <button
          onClick={() => handleMove(1)}
          className={cn(
            'flex h-14 w-14 items-center justify-center text-2xl transition-colors',
            'bg-white border-2 border-gray-300 hover:bg-gray-900 hover:text-white',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-500 focus-visible:ring-offset-2'
          )}
          aria-label='Next testimonial'
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
};
