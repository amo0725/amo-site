import type { GraphLayout } from "@/content/types";

/** Node positions for the integration map. Language-independent; keyed by node id. */

/** Landscape layout for tablets and desktops. */
export const wideLayout: GraphLayout = {
  viewBox: { width: 1000, height: 660 },
  positions: {
    quote: { x: 300, y: 310 },
    stripe: { x: 90, y: 260 },
    hubspot: { x: 270, y: 75 },
    netsuite: { x: 500, y: 120 },
    avalara: { x: 110, y: 500 },
    fedex: { x: 520, y: 540 },
    data: { x: 300, y: 610 },
    messaging: { x: 740, y: 230 },
    openai: { x: 640, y: 70 },
    whatsapp: { x: 905, y: 80 },
    line: { x: 945, y: 225 },
    email: { x: 905, y: 365 },
    n8n: { x: 770, y: 480 },
    facebook: { x: 945, y: 480 },
    sheets: { x: 915, y: 610 },
    shopee: { x: 720, y: 620 },
  },
};
