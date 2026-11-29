'use client';

import React from 'react';

// Galois Field GF(256) tables for QR Reed-Solomon polynomial math
const GF_EXP: number[] = new Array(512);
const GF_LOG: number[] = new Array(256);

(function initGF() {
  let val = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = val;
    GF_EXP[i + 255] = val;
    GF_LOG[val] = i;
    val <<= 1;
    if (val & 256) {
      val ^= 285; // 0x11D primitive polynomial
    }
  }
  GF_LOG[0] = 0;
})();

function gfMultiply(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return GF_EXP[GF_LOG[x] + GF_LOG[y]];
}

function getGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const nextPoly = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      nextPoly[j] ^= gfMultiply(poly[j], GF_EXP[i]);
      nextPoly[j + 1] ^= poly[j];
    }
    poly = nextPoly;
  }
  return poly;
}

function computeECCodewords(data: number[], ecCount: number): number[] {
  const genPoly = getGeneratorPoly(ecCount);
  const remainder = new Array(ecCount).fill(0);

  for (const byte of data) {
    const factor = byte ^ remainder[0];
    remainder.shift();
    remainder.push(0);
    if (factor !== 0) {
      for (let i = 0; i < ecCount; i++) {
        remainder[i] ^= gfMultiply(genPoly[i], factor);
      }
    }
  }
  return remainder;
}

interface VersionInfo {
  version: number;
  size: number;
  totalCodewords: number;
  dataCodewords: number;
  ecCodewords: number;
  alignmentPositions: number[];
}

const VERSIONS: VersionInfo[] = [
  { version: 1, size: 21, totalCodewords: 26, dataCodewords: 16, ecCodewords: 10, alignmentPositions: [] },
  { version: 2, size: 25, totalCodewords: 44, dataCodewords: 28, ecCodewords: 16, alignmentPositions: [6, 18] },
  { version: 3, size: 29, totalCodewords: 70, dataCodewords: 44, ecCodewords: 26, alignmentPositions: [6, 22] },
  { version: 4, size: 33, totalCodewords: 100, dataCodewords: 64, ecCodewords: 36, alignmentPositions: [6, 26] },
  { version: 5, size: 37, totalCodewords: 134, dataCodewords: 86, ecCodewords: 48, alignmentPositions: [6, 30] },
];

export function encodeQRCode(text: string): boolean[][] {
  const safeText = text || 'EG-USER';
  const bytes = Array.from(new TextEncoder().encode(safeText));

  // Select appropriate version
  const vInfo = VERSIONS.find((v) => v.dataCodewords >= bytes.length + 2) || VERSIONS[VERSIONS.length - 1];
  const truncatedBytes = bytes.slice(0, vInfo.dataCodewords - 2);

  const bits: number[] = [];
  function pushBits(val: number, len: number) {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  }

  // Byte mode (0100) + 8-bit character count + Payload
  pushBits(0b0100, 4);
  pushBits(truncatedBytes.length, 8);
  for (const b of truncatedBytes) {
    pushBits(b, 8);
  }

  // Terminator
  const maxBits = vInfo.dataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCodewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) {
      byte = (byte << 1) | bits[i + j];
    }
    dataCodewords.push(byte);
  }

  // Pad to required codeword length
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataCodewords.length < vInfo.dataCodewords) {
    dataCodewords.push(padBytes[padIdx % 2]);
    padIdx++;
  }

  // Compute EC codewords
  const ecCodewords = computeECCodewords(dataCodewords, vInfo.ecCodewords);
  const allCodewords = dataCodewords.concat(ecCodewords);

  const allBits: number[] = [];
  for (const cw of allCodewords) {
    for (let i = 7; i >= 0; i--) {
      allBits.push((cw >> i) & 1);
    }
  }

  // Matrix creation
  const size = vInfo.size;
  const matrix: (boolean | null)[][] = Array.from({ length: size }, () =>
    new Array(size).fill(null)
  );

  function setFinder(r: number, c: number) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          if (
            (dr >= 0 && dr <= 6 && (dc === 0 || dc === 6)) ||
            (dc >= 0 && dc <= 6 && (dr === 0 || dr === 6)) ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          ) {
            matrix[nr][nc] = true;
          } else {
            matrix[nr][nc] = false;
          }
        }
      }
    }
  }

  // 3 Finder patterns
  setFinder(0, 0);
  setFinder(0, size - 7);
  setFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const val = i % 2 === 0;
    if (matrix[6][i] === null) matrix[6][i] = val;
    if (matrix[i][6] === null) matrix[i][6] = val;
  }

  // Alignment patterns
  if (vInfo.alignmentPositions.length > 0) {
    const pos = vInfo.alignmentPositions;
    for (const r of pos) {
      for (const c of pos) {
        if (matrix[r][c] !== null) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const isBorder = Math.abs(dr) === 2 || Math.abs(dc) === 2;
            const isCenter = dr === 0 && dc === 0;
            matrix[r + dr][c + dc] = isBorder || isCenter;
          }
        }
      }
    }
  }

  // Dark module
  matrix[4 * vInfo.version + 9][8] = true;

  // Format info mask
  for (let i = 0; i < 9; i++) {
    if (matrix[8][i] === null) matrix[8][i] = false;
    if (matrix[i][8] === null) matrix[i][8] = false;
  }
  for (let i = size - 8; i < size; i++) {
    if (matrix[8][i] === null) matrix[8][i] = false;
    if (matrix[i][8] === null) matrix[i][8] = false;
  }

  // Zigzag module data placement
  let bitIdx = 0;
  let upward = true;

  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;

    const rows = upward
      ? Array.from({ length: size }, (_, i) => size - 1 - i)
      : Array.from({ length: size }, (_, i) => i);

    for (const row of rows) {
      for (const col of [right, right - 1]) {
        if (matrix[row][col] === null) {
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          const mask = (row + col) % 2 === 0;
          matrix[row][col] = (bit === 1) !== mask;
        }
      }
    }
    upward = !upward;
  }

  // Standard BCH Format Bits for EC Level M & Mask 0
  const formatBits = [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];
  const tlCoords: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
    [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8],
    [2, 8], [1, 8], [0, 8],
  ];

  for (let i = 0; i < 15; i++) {
    const [r, c] = tlCoords[i];
    matrix[r][c] = formatBits[i] === 1;
  }

  for (let i = 0; i < 7; i++) {
    matrix[size - 1 - i][8] = formatBits[i] === 1;
  }
  for (let i = 0; i < 8; i++) {
    matrix[8][size - 8 + i] = formatBits[7 + i] === 1;
  }

  return matrix as boolean[][];
}

export interface QRCodeSVGProps {
  value: string;
  size?: number;
  className?: string;
  fgColor?: string;
  bgColor?: string;
  includeMargin?: boolean;
}

export function QRCodeSVG({
  value,
  size = 110,
  className = '',
  fgColor = '#0f172a',
  bgColor = '#ffffff',
  includeMargin = true,
}: QRCodeSVGProps) {
  const matrix = React.useMemo(() => {
    try {
      return encodeQRCode(value);
    } catch {
      return encodeQRCode('EG-USER');
    }
  }, [value]);

  const n = matrix.length;
  const margin = includeMargin ? 2 : 0;
  const total = n + margin * 2;

  // Construct SVG rects path
  let path = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        path += `M${c + margin},${r + margin}h1v1h-1z `;
      }
    }
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      className={className}
      shapeRendering="crispEdges"
      aria-label={`QR Code for ${value}`}
    >
      <rect width={total} height={total} fill={bgColor} />
      <path d={path} fill={fgColor} />
    </svg>
  );
}

