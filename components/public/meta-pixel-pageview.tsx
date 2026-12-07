"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Fbq = (...args: unknown[]) => void;

/**
 * El sitio navega sin recargar la página: el script del Pixel solo manda
 * PageView en la primera. Este componente lo manda en cada cambio de
 * página (sin repetir la primera, que ya contó el script).
 */
export function MetaPixelPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const first = React.useRef(true);
  const query = searchParams.toString();

  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    fbq?.("track", "PageView");
  }, [pathname, query]);

  return null;
}
