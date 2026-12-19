/** Points of the brush-stroke ring in the logo mark (viewBox 0 0 200 200). */
const RING = "152.9,42.2 157.4,46.0 161.5,50.0 165.4,54.3 168.9,58.9 172.2,63.7 175.1,68.6 177.7,73.8 179.9,79.1 181.8,84.6 183.3,90.2 184.4,95.8 185.1,101.6 185.4,107.3 185.4,113.1 184.9,118.8 184.1,124.5 182.9,130.1 181.3,135.6 179.4,141.0 177.0,146.3 174.4,151.4 171.4,156.3 168.1,160.9 164.5,165.4 160.6,169.6 156.4,173.5 152.0,177.1 147.3,180.4 142.4,183.4 137.4,186.1 132.2,188.4 126.8,190.3 121.3,191.9 115.7,193.1 110.1,193.9 104.4,194.4 98.7,194.4 93.1,194.1 87.4,193.4 81.8,192.4 76.3,190.9 71.0,189.1 65.7,186.9 60.6,184.4 55.7,181.5 51.0,178.4 46.6,174.9 42.4,171.1 38.4,167.1 34.7,162.7 31.4,158.2 28.3,153.5 25.6,148.5 23.2,143.4 21.2,138.1 19.5,132.7 18.2,127.3 17.2,121.7 16.7,116.1 16.5,110.5 16.7,104.9 17.3,99.3 18.2,93.7 19.5,88.3 21.2,82.9 23.3,77.7 25.7,72.6 28.4,67.7 31.4,63.0 34.8,58.5 38.4,54.3 42.3,50.3 44.4,52.5 42.0,57.5 39.4,62.2 37.1,66.9 35.1,71.7 33.3,76.5 31.9,81.3 30.7,86.2 29.9,91.1 29.4,96.0 29.2,100.8 29.3,105.6 29.8,110.4 30.5,115.1 31.5,119.7 32.9,124.2 34.5,128.5 36.3,132.7 38.5,136.8 40.8,140.6 43.4,144.3 46.3,147.8 49.3,151.0 52.5,154.0 55.9,156.8 59.4,159.3 63.1,161.6 66.8,163.6 70.7,165.3 74.7,166.8 78.7,168.0 82.8,168.9 86.9,169.5 91.0,169.8 95.1,169.9 99.1,169.7 103.1,169.3 107.0,168.5 110.9,167.5 114.7,166.3 118.3,164.8 121.8,163.1 125.2,161.2 128.4,159.1 131.4,156.8 134.3,154.3 136.9,151.6 139.4,148.7 141.6,145.8 143.7,142.7 145.5,139.5 147.1,136.2 148.4,132.8 149.5,129.4 150.4,125.9 151.0,122.4 151.4,118.9 151.5,115.3 151.4,111.8 151.1,108.4 150.6,105.0 149.8,101.6 148.8,98.4 147.6,95.2 146.2,92.2 144.6,89.2 142.8,86.4 140.9,83.8 138.8,81.3 136.5,78.9 134.1,76.8 131.6,74.8 128.9,73.0";

export interface LogoProps {
  className?: string;
  /** Accessible name. Leave out when the site name is shown next to the mark. */
  title?: string;
}

/**
 * Robot Dojo logo mark: an ensō brush ring held by a gripper. The ring and gripper use the
 * current text colour, the cut-outs use the page background and the fingertip uses the brand
 * colour, so the mark follows light and dark mode.
 */
export function Logo({ className, title }: LogoProps) {
  return (
    <svg viewBox="0 0 200 200" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <polygon points={RING} fill="currentColor" />
      <path d="M136.0 172.4 A72 72 0 0 1 49.1 160.9" fill="none" strokeWidth={2} strokeLinecap="round" className="stroke-background" />
      <path d="M102.8 190.0 A80 80 0 0 1 24.8 137.4" fill="none" strokeWidth={2} strokeLinecap="round" className="stroke-background" />
      <path d="M155.6 139.6 A63 63 0 0 1 89.1 172.0" fill="none" strokeWidth={2} strokeLinecap="round" className="stroke-background" />
      <g transform="translate(142 56) rotate(194)">
        <path d="M8 -8 L30 -27 L56 -24 L66 -10" fill="none" stroke="currentColor" strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" />
        <path d="M8 8 L30 27 L56 24 L66 10" fill="none" stroke="currentColor" strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx="0" cy="0" r="22" fill="currentColor" />
        <circle cx="0" cy="0" r="8" className="fill-background" />
        <circle cx="48" cy="0" r="13" className="fill-brand" />
      </g>
    </svg>
  );
}
