// Galerie Holm — demo data for the presentation (English).
// Photos: Unsplash (free licence), photographed contemporary abstract works.

export const ARTISTS = [
  { id: 'lund',    name: 'Marta Lund',     city: 'Bergen',     tech: 'Oil',         plan: 'Pro',  bio: 'Large abstract canvases built in layers — up to twenty per work.' },
  { id: 'veres',   name: 'Ostap Veres',    city: 'Lviv',       tech: 'Acrylic',     plan: 'Pro',  bio: 'Colour as an event: open planes, sharp edges, lots of light.' },
  { id: 'ek',      name: 'Nora Ek',        city: 'Malmö',      tech: 'Mixed media', plan: 'Pro',  bio: 'Sand, marble dust, acrylic. Surfaces you want to touch.' },
  { id: 'holub',   name: 'Taras Holub',    city: 'Kyiv',       tech: 'Oil',         plan: 'Free', bio: 'Monochrome series about silence. Works in white and grey.' },
  { id: 'richter', name: 'Sofia Richter',  city: 'Vienna',     tech: 'Acrylic',     plan: 'Pro',  bio: 'Geometry broken by the hand. Pastel, ochre, ultramarine.' },
  { id: 'kmeta',   name: 'Andrii Kmeta',   city: 'Uzhhorod',   tech: 'Oil',         plan: 'Free', bio: 'Landscapes reduced to nothing but the horizon.' },
  { id: 'brandt',  name: 'Elsa Brandt',    city: 'Hamburg',    tech: 'Watercolour', plan: 'Pro',  bio: 'A fast gesture, a large sheet, no corrections.' },
  { id: 'sokol',   name: 'Vira Sokoliuk',  city: 'Vinnytsia',  tech: 'Mixed media', plan: 'Pro',  bio: 'Collages of paint, paper and fabric — a diary in colour.' },
  { id: 'moroz',   name: 'Yulian Moroz',   city: 'Odesa',      tech: 'Acrylic',     plan: 'Free', bio: 'Sea, wind, blue. Paints outdoors, finishes in the studio.' },
  { id: 'aalto',   name: 'Lina Aalto',     city: 'Turku',      tech: 'Oil',         plan: 'Pro',  bio: 'Slow painting: one work a month, texture with a palette knife.' },
];

const A = Object.fromEntries(ARTISTS.map(a => [a.id, a]));

// [title, artistId, technique, w×h cm, price $, year, imgW, imgH]
const RAW = [
  ['February Carnival',   'veres',   'Acrylic',     '80 × 100',  1400, 2025, 825, 1100],
  ['Northern Water',      'lund',    'Oil',         '90 × 120',  2600, 2024, 825, 1100],
  ['Orange Pier',         'lund',    'Oil',         '120 × 80',  2900, 2025, 1100, 721],
  ['White Storm',         'holub',   'Oil',         '100 × 100', 1800, 2023, 1100, 1094],
  ['Quiet Harbour',       'lund',    'Oil',         '60 × 80',   1500, 2025, 825, 1100],
  ['Ash and Silver',      'aalto',   'Oil',         '70 × 90',   1200, 2024, 825, 1100],
  ['Map of Summer',       'veres',   'Acrylic',     '100 × 80',  1700, 2025, 1100, 870],
  ['Market Square',       'veres',   'Acrylic',     '140 × 90',  2300, 2024, 1100, 694],
  ['Light on the Wall',   'lund',    'Oil',         '110 × 85',  2100, 2025, 1100, 846],
  ['Trajectory',          'richter', 'Acrylic',     '60 × 80',    950, 2025, 825, 1100],
  ['Red Garden',          'lund',    'Mixed media', '70 × 90',   1600, 2024, 868, 1100],
  ['Night Facade',        'holub',   'Oil',         '60 × 80',    900, 2025, 828, 1100],
  ['Pink Fence',          'sokol',   'Mixed media', '80 × 100',  1300, 2025, 880, 1100],
  ['Scaffold Forest',     'sokol',   'Mixed media', '90 × 115',  1750, 2024, 865, 1100],
  ['April, 6:40',         'lund',    'Oil',         '100 × 100', 2400, 2025, 1100, 1100],
  ['Blue and Ochre',      'richter', 'Acrylic',     '80 × 110',  1450, 2024, 799, 1100],
  ['Two',                 'richter', 'Acrylic',     '110 × 80',  1900, 2025, 1100, 818],
  ['Four Suns',           'ek',      'Mixed media', '80 × 90',   1550, 2025, 952, 1100],
  ['Horizon I',           'kmeta',   'Oil',         '120 × 80',  1100, 2024, 1100, 750],
  ['Grey Window',         'aalto',   'Oil',         '60 × 80',   1350, 2023, 825, 1100],
  ['Horizon II',          'kmeta',   'Oil',         '120 × 80',  1100, 2025, 1100, 768],
  ['Letter to S.',        'brandt',  'Watercolour', '50 × 70',    600, 2025, 778, 1100],
  ['Traces',              'ek',      'Mixed media', '50 × 90',    800, 2024, 619, 1100],
  ['Fire on the Hill',    'lund',    'Oil',         '100 × 80',  1650, 2024, 1100, 888],
  ['South Wind',          'moroz',   'Acrylic',     '100 × 85',   980, 2025, 1100, 936],
  ['Jungle',              'brandt',  'Watercolour', '60 × 80',    700, 2024, 836, 1100],
  ['Salt Morning',        'moroz',   'Acrylic',     '120 × 80',  1250, 2025, 1100, 733],
  ['Waterfall',           'lund',    'Mixed media', '70 × 100',  1400, 2025, 785, 1100],
];

export const WORKS = RAW.map((r, i) => {
  const n = String(i + 1).padStart(2, '0');
  const [w, h] = r[3].split('×').map(s => parseInt(s, 10));
  const area = w * h;
  return {
    id: 'w' + n, n: i + 1, title: r[0], artist: A[r[1]], tech: r[2],
    size: r[3] + ' cm', wcm: w, hcm: h,
    sizeClass: area < 5000 ? 'S' : area < 9000 ? 'M' : 'L',
    price: r[4], year: r[5], ratio: r[6] / r[7],
    img: `../assets/w/w${n}.webp`,
    thumb: `../assets/w/t${n}.webp`,
  };
});

export const SPACES = {
  spotlit: '../assets/sp/sp1.webp', wall: '../assets/sp/sp2.webp', easel: '../assets/sp/sp3.webp',
  brushes: '../assets/sp/sp4.webp', studio: '../assets/sp/sp5.webp', table: '../assets/sp/sp6.webp',
  dark: '../assets/sp/sp7.webp', hall: '../assets/sp/sp8.webp',
};

export const HALLS = [
  ['00', 'Entrance',         'entry'],
  ['01', 'The brief',        'task'],
  ['02', 'Analysis',         'analysis'],
  ['03', 'Three visitors',   'visitors'],
  ['04', 'Artist account',   'artist'],
  ['05', 'Catalogue',        'catalog'],
  ['06', 'Framed work',      'work'],
  ['07', 'Curator panel',    'curator'],
  ['08', 'Platform revenue', 'revenue'],
  ['09', 'Mobile',           'mobile'],
  ['10', 'Stages',           'stages'],
  ['11', 'Terms',            'terms'],
  ['12', 'Investment',       'price'],
];

export const fmt = n => '$' + n.toLocaleString('en-US');
