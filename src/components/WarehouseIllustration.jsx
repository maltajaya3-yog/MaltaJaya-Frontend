// Ilustrasi isometrik gudang Maltajaya (rak stok, palet, patung) untuk halaman login.
// Digambar dengan SVG inline agar lolos CSP (tanpa gambar eksternal).

const S = 22; // ukuran satu unit grid dalam piksel
const OX = 300; // titik asal di layar
const OY = 150;
const C = Math.cos(Math.PI / 6);

function iso(x, y, z = 0) {
  return [OX + (x - y) * C * S, OY + (x + y) * 0.5 * S - z * S];
}

function pts(list) {
  return list.map(([x, y, z]) => iso(x, y, z).join(',')).join(' ');
}

const PALETTE = {
  carton: ['#f1d3a6', '#d9a86c', '#bf8b52'],
  cartonLight: ['#f7e6c8', '#e6c08e', '#cf9e66'],
  navy: ['#3f64c4', '#223f8f', '#1b2d5e'],
  wood: ['#e8b77a', '#c98f4f', '#a8743d'],
  floor: ['#dce6f8', '#bfd0f1', '#93afe5'],
  stone: ['#f6efe4', '#e2d5c1', '#cbbca5'],
};

// Balok isometrik: hanya tiga sisi yang terlihat (atas, kiri-depan, kanan-depan).
function Box({ x, y, z = 0, w, d, h, colors, tape = false }) {
  const [top, left, right] = colors;
  return (
    <g>
      <polygon points={pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={left} />
      <polygon points={pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]])} fill={right} />
      <polygon points={pts([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]])} fill={top} />
      {tape && (
        <>
          <polygon
            points={pts([[x + w * 0.42, y, z + h], [x + w * 0.58, y, z + h], [x + w * 0.58, y + d, z + h], [x + w * 0.42, y + d, z + h]])}
            fill="#fff"
            opacity="0.55"
          />
          <polygon
            points={pts([[x + w * 0.42, y + d, z + h], [x + w * 0.58, y + d, z + h], [x + w * 0.58, y + d, z + h * 0.55], [x + w * 0.42, y + d, z + h * 0.55]])}
            fill="#fff"
            opacity="0.35"
          />
        </>
      )}
    </g>
  );
}

function Shelf({ x, y, w, d, levels, height }) {
  const post = 0.22;
  const levelZ = levels.map((_, i) => i * (height / levels.length));
  return (
    <g>
      {/* tiang belakang */}
      <Box x={x} y={y} w={post} d={post} h={height} colors={PALETTE.navy} />
      <Box x={x + w - post} y={y} w={post} d={post} h={height} colors={PALETTE.navy} />
      {levels.map((boxes, i) => (
        <g key={i}>
          <Box x={x} y={y} z={levelZ[i] + 0.3} w={w} d={d} h={0.22} colors={PALETTE.navy} />
          {boxes.map((b, j) => (
            <Box key={j} {...b} y={y + 0.2} z={levelZ[i] + 0.52} colors={b.colors || PALETTE.carton} tape />
          ))}
        </g>
      ))}
      {/* tiang depan */}
      <Box x={x} y={y + d - post} w={post} d={post} h={height} colors={PALETTE.navy} />
      <Box x={x + w - post} y={y + d - post} w={post} d={post} h={height} colors={PALETTE.navy} />
    </g>
  );
}

function Pallet({ x, y, w, d }) {
  return (
    <g>
      <Box x={x} y={y} w={w} d={d} h={0.18} colors={PALETTE.wood} />
      <Box x={x} y={y + d - 0.3} w={w} d={0.3} h={0.38} colors={PALETTE.wood} />
      <Box x={x + w - 0.3} y={y} w={0.3} d={d} h={0.38} colors={PALETTE.wood} />
      <Box x={x} y={y} z={0.38} w={w} d={d} h={0.12} colors={PALETTE.wood} />
    </g>
  );
}

// Patung berdiri di atas alas (siluet sederhana).
function Statue({ x, y, z }) {
  const [bx, by] = iso(x, y, z);
  return (
    <g transform={`translate(${bx} ${by})`}>
      <path d="M-11 0 C-12 -20 -9 -40 -7 -52 C-5 -60 5 -60 7 -52 C9 -40 12 -20 11 0 Z" fill={PALETTE.stone[1]} />
      <path d="M0 0 L0 -56 C5 -58 7 -54 7 -52 C9 -40 12 -20 11 0 Z" fill={PALETTE.stone[2]} />
      <path d="M-6 -36 C-2 -32 2 -32 6 -36 L5 -30 C1 -27 -1 -27 -5 -30 Z" fill={PALETTE.stone[2]} opacity="0.8" />
      <circle cx="0" cy="-64" r="7" fill={PALETTE.stone[0]} />
      <path d="M-8 -64 C-8 -74 8 -74 8 -64 C8 -58 6 -54 4 -52 L-4 -52 C-6 -54 -8 -58 -8 -64 Z" fill={PALETTE.stone[1]} opacity="0.9" />
      <circle cx="0" cy="-63" r="5" fill={PALETTE.stone[0]} />
    </g>
  );
}

function Cross({ x, y, z }) {
  const [bx, by] = iso(x, y, z);
  return (
    <g transform={`translate(${bx} ${by})`}>
      <rect x="-3" y="-58" width="6" height="58" rx="1" fill={PALETTE.wood[1]} />
      <rect x="0" y="-58" width="3" height="58" fill={PALETTE.wood[2]} />
      <rect x="-15" y="-46" width="30" height="6" rx="1" fill={PALETTE.wood[1]} />
      <rect x="-15" y="-43" width="30" height="3" fill={PALETTE.wood[2]} />
    </g>
  );
}

