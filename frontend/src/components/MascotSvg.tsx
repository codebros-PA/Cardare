import React from 'react';

/** Identidade visual fornecida pelo proprietário da Cardare TCG Shop. */
export const BrandSymbol: React.FC<{ className?: string }> = ({ className }) => (
  <img
    src="/branding/cardare-logo.webp"
    alt=""
    aria-hidden="true"
    className={className}
    width={100}
    height={100}
    loading="eager"
  />
);

export const HeroMascot: React.FC = () => (
  <img
    className="mascot"
    src="/branding/cardare-mascot.webp"
    alt="Mascote da Cardare TCG Shop"
    width={460}
    height={400}
    loading="eager"
  />
);
