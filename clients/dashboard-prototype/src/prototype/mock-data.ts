// The people and the inbox of the prototype: all of it made up (docs/prototypes.md).

export type NotificationEvent = "reviewReady" | "quoteAnswered" | "priceListChanged" | "hoursReminder";
export type NotificationChannelChoice = { app: boolean; email: boolean };

export const prototypeUser = {
  // The person who is signed in is the site lead of the demo's firm (mocks/scenario.ts): the same Luka Kranjc whose hours,
  // tasks and messages the pages show.
  tenant: "kranjc",
  company: "Kranjc Gradnje d.o.o.",
  profile: {
    id: "u-luka",
    userName: "luka",
    email: "luka@example.com",
    firstName: "Luka",
    lastName: "Kranjc",
    phoneNumber: "+386 41 000 201",
    isActive: true,
    emailConfirmed: true,
    twoFactorEnabled: false,
    imageUrl: null as string | null,
    locale: null as string | null,
  },
  notificationPreferences: {
    reviewReady: { app: true, email: true },
    quoteAnswered: { app: true, email: true },
    priceListChanged: { app: true, email: false },
    hoursReminder: { app: false, email: false },
  } satisfies Record<NotificationEvent, NotificationChannelChoice>,
};

export type MockNotification = {
  id: string;
  type: string;
  title: { en: string; sl: string };
  body: { en: string; sl: string };
  link: string | null;
  source: string;
  readAtUtc: string | null;
  createdAtUtc: string;
};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export function seedNotifications(): MockNotification[] {
  return [
    {
      id: "n-1",
      type: "review.ready",
      title: { en: "Your bill of quantities is checked", sl: "Predračun je pregledan" },
      body: {
        en: "3 of 9 lines need a look before you can make the quote.",
        sl: "3 od 9 postavk potrebuje pogled, preden izdelate ponudbo.",
      },
      link: "/quotes/projects/zupan-streha/review",
      source: "construction",
      readAtUtc: null,
      createdAtUtc: minutesAgo(12),
    },
    {
      id: "n-2",
      type: "quote.accepted",
      title: { en: "Quote accepted: Furnace, Pekarna Krušnik", sl: "Ponudba sprejeta: Peč, Pekarna Krušnik" },
      body: { en: "The client accepted the quote.", sl: "Naročnik je sprejel ponudbo." },
      link: "/construction/sites/krusnik-pekarna",
      source: "construction",
      readAtUtc: null,
      createdAtUtc: minutesAgo(190),
    },
    {
      id: "n-3",
      type: "prices.changed",
      title: { en: "Two prices in your price list changed", sl: "Dve ceni v vašem ceniku sta se spremenili" },
      body: { en: "Tile adhesive and screed are dearer than last month.", sl: "Lepilo za ploščice in estrih sta dražja kot prejšnji mesec." },
      link: "/quotes/prices",
      source: "construction",
      readAtUtc: minutesAgo(60 * 20),
      createdAtUtc: minutesAgo(60 * 26),
    },
    {
      id: "n-4",
      type: "hours.reminder",
      title: { en: "Hours for last week are missing", sl: "Ure za pretekli teden manjkajo" },
      body: { en: "Two days have no hours yet.", sl: "Dva dneva še nimata vnesenih ur." },
      link: "/hrm/hours",
      source: "construction",
      readAtUtc: minutesAgo(60 * 70),
      createdAtUtc: minutesAgo(60 * 72),
    },
  ];
}
