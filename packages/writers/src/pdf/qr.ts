// QR codes for the month pages: a module matrix from the free qrcode package (MIT). Deterministic for a given URL.
import QRCode from 'qrcode';

export function qrMatrix(url: string): boolean[][] {
  const q = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const n = q.modules.size;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => Boolean(q.modules.get(r, c))));
}
