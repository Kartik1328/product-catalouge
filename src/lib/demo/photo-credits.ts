/**
 * Credits for the sample product photos used in preview mode. All come from Wikimedia Commons
 * under free licences. Most require attribution, which the /credits page provides. The photos
 * were resized only.
 */
export type PhotoCredit = {
  product: string;
  file: string;
  title: string;
  author: string;
  license: string;
  licenseUrl: string | null;
  source: string;
};

const LICENSES: Record<string, string | null> = {
  "CC BY 2.0": "https://creativecommons.org/licenses/by/2.0/",
  "CC BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "Public domain": null,
};

const RAW: [
  file: string,
  product: string,
  title: string,
  author: string,
  license: string,
  source: string,
][] = [
  [
    "pressure-cooker",
    "Pressure cooker",
    "Pressure cooker - Contura Model - 3 litres",
    "Cantons-de-l'Est",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:Pressure_cooker_-_Hawkins,_Contura_Model_-_3_litres_-_4.jpg",
  ],
  [
    "tiffin",
    "Tiffin box",
    "Henkelmann hg",
    "Hannes Grobe",
    "CC BY 3.0",
    "https://commons.wikimedia.org/wiki/File:Henkelmann_hg.jpg",
  ],
  [
    "frying-pan",
    "Frying pan",
    "Frying pan with black handle",
    "Lcarsdata",
    "CC BY-SA 3.0",
    "https://commons.wikimedia.org/wiki/File:Frying_pan_with_black_handle.jpg",
  ],
  [
    "knife-set",
    "Knife set",
    "Global Knives",
    "StuffOfInterest (en.wikipedia)",
    "CC BY-SA 3.0",
    "https://commons.wikimedia.org/wiki/File:Global_Knives.jpg",
  ],
  [
    "water-bottle",
    "Water bottle",
    "Metal Water Bottles",
    "Amraepowell",
    "CC0",
    "https://commons.wikimedia.org/wiki/File:Metal_Water_Bottles.jpeg",
  ],
  [
    "mixer",
    "Mixer grinder",
    "A table-top mixer-grinder or mixie",
    "Vimkay",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:A_table-top_mixer-grinder_or_mixie.jpg",
  ],
  [
    "hammer",
    "Claw hammer",
    "Claw hammer",
    "Santeri Viinamäki",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:Magnum_25116_claw_hammer.jpg",
  ],
  [
    "drill",
    "Cordless drill",
    "Cordless Drill",
    "HomeSpot HQ",
    "CC BY 2.0",
    "https://commons.wikimedia.org/wiki/File:Cordless_Drill_(8559707469).jpg",
  ],
  [
    "screwdrivers",
    "Screwdriver set",
    "Precision Screwdriver Set 1",
    "oomlout",
    "CC BY-SA 2.0",
    "https://commons.wikimedia.org/wiki/File:Precision_Screwdriver_Set_1.jpg",
  ],
  [
    "tape",
    "Measuring tape",
    "Tape Measure",
    "多多123",
    "CC BY 4.0",
    "https://commons.wikimedia.org/wiki/File:B%26Q_Tape_Measure.jpg",
  ],
  [
    "wrench",
    "Adjustable wrenches",
    "2 adjustable wrenches - A2",
    "Fructibus",
    "CC0",
    "https://commons.wikimedia.org/wiki/File:2_adjustable_wrenches_-_A2.jpg",
  ],
  [
    "pliers",
    "Pliers",
    "Tool-pliers",
    "Evan-Amos",
    "Public domain",
    "https://commons.wikimedia.org/wiki/File:Tool-pliers.jpg",
  ],
  [
    "wire",
    "Wire reel",
    "Steel wire reel in Finland",
    "Antti Leppänen",
    "CC BY-SA 3.0",
    "https://commons.wikimedia.org/wiki/File:Steel_wire_reel_in_Finland.jpg",
  ],
  [
    "led-bulb",
    "LED bulb",
    "Led-lampa",
    "Zátonyi Sándor (ifj.) Fizped",
    "CC BY 3.0",
    "https://commons.wikimedia.org/wiki/File:Led-lampa.jpg",
  ],
  [
    "power-strip",
    "Extension board",
    "Power extension cord",
    "S101006",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:%E9%9B%BB%E6%BA%90%E5%BB%B6%E9%95%B7%E7%B7%9A.jpg",
  ],
  [
    "ceiling-fan",
    "Ceiling fan",
    "Fan 2024",
    "Muthukumaran Esakkiappan",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:Fan_2024.jpg",
  ],
  [
    "desk-lamp",
    "Table lamp",
    "Lamp with a lampshade illuminated by sunlight",
    "LoMit",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:Lamp_with_a_lampshade_illuminated_by_sunlight.jpg",
  ],
  [
    "iron",
    "Steam iron",
    "Dampfbügeleisen",
    "VSchagow",
    "CC BY-SA 4.0",
    "https://commons.wikimedia.org/wiki/File:2020093001_Dampfb%C3%BCgeleisen.jpg",
  ],
];

export const PHOTO_CREDITS: PhotoCredit[] = RAW.map(
  ([file, product, title, author, license, source]) => ({
    file: `/demo/products/${file}.jpg`,
    product,
    title,
    author,
    license,
    licenseUrl: LICENSES[license] ?? null,
    source,
  }),
);
