import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductVisualProps {
  name: string;
  imageUrl?: string;
  category?: string;
  available?: boolean;
  compact?: boolean;
  className?: string;
}

export function ProductVisual({
  name,
  imageUrl,
  category,
  available = true,
  compact = false,
  className = '',
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#ECECE9] ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] ${
            !available ? 'opacity-60 grayscale-[35%]' : ''
          }`}
        />
      </div>
    );
  }

  if (compact) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFEFED] via-[#E8E8E5] to-[#DFDFDC] p-2 ${className}`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-white/85 text-[#141416] shadow-sm ${
            !available ? 'opacity-60' : ''
          }`}
        >
          <Package className="h-4 w-4 stroke-[1.75]" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFEFED] via-[#E8E8E5] to-[#DFDFDC] p-6 text-center ${className}`}
    >
      <div className="mb-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-[7px] bg-white/80 text-[#141416] shadow-sm">
        <Package className="h-5 w-5 stroke-[1.75]" />
      </div>
      <span className="max-w-full truncate font-display text-sm font-semibold tracking-tight text-[#141416]">
        {name}
      </span>
      {category && (
        <span className="mt-1 truncate max-w-full text-xs text-[#6E6E73]">{category}</span>
      )}
    </div>
  );
}
