// Pure-TypeScript ISO/IEC 18004 Byte-mode QR code matrix generator (Versions 1–6, ECC Level M).
// Zero external runtime dependencies; safe for Server Components, client components, and Vitest.

export type QrMatrix = {
  version: number;
  size: number;
  /** Row-major boolean grid (`true` = dark module). */
  modules: boolean[][];
};

type VersionSpec = {
  version: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: number;
  remainderBits: number;
  alignmentCenters: number[];
};

// Error Correction Level M specifications (ISO/IEC 18004 Tables 7 & 9, Versions 1–6).
const VERSION_SPECS: VersionSpec[] = [
  {
    version: 1,
    dataCodewords: 16,
    ecPerBlock: 10,
    blocks: 1,
    remainderBits: 0,
    alignmentCenters: [],
  },
  {
    version: 2,
    dataCodewords: 28,
    ecPerBlock: 16,
    blocks: 1,
    remainderBits: 7,
    alignmentCenters: [6, 18],
  },
  {
    version: 3,
    dataCodewords: 44,
    ecPerBlock: 26,
    blocks: 1,
    remainderBits: 7,
    alignmentCenters: [6, 22],
  },
  {
    version: 4,
    dataCodewords: 64,
    ecPerBlock: 18,
    blocks: 2,
    remainderBits: 7,
    alignmentCenters: [6, 26],
  },
  {
    version: 5,
    dataCodewords: 86,
    ecPerBlock: 24,
    blocks: 2,
    remainderBits: 7,
    alignmentCenters: [6, 30],
  },
  {
    version: 6,
    dataCodewords: 108,
    ecPerBlock: 16,
    blocks: 4,
    remainderBits: 7,
    alignmentCenters: [6, 34],
  },
];

// Precomputed 15-bit BCH format strings for ECC Level M (`00`) + masks `0..7` XOR `0x5412`.
const FORMAT_BITS_M = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];

function gfMultiply(x: number, y: number): number {
  let a = x;
  let b = y;
  let r = 0;
  while (b > 0) {
    if (b & 1) r ^= a;
    a <<= 1;
    if (a & 0x100) a ^= 0x11d;
    b >>= 1;
  }
  return r;
}

function reedSolomonGenerator(degree: number): number[] {
  let poly = [1];
  let root = 1;
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMultiply(poly[j], root);
    }
    poly = next;
    root = gfMultiply(root, 2);
  }
  return poly;
}

function computeEcCodewords(data: number[], ecCount: number): number[] {
  const gen = reedSolomonGenerator(ecCount);
  const res = new Array<number>(ecCount).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    for (let i = 0; i < ecCount; i++) {
      res[i] ^= gfMultiply(gen[i + 1], factor);
    }
  }
  return res;
}

function selectVersion(byteLength: number): VersionSpec {
  // Byte mode overhead: 4-bit mode (`0100`) + 8-bit char count (versions 1..9) + 4-bit terminator = 16 bits (2 bytes).
  const spec = VERSION_SPECS.find((entry) => byteLength + 2 <= entry.dataCodewords);
  if (!spec) {
    throw new RangeError(
      `QR payload exceeds Version 6 ECC-M capacity (${byteLength} bytes > 106 bytes).`
    );
  }
  return spec;
}

function encodeDataBitStream(bytes: Uint8Array, spec: VersionSpec): number[] {
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const capacityBits = spec.dataCodewords * 8;
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) bits.push(0);

  const padBytes = [0xec, 0x11];
  let padIndex = 0;
  while (bits.length < capacityBits) {
    pushBits(padBytes[padIndex % 2], 8);
    padIndex++;
  }

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let b = 0; b < 8; b++) cw = (cw << 1) | bits[i + b];
    codewords.push(cw);
  }
  return codewords;
}

function buildFinalBitStream(dataCodewords: number[], spec: VersionSpec): number[] {
  const blockSize = spec.dataCodewords / spec.blocks;
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];

  for (let b = 0; b < spec.blocks; b++) {
    const block = dataCodewords.slice(b * blockSize, (b + 1) * blockSize);
    dataBlocks.push(block);
    ecBlocks.push(computeEcCodewords(block, spec.ecPerBlock));
  }

  const interleaved: number[] = [];
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) interleaved.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (let b = 0; b < spec.blocks; b++) interleaved.push(ecBlocks[b][i]);
  }

  const bits: number[] = [];
  for (const cw of interleaved) {
    for (let bit = 7; bit >= 0; bit--) bits.push((cw >>> bit) & 1);
  }
  for (let r = 0; r < spec.remainderBits; r++) bits.push(0);
  return bits;
}

