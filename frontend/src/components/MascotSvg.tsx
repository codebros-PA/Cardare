import React from 'react';

export const BrandSymbol: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
    <path
      d="M17 42C8 26 18 14 31 23C34 7 51 6 58 21C73 11 88 24 80 39C94 49 88 67 73 68C70 86 50 92 39 78C22 84 9 67 19 55Z"
      fill="#5138ad"
    />
    <path d="M27 25Q16 6 10 21Q9 34 26 38" fill="#fffefa" />
    <ellipse cx="47" cy="49" rx="18" ry="20" fill="#eeeaff" />
    <ellipse cx="51" cy="49" rx="10" ry="13" fill="#5138ad" />
    <circle cx="54" cy="45" r="3" fill="white" />
    <path
      d="M64 67Q53 78 42 67"
      fill="none"
      stroke="#fffefa"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="31" cy="58" r="3" fill="#fffefa" />
  </svg>
);

export const HeroMascot: React.FC = () => (
  <svg className="mascot" viewBox="0 0 300 300" role="img" aria-label="Mascote Cardare TCG Shop">
    <path
      d="M75 112C42 72 67 39 101 59C106 17 148 12 165 52C207 22 247 57 222 99C260 130 238 176 198 177C189 225 135 242 105 204C59 222 28 178 61 143Z"
      fill="#5138ad"
    />
    <path
      d="M95 69Q66 18 48 50Q39 83 87 111M190 73Q226 33 241 67Q246 96 208 111"
      fill="#fffefa"
    />
    <ellipse cx="151" cy="142" rx="47" ry="53" fill="#eeeaff" />
    <ellipse cx="158" cy="139" rx="27" ry="34" fill="#5138ad" />
    <ellipse cx="168" cy="128" rx="8" ry="10" fill="#fff" />
    <circle cx="171" cy="127" r="3" fill="#5138ad" />
    <path
      d="M181 172Q157 194 133 172"
      fill="none"
      stroke="#fffefa"
      strokeWidth="9"
      strokeLinecap="round"
    />
    <circle cx="112" cy="160" r="7" fill="#fffefa" />
    <path
      d="M78 213Q51 239 68 250Q91 254 111 222M197 213Q226 237 210 250Q188 254 171 222"
      fill="#5138ad"
    />
    <path d="M131 85L138 69L145 85L161 91L145 98L138 114L131 98L115 91Z" fill="#f1e52b" />
  </svg>
);
