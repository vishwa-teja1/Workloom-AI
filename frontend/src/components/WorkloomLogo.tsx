interface WorkloomLogoProps {
  className?: string;
}

/** Acid-lime geometric brand mark echoing clean interwoven workflow paths. */
export function WorkloomLogo({ className = 'h-7 w-7' }: WorkloomLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#C6F63B" />
      <path
        d="M8 11.5H15C16.6569 11.5 18 12.8431 18 14.5V17.5C18 19.1569 19.3431 20.5 21 20.5H24"
        stroke="#050606"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M8 20.5H12C13.6569 20.5 15 19.1569 15 17.5V14.5C15 12.8431 16.3431 11.5 18 11.5H24"
        stroke="#050606"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <circle cx="8" cy="11.5" r="1.9" fill="#050606" />
      <circle cx="24" cy="20.5" r="1.9" fill="#050606" />
    </svg>
  );
}
