import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-6 w-[84px]',
  md: 'h-7 w-[98px]',
  lg: 'h-9 w-[126px]',
};

/**
 * Renders the theme-appropriate Code Space wordmark from /public/icons:
 * - Light theme: /icons/bg_light.svg (black wordmark + crimson "A")
 * - Dark theme:  /icons/bg_light_1.svg (white wordmark + crimson "A")
 */
export default function BrandLogo({ className, size = 'md' }: BrandLogoProps) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center overflow-hidden select-none',
        SIZE_CLASSES[size],
        className
      )}
      aria-label="Code Space"
    >
      <img
        src="/icons/bg_light.svg"
        alt="Code Space"
        draggable={false}
        className="block h-full max-w-none object-contain object-left dark:hidden"
      />
      <img
        src="/icons/bg_light_1.svg"
        alt="Code Space"
        draggable={false}
        className="hidden h-full max-w-none object-contain object-left dark:block"
      />
    </span>
  );
}
