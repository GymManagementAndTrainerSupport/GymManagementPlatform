import { describe, expect, it } from 'vitest';
import { encodeQrCode } from '../qr-code';

describe('ISO/IEC 18004 QR code encoder', () => {
  it('generates valid versioned dimensions, finder patterns, timing tracks, and dark module', () => {
    const matrix = encodeQrCode(
      'GYMPASS|1|SGA-4821|memship-demo-1|mock-gym-a|1798210881|9a4f2c18c1d2'
    );

    expect(matrix.version).toBeGreaterThanOrEqual(3);
    expect(matrix.version).toBeLessThanOrEqual(6);
    expect(matrix.size).toBe(matrix.version * 4 + 17);
    expect(matrix.modules).toHaveLength(matrix.size);
    expect(matrix.modules[0]).toHaveLength(matrix.size);

    // Top-left finder corners (7x7 outer ring) & center 3x3 dark block
    expect(matrix.modules[0][0]).toBe(true);
    expect(matrix.modules[0][6]).toBe(true);
    expect(matrix.modules[6][0]).toBe(true);
    expect(matrix.modules[3][3]).toBe(true);
    expect(matrix.modules[1][1]).toBe(false);

    // Top-right and bottom-left finder centers
    expect(matrix.modules[3][matrix.size - 4]).toBe(true);
    expect(matrix.modules[matrix.size - 4][3]).toBe(true);

    // Separator spaces around top-left finder
    expect(matrix.modules[7][0]).toBe(false);
    expect(matrix.modules[0][7]).toBe(false);

    // Horizontal timing pattern alternating on row 6
    expect(matrix.modules[6][8]).toBe(true);
    expect(matrix.modules[6][9]).toBe(false);
    expect(matrix.modules[6][10]).toBe(true);

    // ISO dark module at (size - 8, 8)
    expect(matrix.modules[matrix.size - 8][8]).toBe(true);
  });

  it('produces identical matrices for identical payloads and throws cleanly above capacity', () => {
    const a = encodeQrCode('GYMPASS-TEST-123');
    const b = encodeQrCode('GYMPASS-TEST-123');
    expect(a.modules).toEqual(b.modules);

    expect(() => encodeQrCode('X'.repeat(120))).toThrowError(RangeError);
  });
});
