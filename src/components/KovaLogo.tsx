import { BRACKET_PATH } from '../lib/constants';

interface KovaLogoProps {
  size?: number;
  accent?: string;
  bracketColor?: string;
  className?: string;
}

export function KovaLogo({
  size = 28,
  accent = 'var(--accent)',
  bracketColor = 'currentColor',
  className,
}: KovaLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      aria-label="KOVA"
    >
      <path d={BRACKET_PATH} transform="translate(-2.5, 2.5)" fill={bracketColor} />
      <path
        d={BRACKET_PATH}
        transform="translate(2.5, -2.5) rotate(180 60 60)"
        fill={bracketColor}
      />
      <rect
        x="43"
        y="54"
        width="34"
        height="12"
        rx="6"
        transform="rotate(-45 60 60)"
        fill={accent}
      />
    </svg>
  );
}
