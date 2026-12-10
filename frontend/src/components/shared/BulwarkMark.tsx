import React from 'react';

export const BulwarkMark: React.FC<{ size?: number }> = ({ size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#0B1120" />
    <path
      d="M12 5.2L17.5 7.4V11.8C17.5 15.1 15.15 17.85 12 18.8C8.85 17.85 6.5 15.1 6.5 11.8V7.4L12 5.2Z"
      stroke="#F8FAFC"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M9.7 11.9L11.3 13.5L14.5 10.1"
      stroke="#60A5FA"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