function createMatrix(size: number) {
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFunctionModule = (row: number, col: number, dark: boolean) => {
    modules[row][col] = dark;
    reserved[row][col] = true;
  };
  return { modules, reserved, setFunctionModule };
}

function drawFinderPattern(
  setFn: (r: number, c: number, d: boolean) => void,
  topRow: number,
  leftCol: number,
  size: number
) {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = topRow + dr;
      const c = leftCol + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const dist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
      const dark = dist !== 2 && dist !== 4;
      setFn(r, c, dark);
    }
  }
}

function drawAlignmentPattern(
  setFn: (r: number, c: number, d: boolean) => void,
  centerRow: number,
  centerCol: number
) {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      setFn(centerRow + dr, centerCol + dc, dist !== 1);
    }
  }
}

function drawFormatBits(
  setFn: (r: number, c: number, d: boolean) => void,
  maskIndex: number,
  size: number
) {
  const bits = FORMAT_BITS_M[maskIndex];
  for (let i = 0; i < 15; i++) {
    const dark = ((bits >>> i) & 1) === 1;
    // Copy 1: around top-left finder
    if (i < 6) setFn(i, 8, dark);
    else if (i < 8) setFn(i + 1, 8, dark);
    else setFn(8, 14 - i, dark);

    // Copy 2: bottom-left & top-right
    if (i < 8) setFn(8, size - 1 - i, dark);
    else setFn(size - 15 + i, 8, dark);
  }
}

function maskCondition(maskIndex: number, r: number, c: number): boolean {
  switch (maskIndex) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // Rule 1: 5+ same-color modules in row/col
  const checkRun = (isRow: boolean) => {
    for (let i = 0; i < size; i++) {
      let runColor = false;
      let runLen = 0;
      for (let j = 0; j < size; j++) {
        const cell = isRow ? modules[i][j] : modules[j][i];
        if (j === 0 || cell !== runColor) {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = cell;
          runLen = 1;
        } else {
          runLen++;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
  };
  checkRun(true);
  checkRun(false);

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // Rule 4: dark module balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount++;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  penalty += k * 10;

  return penalty;
}

/**
 * Encodes a UTF-8 string into a scannable ISO/IEC 18004 QR Code matrix (ECC Level M).
 */
export function encodeQrCode(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text);
  const spec = selectVersion(bytes.length);
  const size = spec.version * 4 + 17;
  const codewords = encodeDataBitStream(bytes, spec);
  const bitStream = buildFinalBitStream(codewords, spec);

  const { modules, reserved, setFunctionModule } = createMatrix(size);

  // Finder patterns + separators
  drawFinderPattern(setFunctionModule, 0, 0, size);
  drawFinderPattern(setFunctionModule, 0, size - 7, size);
  drawFinderPattern(setFunctionModule, size - 7, 0, size);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunctionModule(6, i, i % 2 === 0);
    setFunctionModule(i, 6, i % 2 === 0);
  }

  // Alignment patterns (V2..V6 single inner alignment pattern)
  for (const r of spec.alignmentCenters) {
    for (const c of spec.alignmentCenters) {
      if (!reserved[r][c]) drawAlignmentPattern(setFunctionModule, r, c);
    }
  }

  // Dark module & reserve format bit cells
  setFunctionModule(size - 8, 8, true);
  drawFormatBits(setFunctionModule, 0, size);

  // Zig-zag data placement
  let bitIdx = 0;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5; // Skip vertical timing column
    const upward = ((rightCol + 1) & 2) === 0;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const col = rightCol - offset;
        if (!reserved[row][col]) {
          modules[row][col] = bitIdx < bitStream.length ? bitStream[bitIdx] === 1 : false;
          bitIdx++;
        }
      }
    }
  }

  // Evaluate 8 data masks and keep lowest penalty
  let bestMask = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? val : maskCondition(mask, r, c) ? !val : val))
    );
    const applyFmt = (r: number, c: number, d: boolean) => {
      candidate[r][c] = d;
    };
    drawFormatBits(applyFmt, mask, size);
    const score = penaltyScore(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestMask = mask;
    }
  }

  const finalModules = modules.map((row, r) =>
    row.map((val, c) => (reserved[r][c] ? val : maskCondition(bestMask, r, c) ? !val : val))
  );
  drawFormatBits(
    (r, c, d) => {
      finalModules[r][c] = d;
    },
    bestMask,
    size
  );

  return {
    version: spec.version,
    size,
    modules: finalModules,
  };
}
