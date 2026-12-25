// The lines the product read from a client's bill of quantities (popis del), with the firm's price-list match for
// each. Example data; the descriptions stay in Slovenian because the document is. Step 1.2.4 will own the contract.

export type LineStatus = "matched" | "check" | "unmatched";

export type PriceMatch = { item: string; unitPrice: number };

export type ReadLine = {
  id: string;
  number: string;
  description: string;
  unit: string;
  quantity: number;
  /** The page of the source file the line was read from. */
  page: number;
  status: LineStatus;
  match: (PriceMatch & { confidence: number }) | null;
  alternatives: PriceMatch[];
};

export const REVIEW_PAGES = 3;

export const REVIEW_LINES: ReadLine[] = [
  {
    id: "l1",
    number: "1.1",
    description: "Odstranitev obstoječe strešne kritine (opečni strešnik) z odvozom na deponijo",
    unit: "m²",
    quantity: 142.5,
    page: 1,
    status: "matched",
    match: { item: "Rušenje strešne kritine", unitPrice: 9.8, confidence: 0.96 },
    alternatives: [],
  },
  {
    id: "l2",
    number: "1.2",
    description: "Odstranitev letev in kontra letev",
    unit: "m²",
    quantity: 142.5,
    page: 1,
    status: "matched",
    match: { item: "Odstranitev letvanja", unitPrice: 3.2, confidence: 0.92 },
    alternatives: [],
  },
  {
    id: "l3",
    number: "2.1",
    description: "Dobava in montaža paroprepustne folije",
    unit: "m²",
    quantity: 150,
    page: 2,
    status: "matched",
    match: { item: "Paroprepustna folija", unitPrice: 4.1, confidence: 0.88 },
    alternatives: [],
  },
  {
    id: "l4",
    number: "2.2",
    description: "Dobava in polaganje toplotne izolacije iz kamene volne, d = 20 cm, λ ≤ 0,035 W/mK",
    unit: "m²",
    quantity: 142.5,
    page: 2,
    status: "check",
    match: { item: "Kamena volna, 18 cm", unitPrice: 21.4, confidence: 0.54 },
    alternatives: [
      { item: "Kamena volna, 22 cm", unitPrice: 25.8 },
      { item: "Kamena volna, 18 cm", unitPrice: 21.4 },
    ],
  },
  {
    id: "l5",
    number: "2.3",
    description: "Letvanje: kontra letve 5/3 cm in letve 5/5 cm",
    unit: "m",
    quantity: 520,
    page: 2,
    status: "matched",
    match: { item: "Letvanje strehe", unitPrice: 2.9, confidence: 0.81 },
    alternatives: [],
  },
  {
    id: "l6",
    number: "3.1",
    description: "Dobava in polaganje betonske strešne kritine, antracit, s pritrditvijo",
    unit: "m²",
    quantity: 142.5,
    page: 3,
    status: "matched",
    match: { item: "Betonski strešnik", unitPrice: 28.6, confidence: 0.9 },
    alternatives: [],
  },
  {
    id: "l7",
    number: "3.2",
    description: "Slemenski in grebenski elementi z zaključki",
    unit: "m",
    quantity: 38,
    page: 3,
    status: "check",
    match: { item: "Slemenjak, komplet", unitPrice: 17.5, confidence: 0.61 },
    alternatives: [
      { item: "Slemenjak, komplet", unitPrice: 17.5 },
      { item: "Slemenska letev", unitPrice: 6.2 },
    ],
  },
  {
    id: "l8",
    number: "4.1",
    description: "Montaža snegolovov, enojni, RAL 7016",
    unit: "kos",
    quantity: 24,
    page: 3,
    status: "unmatched",
    match: null,
    alternatives: [],
  },
  {
    id: "l9",
    number: "4.2",
    description: "Dobava in montaža žlebov RŽ 125 iz pocinkane pločevine z barvnim premazom",
    unit: "m",
    quantity: 46,
    page: 3,
    status: "matched",
    match: { item: "Žleb RŽ 125", unitPrice: 14.9, confidence: 0.85 },
    alternatives: [],
  },
];

export const VAT_RATE = 0.22;
