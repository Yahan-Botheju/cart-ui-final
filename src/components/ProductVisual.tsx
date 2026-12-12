import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductVisualProps {
  name: string;
  imageUrl?: string;
  category?: string;
  available?: boolean;
  className?: string;
}

export function ProductVisual({
  name,
  imageUrl,
  category,
  available = true,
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

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFEFED] via-[#E8E8E5] to-[#DFDFDC] p-6 text-center ${className}`}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-[7px] bg-white/80 text-[#141416] shadow-sm">
        <Package className="h-5 w-5 stroke-[1.75]" />
      </div>
      <span className="max-w-[16ch] truncate font-display text-sm font-semibold tracking-tight text-[#141416]">
        {name}
      </span>
      {category && (
        <span className="mt-1 text-xs text-[#6E6E73]">{category}</span>
      )}
    </div>
  );
}
