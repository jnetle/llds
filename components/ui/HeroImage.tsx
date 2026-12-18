'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

/**
 * A hero `next/image` with a hairline loader beneath it (CSS under `.hero-loader` in `globals.css`). Nothing waits for
 * JS: the photo paints over the loader the moment it decodes. Load or error then unmounts the loader so its animation
 * stops running under the photo; keyed on `src`, so a project plate swap brings it back until the new frame arrives.
 */
export function HeroImage({ src, alt, ...props }: Omit<ImageProps, 'src' | 'onLoad' | 'onError'> & { src: string }) {
  const [loadedSrc, setLoadedSrc] = useState<string>();
  const done = () => setLoadedSrc(src);
  return (
    <>
      {loadedSrc !== src && (
        <span className="hero-loader" aria-hidden>
          <span />
        </span>
      )}
      <Image {...props} src={src} alt={alt} onLoad={done} onError={done} />
    </>
  );
}