// Pekerja sederhana mendorong troli.
function Worker({ x, y }) {
  const [bx, by] = iso(x, y, 0);
  return (
    <g transform={`translate(${bx} ${by})`}>
      <ellipse cx="0" cy="2" rx="14" ry="5" fill="#1b2d5e" opacity="0.12" />
      <rect x="-6" y="-26" width="5" height="26" rx="2" fill="#1d3474" />
      <rect x="1" y="-26" width="5" height="26" rx="2" fill="#223f8f" />
      <path d="M-9 -50 C-9 -56 9 -56 9 -50 L8 -24 L-8 -24 Z" fill="#e8763a" />
      <path d="M0 -55 C6 -55 9 -54 9 -50 L8 -24 L0 -24 Z" fill="#c85f2a" />
      <path d="M8 -48 L20 -38 L18 -35 L6 -43 Z" fill="#c85f2a" />
      <circle cx="0" cy="-62" r="7" fill="#f2c9a0" />
      <path d="M-8 -63 C-8 -72 8 -72 8 -63 L10 -62 L-10 -62 Z" fill="#f5b400" />
    </g>
  );
}

export default function WarehouseIllustration({ className }) {
  const shelfBoxes = [
    [
      { x: 1.3, w: 1.6, d: 1.6, h: 1.3 },
      { x: 3.1, w: 1.6, d: 1.6, h: 1.3 },
      { x: 4.9, w: 1.6, d: 1.6, h: 1.0, colors: PALETTE.cartonLight },
      { x: 6.7, w: 1.6, d: 1.6, h: 1.3 },
    ],
    [
      { x: 1.3, w: 1.6, d: 1.6, h: 1.0, colors: PALETTE.cartonLight },
      { x: 3.1, w: 1.6, d: 1.6, h: 1.3 },
      { x: 6.7, w: 1.6, d: 1.6, h: 1.3 },
    ],
    [
      { x: 1.3, w: 1.6, d: 1.6, h: 1.3 },
      { x: 3.1, w: 1.6, d: 1.6, h: 1.0, colors: PALETTE.cartonLight },
      { x: 4.9, w: 1.6, d: 1.6, h: 1.3 },
    ],
  ];

  return (
    <svg viewBox="40 20 520 440" className={className} role="img" aria-label="Ilustrasi gudang stok patung Maltajaya">
      {/* lantai */}
      <Box x={-0.5} y={-0.5} w={13} d={11} h={0.35} colors={PALETTE.floor} />

      <Shelf x={0.5} y={0.5} w={8.2} d={2} levels={shelfBoxes} height={8.4} />

      {/* rak kedua di samping */}
      <Shelf
        x={9.3}
        y={0.5}
        w={2.8}
        d={2}
        levels={[
          [{ x: 9.6, w: 2.2, d: 1.6, h: 1.2, colors: PALETTE.cartonLight }],
          [{ x: 9.6, w: 2.2, d: 1.6, h: 1.3 }],
          [],
        ]}
        height={8.4}
      />

      {/* alas patung */}
      <Box x={1.5} y={5.2} z={0.35} w={1.8} d={1.8} h={1.1} colors={PALETTE.navy} />
      <Statue x={2.4} y={6.1} z={1.45} />

      {/* palet dengan kardus */}
      <g>
        <Pallet x={6.4} y={4.6} w={3.2} d={2.6} />
        <Box x={6.6} y={4.8} z={0.5} w={1.4} d={1.1} h={1.1} colors={PALETTE.carton} tape />
        <Box x={8.1} y={4.8} z={0.5} w={1.3} d={1.1} h={1.1} colors={PALETTE.cartonLight} tape />
        <Box x={6.6} y={6.0} z={0.5} w={1.4} d={1.0} h={1.1} colors={PALETTE.cartonLight} tape />
        <Box x={8.1} y={6.0} z={0.5} w={1.3} d={1.0} h={1.1} colors={PALETTE.carton} tape />
        <Box x={6.9} y={5.1} z={1.6} w={2.2} d={1.6} h={1.0} colors={PALETTE.carton} tape />
      </g>

      {/* peti salib */}
      <Box x={10.2} y={5.6} z={0.35} w={1.5} d={1.3} h={0.8} colors={PALETTE.wood} />
      <Cross x={11} y={6.2} z={1.15} />

      {/* tumpukan kardus kiri depan */}
      <Box x={0.2} y={7.6} z={0.35} w={1.5} d={1.5} h={1.2} colors={PALETTE.carton} tape />
      <Box x={0.2} y={9.2} z={0.35} w={1.5} d={1.1} h={1.0} colors={PALETTE.cartonLight} tape />
      <Box x={0.35} y={7.8} z={1.55} w={1.2} d={1.2} h={0.9} colors={PALETTE.cartonLight} tape />

      <Worker x={4.2} y={9.6} />

      {/* kardus kecil di lantai */}
      <Box x={8.6} y={8.2} z={0.35} w={1.0} d={1.0} h={0.8} colors={PALETTE.carton} tape />
      <Box x={9.8} y={8.4} z={0.35} w={0.8} d={0.8} h={0.6} colors={PALETTE.cartonLight} tape />
    </svg>
  );
}
