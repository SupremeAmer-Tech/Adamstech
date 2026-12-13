// Words for the public pages. Kept in one place so they are easy to edit and check.

export type ServiceGroup = "maintenance" | "new_project" | "emergency";

export interface Service {
  title: string;
  text: string;
  group: ServiceGroup;
  /** The photo slot the admin fills in Admin > Site photos. */
  slot: string;
}

export const SERVICES: readonly Service[] = [
  {
    title: "Leak detection and repair",
    text: "Dripping taps, wet walls, burst or corroded pipes, and a water bill that keeps climbing.",
    group: "maintenance",
    slot: "service-leaks",
  },
  {
    title: "Blocked drains and toilets",
    text: "Slow sinks, blocked toilets, full soak-aways and sewer problems.",
    group: "maintenance",
    slot: "service-drains",
  },
  {
    title: "Tanks, pumps and boreholes",
    text: "Overhead and underground tank connections, float valves, booster pumps and borehole pipe-work.",
    group: "maintenance",
    slot: "service-tanks",
  },
  {
    title: "Water heaters",
    text: "Fitting and repairing electric and gas water heaters, including safe relief-valve connections.",
    group: "maintenance",
    slot: "service-heaters",
  },
  {
    title: "Bathrooms and kitchens",
    text: "Fitting or replacing toilets, showers, basins, sinks and taps.",
    group: "new_project",
    slot: "service-bathrooms",
  },
  {
    title: "New buildings and renovations",
    text: "Complete pipe-work from first fix to final fittings, for houses, estates and commercial buildings.",
    group: "new_project",
    slot: "service-buildings",
  },
  {
    title: "Estate and office upkeep",
    text: "Planned checks for estates, offices, schools, hotels and shops, so problems are found before tenants complain.",
    group: "maintenance",
    slot: "service-estates",
  },
  {
    title: "Emergency call-outs",
    text: "Burst pipes, flooding and sewage overflow. Emergency requests are shown first to our admin.",
    group: "emergency",
    slot: "service-emergency",
  },
];

export const STEPS = [
  { title: "Tell us what is wrong", text: "Choose the type of job, place a pin on the map and add photos if you can." },
  { title: "We assign a plumber", text: "Our admin picks the right person. You get a notification with their name and phone number." },
  { title: "Follow them to your door", text: "From the moment a plumber is assigned until the job ends, you can see where they are." },
  { title: "Approve the price", text: "You receive a quote in the app. Work starts when you accept it." },
  { title: "Pay and review", text: "Pay by bank transfer or online, then tell others how it went in a short chat." },
] as const;

export const SIGNS = [
  { sign: "A damp patch, stain or soft floor", meaning: "A hidden pipe may be leaking inside a wall or under the floor." },
  {
    sign: "A higher water bill, same use",
    meaning: "Turn every tap off and look at the meter. If it still moves, water is escaping somewhere.",
  },
  {
    sign: "Low pressure",
    meaning: "If one tap is weak, it is that tap or its pipe. If the whole house is weak, look at the pump, tank or main line.",
  },
  { sign: "The overhead tank overflows", meaning: "A faulty float valve is the usual cause, and it can soak ceilings and walls." },
  {
    sign: "The toilet keeps running",
    meaning: "A worn flapper valve is letting water leak into the bowl. Add food colouring to the cistern: colour in the bowl after 15 minutes confirms it.",
  },
  { sign: "Slow drains or bad smells", meaning: "A blockage is building up, or the soak-away is getting full." },
  {
    sign: "Cloudy, coloured or smelly water",
    meaning: "Stop drinking it. Borehole water or a dirty tank may need testing and cleaning.",
  },
] as const;

export const EMERGENCY_STEPS = [
  "Close the main water valve, or the valve of the fixture that is leaking. Turn it clockwise until it stops.",
  "Keep everyone away from sockets and wiring that water has reached. Switch off at the breaker only if you can do it safely.",
  "If it is a water heater, switch off its power or gas and its cold water supply. Never block the pressure relief valve.",
  "If you smell gas, leave the building and call your gas supplier. Do not switch anything on or off.",
] as const;

export const CARE_CALENDAR = [
  {
    when: "Every month",
    what: "Look under sinks, around toilet bases and along visible pipes for drips. Open and close each stopcock so it does not seize.",
  },
  {
    when: "Every 3 to 6 months",
    what: "Drain, scrub and refill the overhead tank. Check the lid seals and the float valve works.",
  },
  {
    when: "Every 6 months",
    what: "Have the borehole pump checked. Watch for low pressure, a pump that never stops, strange noise or discoloured water.",
  },
  {
    when: "Before and after the rains",
    what: "Clear compound drains and gutters. Check the borehole casing seal and the soak-away.",
  },
] as const;

export const FAQ = [
  {
    q: "How quickly will a plumber come?",
    a: "Emergency requests are shown first on our admin's list. We cannot promise a fixed time, because it depends on where our plumbers are and how far the job is. Once a plumber is assigned you can watch them travel to you. For a burst pipe, call us as well as placing the order.",
  },
  {
    q: "Do you work outside Abuja?",
    a: "Yes. We are based in Abuja and take jobs in any state in Nigeria, and outside Nigeria. Put the location in your order and we confirm the travel details with you.",
  },
  {
    q: "How do I know the price before work starts?",
    a: "After we understand the job, we send a quote in the app. Nothing starts until you accept it, and you can decline it.",
  },
  {
    q: "How can I pay?",
    a: "By bank transfer: send your reference or a photo of the receipt and we confirm it. You can also pay online by card.",
  },
  {
    q: "Can I order without signing in?",
    a: "You can send a quick order to us on WhatsApp without an account. To place a full order, follow your plumber or chat with our assistant, you sign in with Google.",
  },
  {
    q: "Can reviews be changed?",
    a: "No. Customers review a finished job, our team approves it before it appears, and nobody can edit or delete the words afterwards.",
  },
  {
    q: "What if something goes wrong after the job?",
    a: "Open the support chat from your order and tell us. Our admin sees your message and replies.",
  },
] as const;

/** What we stand for, shown in the About section of the Home page. */
export const HIGHLIGHTS: readonly { title: string; text: string }[] = [
  { title: "Excellence", text: "Every job is finished to a standard we are happy to put our name to." },
  { title: "Integrity and transparency", text: "You see the price and accept it before any work starts." },
  { title: "Professional workmanship", text: "Neat pipework, tested before we leave and explained to you." },
  { title: "Customer satisfaction", text: "We keep you updated, and you can review the job when it is done." },
  { title: "Quality materials", text: "Fittings and pipes chosen to last in Nigerian water and heat." },
];

/** The reasons to choose us, shown on the Home page. */
export const WHY_CHOOSE: readonly { title: string; text: string; icon: "star" | "shield" | "eye" | "tools" | "clock" | "heart" }[] = [
  { title: "Excellence", text: "We aim for the right result the first time, not a quick patch.", icon: "star" },
  { title: "Integrity and professionalism", text: "Honest advice, clear prices and a plumber who arrives as agreed.", icon: "shield" },
  { title: "Attention to detail", text: "Clean joints, straight runs, tidy finishes and no loose ends.", icon: "eye" },
  { title: "Quality workmanship", text: "Installations built properly, so they keep working for years.", icon: "tools" },
  { title: "Reliable service", text: "Emergency requests are put first, and you can follow your plumber on the map.", icon: "clock" },
  { title: "Customer focus", text: "You can message us, track your job and rate the work afterwards.", icon: "heart" },
];
