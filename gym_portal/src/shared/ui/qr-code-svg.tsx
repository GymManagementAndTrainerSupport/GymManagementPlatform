import { encodeQrCode } from '@/shared/lib/qr-code';

/**
 * Crisp inline SVG QR code renderer with a 4-module quiet zone for reliable scanning.
 */
export function QrCodeSvg({
  value,
  label = 'Membership QR Code',
  size = 176,
}: {
  value: string;
  label?: string;
  size?: number;
}) {
  const matrix = encodeQrCode(value);
  const quiet = 4;
  const viewBoxSize = matrix.size + quiet * 2;

  const rects: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.modules[r][c]) {
        rects.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      shapeRendering="crispEdges"
      className="block rounded-sm bg-white"
    >
      <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
      <path d={rects.join('')} fill="#09090b" />
    </svg>
  );
}
