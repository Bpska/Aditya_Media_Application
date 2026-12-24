import Image from 'next/image';
import { Radio } from 'lucide-react';
import { mediaUrl } from '@/lib/api';

export default function MediaBranchLogo({ logo }: { logo: string }) {
  const src = mediaUrl(logo);
  return (
    <span className="branch-logo" aria-hidden="true">
      {src ? (
        <Image src={src} alt="" width={128} height={128} unoptimized
          className={src.startsWith('/brands/') ? 'branch-logo-original' : ''} />
      ) : <Radio size={26} />}
    </span>
  );
}
