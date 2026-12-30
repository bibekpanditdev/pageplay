/** Pixel art as text: one character is one pixel, looked up in PALETTE. A dot is empty. */
export const PALETTE: Record<string, string> = {
  o: '#2b1b2e',
  a: '#ff9a3c',
  d: '#d9661f',
  w: '#ffe8c7',
  p: '#ff7a90',
  b: '#3b82f6',
  g: '#5ad1ff',
  n: '#3a4466',
  y: '#ffd23f',
  k: '#e09a1a',
  c: '#fff6cf',
  r: '#ff4d6d',
  l: '#ffffff',
};

/** Tabby the tab cat: head and body, facing right. The leg rows below complete each frame. */
const BODY = [
  '...oo.....oo....',
  '..oaao...oaao...',
  '..oapaoooapao...',
  '..oaadadadaao...',
  '.oaaaaaaaaaaao..',
  '.oaaaloaaaloao..',
  '.oaaaooaaaooao..',
  '.oaawwwwpwwwao..',
  '..oawwwwwwwao...',
  '..obbbbbbbbbo...',
];

export const SPRITES = {
  catIdle: [
    ...BODY,
    'oo.oaaaaaaaonnn.',
    'oaooadaadaaonggg',
    'oaaoaaaaaaao....',
    '.oooawwwwwao....',
    '...oaaoooaao....',
    '...oooo.oooo....',
  ],
  catRunA: [
    ...BODY,
    'oo.oaaaaaaaonnn.',
    'oaooadaadaaonggg',
    '.oaoaaaaaaao....',
    '..ooawwwwwaao...',
    '..oaaoo.ooaao...',
    '..ooo.....ooo...',
  ],
  catRunB: [
    ...BODY,
    '...oaaaaaaaonnn.',
    'oo.oadaadaaonggg',
    'oaaoaaaaaaao....',
    '.ooooawwwaoo....',
    '....oaaoaao.....',
    '....ooooooo.....',
  ],
  catJump: [
    ...BODY,
    '...oaaaaaaaonnn.',
    '...oadaadaaonggg',
    'oooaaaaaaaaao...',
    'oaaoawwwwwaaao..',
    'oo.oaao..oooo...',
    '...ooo..........',
  ],
  catWall: [
    ...BODY,
    '...oaaaaaaaaaao.',
    '.oooadaadaaaaao.',
    'oaaoaaaaaaaoooo.',
    'oaooawwwwwaaao..',
    'oo.oaaoooaaaao..',
    '...oooo.ooooo...',
  ],
  coin: ['..oooo..', '.oyyyyo.', 'oycyyyko', 'oycyyyko', 'oycyyyko', 'oyyyykko', '.okkkko.', '..oooo..'],
  heart: ['.oo.oo..', 'orroorro', 'orlrrrro', 'orrrrrro', '.orrrro.', '..orro..', '...oo...', '........'],
} satisfies Record<string, string[]>;

export type SpriteName = keyof typeof SPRITES;
