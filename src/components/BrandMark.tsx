export const BRAND_MARK_PATH =
  'M165.0 201.9 C169.4 210.3 172.8 219.4 177.5 227.6 C180.7 221.9 182.8 215.0 185.1 208.6 C187.4 202.2 190.2 195.9 192.3 189.3 C190.7 186.8 189.0 184.3 187.3 181.9 C200.0 167.9 214.2 153.9 218.8 134.7 C219.9 130.4 220.3 125.7 219.7 121.3 C217.7 107.6 204.7 101.0 191.9 101.2 C186.0 101.3 179.9 102.3 174.2 103.9 C163.8 106.9 154.1 111.6 144.4 116.2 C140.1 112.5 136.6 106.2 133.6 101.2 C141.3 95.8 150.0 91.4 158.3 86.7 C170.0 80.1 181.4 73.1 193.0 66.3 C199.4 62.6 206.3 59.3 212.1 54.9 C201.6 54.4 191.1 54.8 180.6 54.8 C174.9 54.8 168.4 54.2 163.0 55.2 C163.9 56.0 164.9 56.6 165.5 57.7 C168.7 63.0 161.6 69.6 158.2 72.8 C146.7 83.8 132.7 91.6 119.1 99.5 L119.2 98.3 C120.5 95.5 123.2 92.8 124.9 90.2 C128.4 84.6 131.8 79.0 134.9 73.2 C144.0 56.1 151.1 37.9 157.1 19.4 L155.7 19.6 C150.7 21.4 145.7 25.4 141.1 28.2 C129.8 35.0 118.4 41.6 107.3 48.6 C111.1 48.4 114.6 47.8 118.2 49.8 C122.1 56.9 116.6 67.5 113.9 74.5 C108.3 88.7 101.5 102.4 92.8 115.0 C88.4 121.4 82.9 126.9 77.9 132.8 C89.3 129.2 99.6 120.8 107.8 112.1 C111.2 108.5 114.3 104.3 117.7 100.7 C121.9 107.9 126.2 116.3 128.7 124.1 C112.1 133.0 95.1 142.9 76.8 148.1 C70.1 150.0 59.9 151.8 54.8 145.5 C49.6 138.9 53.2 128.2 56.4 121.6 C61.8 110.6 69.7 100.8 78.2 92.1 C82.5 87.6 87.5 83.5 91.5 78.9 C84.5 82.7 78.1 87.8 71.9 93.0 C58.3 104.5 44.8 118.8 38.8 135.8 C33.9 149.7 35.5 167.1 50.7 173.6 C64.1 179.3 80.7 174.1 93.4 168.9 C122.1 157.4 147.1 138.6 175.5 126.8 L181.4 124.6 C191.9 120.9 211.0 117.6 214.5 132.5 C215.0 134.9 215.0 137.2 214.8 139.6 L214.1 138.9 C212.9 136.3 212.7 133.9 210.6 131.7 C204.9 125.7 194.9 126.6 188.2 129.5 C189.4 130.3 190.7 131.0 191.8 132.1 C194.9 135.7 194.2 140.8 192.9 144.9 C190.7 152.4 186.6 159.1 182.2 165.5 C171.0 181.8 156.7 195.8 141.9 208.8 C130.9 218.5 119.7 228.0 107.8 236.6 L109.0 236.5 C113.6 235.1 118.3 231.7 122.4 229.4 C131.5 224.1 140.4 218.6 149.0 212.6 L160.0 204.9 C161.1 204.0 162.3 202.8 163.6 202.2 L165.0 201.9 Z M158.2 184.4 C164.1 178.0 169.9 171.6 175.2 164.7 C173.6 160.9 170.9 157.5 168.6 154.1 C165.8 149.9 163.1 145.5 160.0 141.6 C154.0 144.7 147.6 147.8 142.1 151.7 C144.8 158.3 148.3 164.7 151.3 171.1 C153.4 175.6 155.2 180.8 158.2 184.4 Z';

export type BrandBadgeVariant = 'lab' | 'v3' | 'exhibition' | 'wrapped';

interface BrandMarkProps {
  className?: string;
  title?: string;
}

export function BrandMark({ className = 'h-5 w-5', title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path fill="currentColor" fillRule="evenodd" d={BRAND_MARK_PATH} />
    </svg>
  );
}

interface BrandBadgeProps {
  variant: BrandBadgeVariant;
  className?: string;
  title?: string;
}

export function BrandBadge({ variant, className = 'h-7 w-7', title }: BrandBadgeProps) {
  return (
    <svg
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}

      {variant === 'lab' && (
        <>
          <rect width="256" height="256" rx="56" fill="#09090B" />
          <rect x="8" y="8" width="240" height="240" rx="48" stroke="#FF4D1C" strokeWidth="14" />
          <g transform="translate(128 128) scale(0.82) translate(-128 -128)">
            <path fill="#F4F2ED" fillRule="evenodd" d={BRAND_MARK_PATH} />
          </g>
          <circle cx="206" cy="50" r="16" fill="#FF4D1C" />
        </>
      )}

      {variant === 'v3' && (
        <>
          <rect width="256" height="256" rx="56" fill="#1A4BFF" />
          <g transform="translate(128 128) scale(0.88) translate(-128 -128)">
            <path fill="#FAFAFA" fillRule="evenodd" d={BRAND_MARK_PATH} />
          </g>
        </>
      )}

      {variant === 'exhibition' && (
        <>
          <rect width="256" height="256" rx="56" fill="#050508" />
          <path
            d="M28 72V44C28 35.2 35.2 28 44 28H72M184 28H212C220.8 28 228 35.2 228 44V72M228 184V212C228 220.8 220.8 228 212 228H184M72 228H44C35.2 228 28 220.8 28 212V184"
            stroke="#38BDF8"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <g transform="translate(128 128) scale(0.76) translate(-128 -128)">
            <path fill="#FAFAFA" fillRule="evenodd" d={BRAND_MARK_PATH} />
          </g>
        </>
      )}

      {variant === 'wrapped' && (
        <>
          <rect width="256" height="256" rx="56" fill="#F6F3EC" />
          <rect x="8" y="8" width="240" height="240" rx="48" stroke="#D9381E" strokeWidth="12" />
          <g transform="translate(128 128) scale(0.84) translate(-128 -128)">
            <path fill="#D9381E" fillRule="evenodd" d={BRAND_MARK_PATH} />
          </g>
        </>
      )}
    </svg>
  );
}
