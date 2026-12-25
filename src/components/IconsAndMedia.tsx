import { useEffect, useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  objectPosition?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = '',
  objectPosition = 'object-center',
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center bg-gradient-to-br from-[#F2EFEA] via-[#E8E2D8] to-[#DFD7CA] text-[#66605A] p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-display text-lg tracking-[0.2em] text-[#141312]/70">
          HK
        </span>
        <span className="mt-2 text-xs text-[#66605A] max-w-[180px] truncate">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F2EFEA] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${objectPosition} transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]`}
      />
    </div>
  );
}
