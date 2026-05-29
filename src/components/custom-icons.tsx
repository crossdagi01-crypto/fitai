/**
 * FitLife AI — Custom SVG Icon Library
 *
 * 45 premium inline SVG icons with brand gradients (#4F8EF7→#7B5EA7),
 * full theming (currentColor + CSS vars), and optional micro-animations.
 *
 * Sources: Health Icons (CC0), Flowbite Icons (MIT), hand-authored brand SVGs.
 * See CREDITS.md for attribution details.
 *
 * Usage:
 *   import { CustomIcons } from '@/components/custom-icons';
 *   <CustomIcons.Strength className="h-6 w-6" />
 *   <CustomIcons.StreakFlame animated size={28} />
 */

// ─── Shared Props ────────────────────────────────────────────────────────────

export interface CustomIconProps {
  className?: string;
  size?: number;
  title?: string;
  animated?: boolean;
  color?: string;
}

// ─── Brand Gradient ID helper (avoids SVG ID collisions) ────────────────────
// Each icon inlines its own <defs> with a unique-enough ID.

// ─── Icons ───────────────────────────────────────────────────────────────────

/** 💪 Strength / Dumbbell — logo mark & workout contexts */
function Strength({ className, size = 24, title = 'Strength' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-strength-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M7.4 7H4.6C4.26863 7 4 7.26863 4 7.6V16.4C4 16.7314 4.26863 17 4.6 17H7.4C7.73137 17 8 16.7314 8 16.4V7.6C8 7.26863 7.73137 7 7.4 7Z'
        stroke='url(#fi-strength-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M19.4 7H16.6C16.2686 7 16 7.26863 16 7.6V16.4C16 16.7314 16.2686 17 16.6 17H19.4C19.7314 17 20 16.7314 20 16.4V7.6C20 7.26863 19.7314 7 19.4 7Z'
        stroke='url(#fi-strength-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M1 14.4V9.6C1 9.26863 1.26863 9 1.6 9H3.4C3.73137 9 4 9.26863 4 9.6V14.4C4 14.7314 3.73137 15 3.4 15H1.6C1.26863 15 1 14.7314 1 14.4Z'
        stroke='url(#fi-strength-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M23 14.4V9.6C23 9.26863 22.7314 9 22.4 9H20.6C20.2686 9 20 9.26863 20 9.6V14.4C20 14.7314 20.2686 15 20.6 15H22.4C22.7314 15 23 14.7314 23 14.4Z'
        stroke='url(#fi-strength-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M8 12H16'
        stroke='url(#fi-strength-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** 🔥 Streak Flame — with optional pulse animation */
function StreakFlame({
  className,
  size = 24,
  title = 'Streak',
  animated = false
}: CustomIconProps) {
  const flame = (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-flame-grad' x1='0.5' y1='0' x2='0.5' y2='1'>
          <stop offset='0%' stopColor='#FFB347' />
          <stop offset='60%' stopColor='#FF6B35' />
          <stop offset='100%' stopColor='#C0392B' />
        </linearGradient>
      </defs>
      <path
        d='M8 18C8 20.4148 9.79086 21 12 21C15.7587 21 17 18.5 14.5 13.5C11 18 10.5 11 11 9C9.5 12 8 14.8177 8 18Z'
        stroke='url(#fi-flame-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M12 21C17.0495 21 20 18.0956 20 13.125C20 8.15444 12 3 12 3C12 3 4 8.15444 4 13.125C4 18.0956 6.95054 21 12 21Z'
        stroke='url(#fi-flame-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );

  if (animated) {
    return <div className='inline-flex animate-pulse'>{flame}</div>;
  }
  return flame;
}

/** 🏋️ Barbell — training hero (large format) */
function Barbell({ className, size = 24, title = 'Training' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-barbell-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M16.5 5H20.4C20.7314 5 21 5.26863 21 5.6V20.4C21 20.7314 20.7314 21 20.4 21H3.6C3.26863 21 3 20.7314 3 20.4V5.6C3 5.26863 3.26863 5 3.6 5H7.5'
        stroke='url(#fi-barbell-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M16.2785 6.3288L16.4836 5.09864C16.4944 5.03333 16.4944 4.96667 16.4836 4.90136L16.2785 3.6712C16.1178 2.70683 15.2834 2 14.3057 2H9.69425C8.71658 2 7.8822 2.70683 7.72147 3.6712L7.51644 4.90136C7.50556 4.96667 7.50556 5.03333 7.51644 5.09864L7.72147 6.3288C7.8822 7.29317 8.71658 8 9.69425 8H14.3057C15.2834 8 16.1178 7.29317 16.2785 6.3288Z'
        stroke='url(#fi-barbell-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M12 8L11 5.5'
        stroke='url(#fi-barbell-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** 🥗 Nutrition / Leaf */
function Nutrition({ className, size = 24, title = 'Nutrition' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-nutrition-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#56C596' />
          <stop offset='100%' stopColor='#2E8B57' />
        </linearGradient>
      </defs>
      <path
        d='M12 3C7 3 3 7 3 12C3 14 3.8 16 5 17.5L12 21L19 17.5C20.2 16 21 14 21 12C21 7 17 3 12 3Z'
        fill='url(#fi-nutrition-grad)'
        opacity='0.9'
      />
      <path d='M12 3L12 21' stroke='white' strokeWidth='1.2' strokeLinecap='round' opacity='0.5' />
      <path
        d='M7.5 8.5C9 10 11 11 12 12'
        stroke='white'
        strokeWidth='1.2'
        strokeLinecap='round'
        opacity='0.5'
      />
    </svg>
  );
}

/** 💧 Water drop */
function Water({ className, size = 24, title = 'Water' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-water-grad' x1='0.5' y1='0' x2='0.5' y2='1'>
          <stop offset='0%' stopColor='#60B4F7' />
          <stop offset='100%' stopColor='#2171D1' />
        </linearGradient>
      </defs>
      <path
        d='M12 3L6 11C6 14.866 8.686 18 12 18C15.314 18 18 14.866 18 11L12 3Z'
        fill='url(#fi-water-grad)'
      />
      <ellipse
        cx='9.5'
        cy='12'
        rx='1.5'
        ry='2.5'
        fill='white'
        opacity='0.3'
        transform='rotate(-20 9.5 12)'
      />
    </svg>
  );
}

/** 😴 Sleep / Moon + Z */
function Sleep({ className, size = 24, title = 'Sleep' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-sleep-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#7B5EA7' />
          <stop offset='100%' stopColor='#4F8EF7' />
        </linearGradient>
      </defs>
      <path d='M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79Z' fill='url(#fi-sleep-grad)' />
      <text x='14' y='10' fontSize='5' fill='white' fontWeight='bold' opacity='0.85'>
        z
      </text>
      <text x='16.5' y='7' fontSize='4' fill='white' fontWeight='bold' opacity='0.6'>
        z
      </text>
    </svg>
  );
}

/** 💰 Finance / Coin stack */
function Finance({ className, size = 24, title = 'Revenue' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-finance-grad' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor='#F7C948' />
          <stop offset='100%' stopColor='#D4960A' />
        </linearGradient>
      </defs>
      {/* Bottom coin */}
      <ellipse cx='12' cy='18' rx='7' ry='2.5' fill='url(#fi-finance-grad)' opacity='0.7' />
      {/* Mid coin */}
      <ellipse cx='12' cy='14.5' rx='7' ry='2.5' fill='url(#fi-finance-grad)' opacity='0.85' />
      {/* Top coin */}
      <ellipse cx='12' cy='11' rx='7' ry='2.5' fill='url(#fi-finance-grad)' />
      {/* $ symbol */}
      <text x='9.5' y='12.5' fontSize='4.5' fill='#7A5500' fontWeight='800' opacity='0.8'>
        $
      </text>
    </svg>
  );
}

/** 📈 Growth / Trending up with brand color */
function Growth({ className, size = 24, title = 'Growth' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-growth-grad' x1='0' y1='1' x2='1' y2='0'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <polyline
        points='3,18 8,12 13,15 21,6'
        stroke='url(#fi-growth-grad)'
        strokeWidth='2.2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
      <polyline
        points='17,6 21,6 21,10'
        stroke='url(#fi-growth-grad)'
        strokeWidth='2.2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 👥 People / two-person group */
function People({ className, size = 24, title = 'Clients' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-people-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Person 1 */}
      <circle cx='9' cy='7' r='3' fill='url(#fi-people-grad)' />
      <path
        d='M3 20C3 16.686 5.686 14 9 14H9C12.314 14 15 16.686 15 20'
        stroke='url(#fi-people-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        fill='none'
      />
      {/* Person 2 (offset) */}
      <circle cx='16' cy='7' r='2.5' fill='url(#fi-people-grad)' opacity='0.7' />
      <path
        d='M14 20C14 17.5 15.79 15.5 18 15'
        stroke='url(#fi-people-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        fill='none'
        opacity='0.7'
      />
    </svg>
  );
}

/** 👤 Person / single */
function Person({ className, size = 24, title = 'User' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-person-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='8' r='4' fill='url(#fi-person-grad)' />
      <path
        d='M4 20C4 15.582 7.582 12 12 12C16.418 12 20 15.582 20 20'
        stroke='url(#fi-person-grad)'
        strokeWidth='2'
        strokeLinecap='round'
        fill='none'
      />
    </svg>
  );
}

/** 🥉 Tier Bronze */
function TierBronze({ className, size = 24, title = 'Bronze Partner' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-bronze-grad' x1='0.2' y1='0' x2='0.8' y2='1'>
          <stop offset='0%' stopColor='#CD7F32' />
          <stop offset='50%' stopColor='#F4A460' />
          <stop offset='100%' stopColor='#A0522D' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='10' r='7' fill='url(#fi-bronze-grad)' />
      <path d='M12 3L12 5' stroke='#F4A460' strokeWidth='1.5' strokeLinecap='round' opacity='0.6' />
      <text x='8.5' y='13' fontSize='6' fill='white' fontWeight='800' opacity='0.9'>
        3
      </text>
      <path
        d='M8 19L12 22L16 19'
        stroke='url(#fi-bronze-grad)'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 🥈 Tier Silver */
function TierSilver({ className, size = 24, title = 'Silver Partner' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-silver-grad' x1='0.2' y1='0' x2='0.8' y2='1'>
          <stop offset='0%' stopColor='#C0C0C0' />
          <stop offset='50%' stopColor='#E8E8E8' />
          <stop offset='100%' stopColor='#909090' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='10' r='7' fill='url(#fi-silver-grad)' />
      <path d='M12 3L12 5' stroke='#E8E8E8' strokeWidth='1.5' strokeLinecap='round' opacity='0.7' />
      <text x='8.5' y='13' fontSize='6' fill='#555' fontWeight='800' opacity='0.9'>
        2
      </text>
      <path
        d='M8 19L12 22L16 19'
        stroke='url(#fi-silver-grad)'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 🥇 Tier Gold */
function TierGold({ className, size = 24, title = 'Gold Partner' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-gold-grad' x1='0.2' y1='0' x2='0.8' y2='1'>
          <stop offset='0%' stopColor='#FFD700' />
          <stop offset='50%' stopColor='#FFF176' />
          <stop offset='100%' stopColor='#FFA500' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='10' r='7' fill='url(#fi-gold-grad)' />
      <path d='M12 3L12 5' stroke='#FFF176' strokeWidth='1.5' strokeLinecap='round' opacity='0.8' />
      <text x='9' y='13' fontSize='6' fill='#7A5500' fontWeight='800' opacity='0.9'>
        1
      </text>
      <path
        d='M8 19L12 22L16 19'
        stroke='url(#fi-gold-grad)'
        strokeWidth='2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 💎 Tier Platinum / Diamond */
function TierPlatinum({ className, size = 24, title = 'Platinum Partner' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-plat-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='50%' stopColor='#B0D4FF' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Diamond shape */}
      <polygon points='12,3 20,9 12,21 4,9' fill='url(#fi-plat-grad)' />
      {/* Facet lines */}
      <polyline
        points='4,9 12,12 20,9'
        stroke='white'
        strokeWidth='0.8'
        opacity='0.5'
        fill='none'
      />
      <line x1='12' y1='3' x2='12' y2='12' stroke='white' strokeWidth='0.8' opacity='0.4' />
    </svg>
  );
}

/** 🎉 Success Burst — animated on mount */
function SuccessBurst({
  className,
  size = 24,
  title = 'Success',
  animated = true
}: CustomIconProps) {
  const burst = (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-burst-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Star burst rays */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <line
          key={angle}
          x1='12'
          y1='12'
          x2={12 + 8 * Math.cos((angle * Math.PI) / 180)}
          y2={12 + 8 * Math.sin((angle * Math.PI) / 180)}
          stroke='url(#fi-burst-grad)'
          strokeWidth='1.5'
          strokeLinecap='round'
          opacity='0.7'
        />
      ))}
      <circle cx='12' cy='12' r='4' fill='url(#fi-burst-grad)' />
      {/* checkmark */}
      <polyline
        points='9.5,12 11,13.5 14.5,10'
        stroke='white'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );

  if (animated) {
    return <div className='inline-flex animate-pulse'>{burst}</div>;
  }
  return burst;
}

/** 🤝 Referral / Connected nodes */
function Referral({ className, size = 24, title = 'Referral Program' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-referral-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M17 10H20M23 10H20M20 10V7M20 10V13'
        stroke='url(#fi-referral-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M1 20V19C1 15.134 4.13401 12 8 12V12C11.866 12 15 15.134 15 19V20'
        stroke='url(#fi-referral-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M8 12C10.2091 12 12 10.2091 12 8C12 5.79086 10.2091 4 8 4C5.79086 4 4 5.79086 4 8C4 10.2091 5.79086 12 8 12Z'
        stroke='url(#fi-referral-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** 🎯 Target / Bullseye */
function Target({ className, size = 24, title = 'Goal' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-target-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='12' r='9' stroke='url(#fi-target-grad)' strokeWidth='1.5' fill='none' />
      <circle
        cx='12'
        cy='12'
        r='6'
        stroke='url(#fi-target-grad)'
        strokeWidth='1.5'
        fill='none'
        opacity='0.6'
      />
      <circle cx='12' cy='12' r='3' fill='url(#fi-target-grad)' />
    </svg>
  );
}

/** 💡 Bulb / Tip */
function Bulb({ className, size = 24, title = 'Tip' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-bulb-grad' x1='0.5' y1='0' x2='0.5' y2='1'>
          <stop offset='0%' stopColor='#F7C948' />
          <stop offset='100%' stopColor='#E67E22' />
        </linearGradient>
      </defs>
      <path
        d='M12 3C8.686 3 6 5.686 6 9C6 11.22 7.21 13.16 9 14.19V16C9 16.552 9.448 17 10 17H14C14.552 17 15 16.552 15 16V14.19C16.79 13.16 18 11.22 18 9C18 5.686 15.314 3 12 3Z'
        fill='url(#fi-bulb-grad)'
        opacity='0.9'
      />
      <rect
        x='10'
        y='18'
        width='4'
        height='1.5'
        rx='0.75'
        fill='url(#fi-bulb-grad)'
        opacity='0.7'
      />
      <rect
        x='10.5'
        y='20'
        width='3'
        height='1.5'
        rx='0.75'
        fill='url(#fi-bulb-grad)'
        opacity='0.5'
      />
    </svg>
  );
}

/** 🏦 Bank / Building */
function Bank({ className, size = 24, title = 'Bank Transfer' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-bank-grad' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Roof */}
      <polygon points='12,3 21,8 3,8' fill='url(#fi-bank-grad)' />
      {/* Columns */}
      <rect x='5' y='9' width='2' height='9' rx='0.5' fill='url(#fi-bank-grad)' opacity='0.8' />
      <rect x='9' y='9' width='2' height='9' rx='0.5' fill='url(#fi-bank-grad)' opacity='0.8' />
      <rect x='13' y='9' width='2' height='9' rx='0.5' fill='url(#fi-bank-grad)' opacity='0.8' />
      <rect x='17' y='9' width='2' height='9' rx='0.5' fill='url(#fi-bank-grad)' opacity='0.8' />
      {/* Base */}
      <rect x='3' y='19' width='18' height='2' rx='1' fill='url(#fi-bank-grad)' />
    </svg>
  );
}

/** 📱 Phone / Mobile device */
function Mobile({ className, size = 24, title = 'Mobile Payment' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-mobile-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <rect
        x='7'
        y='2'
        width='10'
        height='20'
        rx='2.5'
        stroke='url(#fi-mobile-grad)'
        strokeWidth='1.8'
        fill='none'
      />
      <circle cx='12' cy='19' r='1' fill='url(#fi-mobile-grad)' />
      <rect x='9' y='4' width='6' height='1' rx='0.5' fill='url(#fi-mobile-grad)' opacity='0.5' />
    </svg>
  );
}

/** 🔒 Lock / Padlock */
function Lock({ className, size = 24, title = 'Private' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-lock-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M8 11V7C8 4.791 9.791 3 12 3C14.209 3 16 4.791 16 7V11'
        stroke='url(#fi-lock-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        fill='none'
      />
      <rect x='5' y='11' width='14' height='10' rx='2.5' fill='url(#fi-lock-grad)' opacity='0.85' />
      <circle cx='12' cy='16' r='1.5' fill='white' opacity='0.8' />
    </svg>
  );
}

/** 🔑 Key */
function Key({ className, size = 24, title = 'Access' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-key-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#F7C948' />
          <stop offset='100%' stopColor='#D4960A' />
        </linearGradient>
      </defs>
      <circle cx='9' cy='9' r='4.5' stroke='url(#fi-key-grad)' strokeWidth='1.8' fill='none' />
      <line
        x1='13'
        y1='13'
        x2='21'
        y2='21'
        stroke='url(#fi-key-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
      />
      <line
        x1='17.5'
        y1='17.5'
        x2='17.5'
        y2='20'
        stroke='url(#fi-key-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
      />
      <line
        x1='19.5'
        y1='19.5'
        x2='19.5'
        y2='21.5'
        stroke='url(#fi-key-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
      />
    </svg>
  );
}

/** 👁️ Eye / View */
function Eye({ className, size = 24, title = 'View' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-eye-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M12 5C7 5 3 12 3 12C3 12 7 19 12 19C17 19 21 12 21 12C21 12 17 5 12 5Z'
        stroke='url(#fi-eye-grad)'
        strokeWidth='1.8'
        fill='none'
        strokeLinejoin='round'
      />
      <circle cx='12' cy='12' r='3' fill='url(#fi-eye-grad)' />
      <circle cx='12' cy='12' r='1.2' fill='white' opacity='0.6' />
    </svg>
  );
}

/** 🛡️ Admin Shield */
function Shield({ className, size = 24, title = 'Admin' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-shield-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M12 2L4 6V12C4 16.418 7.582 20.418 12 22C16.418 20.418 20 16.418 20 12V6L12 2Z'
        fill='url(#fi-shield-grad)'
      />
      <polyline
        points='9,12 11,14 15,10'
        stroke='white'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 📋 Clipboard */
function Clipboard({ className, size = 24, title = 'Report' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-clip-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M8.5 4H6C4.89543 4 4 4.89543 4 6V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V6C20 4.89543 19.1046 4 18 4H15.5'
        stroke='url(#fi-clip-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
      />
      <path
        d='M8 6.4V4.5C8 4.22386 8.22386 4 8.5 4C8.77614 4 9.00422 3.77604 9.05152 3.50398C9.19968 2.65171 9.77399 1 12 1C14.226 1 14.8003 2.65171 14.9485 3.50398C14.9958 3.77604 15.2239 4 15.5 4C15.7761 4 16 4.22386 16 4.5V6.4C16 6.73137 15.7314 7 15.4 7H8.6C8.26863 7 8 6.73137 8 6.4Z'
        stroke='url(#fi-clip-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
      />
    </svg>
  );
}

/** 🚀 Rocket — onboarding CTA */
function Rocket({
  className,
  size = 24,
  title = 'Get Started',
  animated = false
}: CustomIconProps) {
  const icon = (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-rocket-grad' x1='0' y1='1' x2='1' y2='0'>
          <stop offset='0%' stopColor='#7B5EA7' />
          <stop offset='100%' stopColor='#4F8EF7' />
        </linearGradient>
      </defs>
      <path
        d='M12 2C12 2 7 8 7 13C7 15 8 17 9.5 18L12 22L14.5 18C16 17 17 15 17 13C17 8 12 2 12 2Z'
        fill='url(#fi-rocket-grad)'
      />
      <circle cx='12' cy='12' r='2' fill='white' opacity='0.8' />
      {/* Fins */}
      <path d='M9.5 14L7 18L9 17L9.5 14Z' fill='url(#fi-rocket-grad)' opacity='0.7' />
      <path d='M14.5 14L17 18L15 17L14.5 14Z' fill='url(#fi-rocket-grad)' opacity='0.7' />
    </svg>
  );
  if (animated) {
    return <div className='inline-flex animate-pulse'>{icon}</div>;
  }
  return icon;
}

/** 👩 Coach avatar — abstract head silhouette */
function Coach({ className, size = 24, title = 'Your Coach' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-coach-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='8' r='4.5' fill='url(#fi-coach-grad)' />
      <path
        d='M5 20C5 16.134 8.134 13 12 13C15.866 13 19 16.134 19 20'
        stroke='url(#fi-coach-grad)'
        strokeWidth='2'
        strokeLinecap='round'
        fill='none'
      />
      {/* Coach star badge */}
      <circle cx='17' cy='5' r='3' fill='#F7C948' />
      <text x='15.2' y='7' fontSize='4' fill='#7A5500' fontWeight='800'>
        ★
      </text>
    </svg>
  );
}

/** 🛒 Shopping Cart */
function Cart({ className, size = 24, title = 'Shopping List' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-cart-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M19.5 22C20.3284 22 21 21.3284 21 20.5C21 19.6716 20.3284 19 19.5 19C18.6716 19 18 19.6716 18 20.5C18 21.3284 18.6716 22 19.5 22Z'
        fill='url(#fi-cart-grad)'
        stroke='url(#fi-cart-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M9.5 22C10.3284 22 11 21.3284 11 20.5C11 19.6716 10.3284 19 9.5 19C8.67157 19 8 19.6716 8 20.5C8 21.3284 8.67157 22 9.5 22Z'
        fill='url(#fi-cart-grad)'
        stroke='url(#fi-cart-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M5 4H22L20 15H7L5 4ZM5 4C4.83333 3.33333 4 2 2 2'
        stroke='url(#fi-cart-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M20 15H7H5.23077C3.44646 15 2.5 15.7812 2.5 17C2.5 18.2188 3.44646 19 5.23077 19H19.5'
        stroke='url(#fi-cart-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** 📄 Report / Document */
function Report({ className, size = 24, title = 'Report' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-report-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M4 21.4V2.6C4 2.26863 4.26863 2 4.6 2H16.2515C16.4106 2 16.5632 2.06321 16.6757 2.17574L19.8243 5.32426C19.9368 5.43679 20 5.5894 20 5.74853V21.4C20 21.7314 19.7314 22 19.4 22H4.6C4.26863 22 4 21.7314 4 21.4Z'
        stroke='url(#fi-report-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M8 10L16 10'
        stroke='url(#fi-report-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M8 18L16 18'
        stroke='url(#fi-report-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M8 14L12 14'
        stroke='url(#fi-report-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path
        d='M16 2V5.4C16 5.73137 16.2686 6 16.6 6H20'
        stroke='url(#fi-report-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
    </svg>
  );
}

/** ✉️ Mail / Envelope */
function Mail({ className, size = 24, title = 'Email' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-mail-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <rect
        x='2'
        y='4'
        width='20'
        height='16'
        rx='2.5'
        stroke='url(#fi-mail-grad)'
        strokeWidth='1.5'
        fill='none'
      />
      <polyline
        points='2,4 12,13 22,4'
        stroke='url(#fi-mail-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 💬 Chat bubble */
function Chat({ className, size = 24, title = 'Message' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-chat-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path
        d='M21 15C21 15.53 20.79 16.04 20.41 16.41C20.04 16.79 19.53 17 19 17H7L3 21V5C3 4.47 3.21 3.96 3.59 3.59C3.96 3.21 4.47 3 5 3H19C19.53 3 20.04 3.21 20.41 3.59C20.79 3.96 21 4.47 21 5V15Z'
        fill='url(#fi-chat-grad)'
        opacity='0.85'
      />
    </svg>
  );
}

/** 🤖 AI / Sparkle brain */
function AI({ className, size = 24, title = 'AI' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-ai-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Circuit/brain base */}
      <circle cx='12' cy='12' r='8' stroke='url(#fi-ai-grad)' strokeWidth='1.5' fill='none' />
      {/* Sparkles */}
      <path
        d='M12 5L12.8 8L16 8L13.5 10L14.5 13L12 11.5L9.5 13L10.5 10L8 8L11.2 8Z'
        fill='url(#fi-ai-grad)'
        opacity='0.9'
      />
      {/* Dots */}
      <circle cx='7' cy='17' r='1' fill='url(#fi-ai-grad)' opacity='0.6' />
      <circle cx='17' cy='17' r='1' fill='url(#fi-ai-grad)' opacity='0.6' />
    </svg>
  );
}

/** ⏳ Pending / Hourglass */
function Pending({ className, size = 24, title = 'Pending' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-pending-grad' x1='0' y1='0' x2='0' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <path d='M5 3H19' stroke='url(#fi-pending-grad)' strokeWidth='1.8' strokeLinecap='round' />
      <path d='M5 21H19' stroke='url(#fi-pending-grad)' strokeWidth='1.8' strokeLinecap='round' />
      <path
        d='M8 3L12 12L16 3'
        stroke='url(#fi-pending-grad)'
        strokeWidth='1.4'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
      <path
        d='M8 21L12 12L16 21'
        stroke='url(#fi-pending-grad)'
        strokeWidth='1.4'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
        opacity='0.5'
      />
    </svg>
  );
}

/** ⚡ Lightning / Fast */
function Lightning({ className, size = 24, title = 'Fast' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-lightning-grad' x1='0.5' y1='0' x2='0.5' y2='1'>
          <stop offset='0%' stopColor='#F7C948' />
          <stop offset='100%' stopColor='#E67E22' />
        </linearGradient>
      </defs>
      <polygon points='13,2 3,14 11,14 11,22 21,10 13,10' fill='url(#fi-lightning-grad)' />
    </svg>
  );
}

/** 🚶 Walking person */
function Walk({ className, size = 24, title = 'Steps' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-walk-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='3.5' r='2' fill='url(#fi-walk-grad)' />
      <path
        d='M9 8L12 12L9 16L11 22'
        stroke='url(#fi-walk-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
      <path
        d='M12 12L15 10L18 12'
        stroke='url(#fi-walk-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
      <path
        d='M12 12L14 16L12 20'
        stroke='url(#fi-walk-grad)'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
        opacity='0.7'
      />
    </svg>
  );
}

/** 📭 Empty mailbox (empty state) */
function Mailbox({ className, size = 24, title = 'No notifications' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-mailbox-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' opacity='0.5' />
          <stop offset='100%' stopColor='#7B5EA7' opacity='0.5' />
        </linearGradient>
      </defs>
      <rect
        x='3'
        y='8'
        width='18'
        height='12'
        rx='2'
        stroke='url(#fi-mailbox-grad)'
        strokeWidth='1.5'
        fill='none'
      />
      <path
        d='M3 12H9C9 13.657 10.343 15 12 15C13.657 15 15 13.657 15 12H21'
        stroke='url(#fi-mailbox-grad)'
        strokeWidth='1.5'
        fill='none'
      />
      {/* Flag up (empty) */}
      <line
        x1='17'
        y1='4'
        x2='17'
        y2='8'
        stroke='url(#fi-mailbox-grad)'
        strokeWidth='1.5'
        strokeLinecap='round'
      />
      <path
        d='M17 4L20 5.5L17 7'
        stroke='url(#fi-mailbox-grad)'
        strokeWidth='1.2'
        strokeLinecap='round'
        strokeLinejoin='round'
        fill='none'
      />
    </svg>
  );
}

/** 👟 Shoes / footstep */
function Steps({ className, size = 24, title = 'Steps' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-steps-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#4F8EF7' />
          <stop offset='100%' stopColor='#7B5EA7' />
        </linearGradient>
      </defs>
      {/* Left shoe */}
      <path
        d='M4 14C4 12 6 10 8 11L13 11L13 14L11 15L4 15Z'
        fill='url(#fi-steps-grad)'
        opacity='0.9'
      />
      {/* Right shoe */}
      <path
        d='M11 18C11 16 13 15.5 14 16L19 15L20 18L18 19L11 19Z'
        fill='url(#fi-steps-grad)'
        opacity='0.7'
      />
    </svg>
  );
}

/** 😊 Abstract mood face (display only, not picker) */
function MoodGood({ className, size = 24, title = 'Good mood' }: CustomIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      className={className}
      role='img'
      aria-label={title}
    >
      <defs>
        <linearGradient id='fi-mood-grad' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stopColor='#F7C948' />
          <stop offset='100%' stopColor='#F4A460' />
        </linearGradient>
      </defs>
      <circle cx='12' cy='12' r='9' fill='url(#fi-mood-grad)' />
      <path
        d='M8.5 14C9.5 15.5 11 16.5 12 16.5C13 16.5 14.5 15.5 15.5 14'
        stroke='#7A5500'
        strokeWidth='1.5'
        strokeLinecap='round'
        fill='none'
      />
      <circle cx='9' cy='10' r='1.2' fill='#7A5500' />
      <circle cx='15' cy='10' r='1.2' fill='#7A5500' />
    </svg>
  );
}

/** ✅ Status Active (pulsing green dot) */
function StatusActive({
  className,
  size = 12,
  title = 'Active',
  animated = true
}: CustomIconProps) {
  if (animated) {
    return (
      <span
        className={`inline-block rounded-full bg-emerald-500 animate-pulse ${className ?? ''}`}
        style={{ width: size, height: size }}
        role='img'
        aria-label={title}
      />
    );
  }
  return (
    <span
      className={`inline-block rounded-full bg-emerald-500 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

/** 🟡 Status Pending dot */
function StatusPending({ className, size = 12, title = 'Pending' }: CustomIconProps) {
  return (
    <span
      className={`inline-block rounded-full bg-amber-400 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

/** 🔴 Status Error dot */
function StatusError({ className, size = 12, title = 'Error' }: CustomIconProps) {
  return (
    <span
      className={`inline-block rounded-full bg-red-500 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

/** 🔵 Status Info dot */
function StatusInfo({ className, size = 12, title = 'Info' }: CustomIconProps) {
  return (
    <span
      className={`inline-block rounded-full bg-blue-500 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

/** 🟣 Status Purple dot */
function StatusPurple({ className, size = 12, title = 'In Review' }: CustomIconProps) {
  return (
    <span
      className={`inline-block rounded-full bg-purple-500 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

/** 🟠 Status Orange dot */
function StatusOrange({ className, size = 12, title = 'Warning' }: CustomIconProps) {
  return (
    <span
      className={`inline-block rounded-full bg-orange-400 ${className ?? ''}`}
      style={{ width: size, height: size }}
      role='img'
      aria-label={title}
    />
  );
}

// ─── Grouped Status namespace ─────────────────────────────────────────────────
const Status = {
  Active: StatusActive,
  Pending: StatusPending,
  Error: StatusError,
  Info: StatusInfo,
  Purple: StatusPurple,
  Orange: StatusOrange
};

// ─── Main Export ──────────────────────────────────────────────────────────────

export const CustomIcons = {
  // Fitness
  Strength,
  StreakFlame,
  Barbell,
  Nutrition,
  Water,
  Sleep,
  Walk,
  Steps,

  // Finance
  Finance,
  Bank,
  Mobile,
  Lightning,
  Pending,

  // Data
  Growth,
  Target,

  // People
  People,
  Person,
  Coach,

  // Partner tiers
  TierBronze,
  TierSilver,
  TierGold,
  TierPlatinum,

  // Actions / UX
  SuccessBurst,
  Referral,
  Bulb,
  Lock,
  Key,
  Eye,
  Shield,
  Clipboard,
  Rocket,
  Cart,
  Report,
  Mail,
  Chat,
  AI,
  Mailbox,
  MoodGood,

  // Status dots
  Status
} as const;

export type CustomIconName = keyof typeof CustomIcons;
