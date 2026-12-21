import { useState } from 'react';
import type { CompanionProfile } from '../types';

interface CompanionAvatarProps {
  companion: CompanionProfile;
  sizeClass?: string;
  className?: string;
}

export function CompanionAvatar({
  companion,
  sizeClass = 'w-11 h-11',
  className = '',
}: CompanionAvatarProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={`${companion.name}, ${companion.roleLabel}`}
        className={`${sizeClass} ${className} shrink-0 rounded-full bg-gradient-to-br ${companion.accentFallbackBg} text-white flex items-center justify-center font-display font-medium select-none`}
      >
        {companion.initials}
      </div>
    );
  }

  return (
    <img
      src={companion.avatarUrl}
      alt={`Portrait of ${companion.name}, your ${companion.roleLabel.toLowerCase()} companion`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} ${className} shrink-0 rounded-full object-cover object-top bg-[#E6EAE3] dark:bg-[#232B27]`}
    />
  );
}
