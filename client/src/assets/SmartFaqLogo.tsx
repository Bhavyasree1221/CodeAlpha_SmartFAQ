export function SmartFaqLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="smartfaq-grad-1" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="52%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id="smartfaq-grad-2" x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="60%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#67E8F9" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="36" height="36" rx="10" fill="url(#smartfaq-grad-1)" fillOpacity="0.18" />
      <rect
        x="2.75"
        y="2.75"
        width="34.5"
        height="34.5"
        rx="9.25"
        stroke="url(#smartfaq-grad-1)"
        strokeWidth="1.5"
      />
      <path
        d="M20 8.5L29.5 14.2V24.2L20 31.5L10.5 24.2V14.2L20 8.5Z"
        fill="url(#smartfaq-grad-1)"
        fillOpacity="0.28"
        stroke="url(#smartfaq-grad-2)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20 8.5V20M20 20L29.5 14.2M20 20L10.5 14.2M20 20V31.5"
        stroke="url(#smartfaq-grad-2)"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
