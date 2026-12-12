import React from 'react';

/**
 * Smriti App Logo Symbol (Golden Ginkgo Leaf & Crescent Emblem)
 * Replaces legacy flower icon with the authentic Smriti visual identity.
 */
export default function FoxtailOrchidIcon({ className = "w-6 h-6" }) {
  return (
    <span className={`inline-flex items-center justify-center select-none ${className}`} aria-label="Smriti Golden Ginkgo Logo" role="img">
      <img
        src="/branding/smriti-symbol-transparent.png"
        alt="Smriti Logo"
        className="w-full h-full object-contain filter drop-shadow-sm"
        loading="eager"
      />
    </span>
  );
}
