import React from 'react';

/**
 * Smriti Brand Logo Component
 * 
 * Supports three primary variations:
 * 1. 'full': Golden Ginkgo Symbol + "Smriti" serif wordmark + optional tagline
 * 2. 'symbol': Golden Ginkgo leaf and delicate crescent curve without text
 * 3. 'compact': Simplified high-contrast emblem for small buttons, avatars & badges
 * 4. 'horizontal': Aligned emblem + wordmark + regional edition pill for app headers
 * 
 * Palette:
 * - Warm Ivory: #F8F3EA
 * - Antique Gold: #C9953C
 * - Deep Brown: #59351F
 * - Soft Champagne: #E9D7B5
 * - Forest Green: #526B55
 */
export default function SmritiLogo({
  variant = 'horizontal', // 'full' | 'symbol' | 'compact' | 'horizontal'
  theme = 'light',        // 'light' (on dark/transparent) | 'dark' (on light/ivory) | 'ivory-card'
  size = 'md',            // 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  edition = '',           // e.g. "Assam Edition"
  showTagline = false,
  className = '',
  onClick
}) {
  // Dimension classes based on size
  const iconSizes = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  const wordmarkSizes = {
    xs: 'text-base',
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl',
    xl: 'text-5xl'
  };

  const isDarkBg = theme === 'light'; // Light text on dark/transparent glass
  const textColor = isDarkBg ? 'text-[#FAF6EE]' : 'text-[#59351F]';
  const subtextColor = isDarkBg ? 'text-amber-200/80' : 'text-[#C9953C]';

  // 1. Symbol Only Variation
  if (variant === 'symbol') {
    return (
      <div 
        className={`inline-flex items-center justify-center relative select-none ${className}`}
        onClick={onClick}
      >
        <img
          src="/branding/smriti-symbol-transparent.png"
          alt="Smriti Golden Ginkgo Symbol"
          className={`${iconSizes[size] || 'w-10 h-10'} object-contain drop-shadow-sm`}
          loading="eager"
        />
      </div>
    );
  }

  // 2. Compact Badge Variation (for small avatars, pills, floating buttons)
  if (variant === 'compact') {
    return (
      <div 
        className={`inline-flex items-center justify-center select-none ${className}`}
        onClick={onClick}
      >
        <div className={`${iconSizes[size] || 'w-8 h-8'} rounded-full bg-[#F8F3EA] border border-[#E9D7B5] p-1 flex items-center justify-center shadow-xs overflow-hidden`}>
          <img
            src="/branding/smriti-symbol-compact.png"
            alt="Smriti Compact Logo"
            className="w-full h-full object-contain"
            loading="eager"
          />
        </div>
      </div>
    );
  }

  // 3. Full Stacked Logo (Symbol + Large Wordmark + Tagline)
  if (variant === 'full') {
    return (
      <div 
        className={`flex flex-col items-center text-center select-none ${className}`}
        onClick={onClick}
      >
        <div className="relative mb-3 flex items-center justify-center">
          <img
            src="/branding/smriti-symbol-transparent.png"
            alt="Smriti Golden Ginkgo Leaf"
            className={`${iconSizes[size] || 'w-24 h-24'} object-contain drop-shadow-md`}
            loading="eager"
          />
        </div>

        <h1 className={`${wordmarkSizes[size] || 'text-4xl'} font-serif font-black tracking-tight ${textColor} leading-none drop-shadow-xs`}>
          Smriti
        </h1>

        <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-[#C9953C] to-transparent my-2" />

        <p className="text-[11px] sm:text-xs tracking-[0.22em] uppercase font-serif font-medium text-[#C9953C]">
          Memories • Companionship • Continuity
        </p>

        {edition && (
          <span className="mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold tracking-wider uppercase bg-[#C9953C]/15 text-[#C9953C] border border-[#C9953C]/30">
            {edition}
          </span>
        )}
      </div>
    );
  }

  // 4. Horizontal Navigation Header Variation (Emblem + Wordmark + Edition)
  return (
    <div 
      className={`inline-flex items-center gap-3 select-none ${className}`}
      onClick={onClick}
    >
      {/* Golden Ginkgo Leaf & Crescent Emblem */}
      <div className="relative flex items-center justify-center shrink-0">
        <img
          src="/branding/smriti-symbol-transparent.png"
          alt="Smriti Emblem"
          className={`${iconSizes[size] || 'w-10 h-10'} object-contain drop-shadow-md transition-transform group-hover:scale-105`}
          loading="eager"
        />
      </div>

      {/* Typography: Serif Wordmark & Edition Tag */}
      <div className="flex flex-col min-w-0">
        <div className="flex items-baseline gap-2">
          <span className={`${wordmarkSizes[size] || 'text-2xl'} font-serif font-black tracking-tight ${textColor} leading-none drop-shadow-xs`}>
            स्मृति • Smriti
          </span>
        </div>
        
        {edition ? (
          <p className={`text-[11px] ${subtextColor} font-sans font-medium leading-tight truncate mt-0.5 tracking-wide`}>
            {edition}
          </p>
        ) : showTagline ? (
          <p className="text-[10px] tracking-[0.18em] uppercase font-serif text-[#C9953C] leading-tight mt-0.5">
            Memories • Care
          </p>
        ) : null}
      </div>
    </div>
  );
}
