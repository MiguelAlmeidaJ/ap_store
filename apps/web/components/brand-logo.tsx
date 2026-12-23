import Image from 'next/image';
import Link from 'next/link';

export function BrandLogo({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link href="/" className="brand-logo" aria-label="Além dos Pés — início">
      <Image
        src={inverse ? '/brand/logo_adp.png' : '/brand/logo_black_adp.png'}
        alt="Além dos Pés"
        width={160}
        height={100}
        style={{ width: '160px', height: 'auto', objectFit: 'contain' }}
        unoptimized
      />
    </Link>
  );
}
