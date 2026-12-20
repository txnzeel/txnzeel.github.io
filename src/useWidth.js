import { useEffect, useRef, useState } from "react";

// The element's real pixel width, so charts keep readable labels on a phone.
export function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(520);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}
