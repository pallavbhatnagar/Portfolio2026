/* =========================================================
   Your project cards, in one place.
   The project cards on the Home page and the Works page, and the chat's
   project cards, are built from this list. Each project's case study is its
   own page: works/<slug>.html (edit its content there).
   Numbers and text are SAMPLE DATA: replace with your real work.

   To add a project:
   1. Copy a case study page in works/ (for example works/wealthbasket.html), name
      it after the new slug and replace its content.
   2. Put its images in assets/projects/<slug>/images/.
   3. Copy one { ... } block below and update it.
   The order of this list is the Works page order.

   Fields
   - slug       the page's name: works/<slug>.html, shown at /works/<slug>
   - name, category, year
   - kind       "Case study" or "Exploration" (the Works filter uses this)
   - tint       mint | lilac | rose | sky | sand (the card's colour)
   - locked     true = the card asks for the case-study password first
   - thumbnail  the card image; thumbAlt describes it
   - video      optional: a short silent clip that plays on the card in place
                of the image (the thumbnail shows until it starts, and stays
                with motion reduced or in Calm)
   - home       optional: show on the Home page (order 1-4, short: the one
                line on the Home tile, image and imageAlt: the
                Home tile's picture if different from the thumbnail; video: a
                silent looping clip on the Home tile, with image as its
                poster; text,
                two metrics)
   - works      the Works page card (text, and two lines under it)
   ========================================================= */
window.CASE_STUDIES = [
  {
    // Case study: works/wave.html
    slug: "wave",
    name: "Wave 2.0",
    kind: "Case study",
    category: "Fintech",
    year: "2021",
    tint: "sand",
    locked: false,
    thumbnail: "/assets/projects/wave/images/thumbnail.webp",
    thumbAlt: "Wave 2.0 trading screen on a phone",
    home: {
      order: 1,
      image: "/assets/projects/wave/images/screens-poster.webp",
      video: "/assets/videos/projects/work1.mp4",
      imageAlt: "Wave 2.0 trading screens: a box order, a price alert and stock pages",
      short: "A white-label trading app for many broker brands.",
      hook: "How do you give dozens of brokers their own trading app, without building dozens of apps?",
      text: "I designed a single white-label system that feels native under every brand.",
      metrics: [
        ["Branded broker apps launched", "25+"],
        ["Trades placed every day", "4M"],
      ],
    },
    works: {
      text: "A white-label trading app that lets brokers launch their own branded app. I designed core trading journeys, from curated watchlists to trading straight from the list.",
      meta: ["Product designer", "11 months · team of 13"],
    },
  },
  {
    // Case study: works/wealthbasket.html (Paytm Money)
    slug: "wealthbasket",
    name: "WealthBasket",
    kind: "Case study",
    category: "Fintech",
    year: "2021",
    tint: "mint",
    locked: false,
    thumbnail: "/assets/projects/wealthbasket/images/thumbnail.webp",
    thumbAlt: "WealthBasket on Paytm Money: a phone showing curated WealthBaskets beside a Paytm card",
    home: {
      order: 2,
      image: "/assets/projects/wealthbasket/images/sip-01.webp",
      imageAlt: "WealthBasket screens: portfolio summary, my WealthBaskets and starting a SIP",
      short: "Expert-built portfolios for investors on Paytm Money.",
      hook: "Would you put money into stocks you didn't pick?",
      text: "So the app earns trust first: it shows performance, then asks for money.",
      metrics: [
        ["Screens designed", "30+"],
        ["Platforms: iOS, Android and web", "3"],
      ],
    },
    works: {
      text: "WealthBasket lets anyone on Paytm Money invest in expert-built portfolios of stocks and ETFs. I helped scope it with the client and designed the core journeys, from a guided first run to a monthly SIP.",
      meta: ["Product designer", "About 12 months · agency team, for Paytm Money"],
    },
  },
  {
    // Case study: works/atlasdesignsystem.html (locked: full page in portfolio-auth/locked-pages)
    slug: "atlasdesignsystem",
    name: "Atlas Design System",
    kind: "Case study",
    category: "Design systems",
    year: "2025",
    tint: "lilac",
    locked: true,
    thumbnail: "/assets/projects/atlasdesignsystem/images/thumbnail.jpg",
    thumbAlt: "Atlas design system: colour tokens, buttons, toggles and form fields",
    home: {
      order: 3,
      image: "/assets/projects/atlasdesignsystem/images/cover.webp",
      imageAlt: "Atlas Design System: colour scale, buttons, toggles and form fields",
      short: "One design system for every product on a supply chain platform.",
      hook: "Four products had 23 button styles between them. Could they share one system?",
      text: "So I built Atlas, from tokens to AI components, and set the rules that keep Figma and code in step.",
      metrics: [
        ["Products built on one system", "4"],
        ["New screens built from Atlas components", "~90%"],
      ],
    },
    works: {
      text: "A design system I created and own for a supply chain risk platform: tokens, components, AI chat patterns and the governance that keeps Figma and Storybook matched.",
      meta: ["Design system designer", "Supply chain platform, with front-end engineering and product teams"],
    },
  },
  {
    // Case study: works/supplychainmap.html (locked: full page in portfolio-auth/locked-pages)
    // PLACEHOLDER content from the project notes: check every line.
    slug: "supplychainmap",
    name: "Supply Chain Visibility Map",
    kind: "Case study",
    category: "Enterprise SaaS",
    year: "2025",
    tint: "rose",
    locked: true,
    thumbnail: "/assets/projects/supplychainmap/images/thumbnail.jpg",
    thumbAlt: "Supply chain map: a network of suppliers with risk colours and a detail panel",
    home: {
      order: 4,
      image: "/assets/projects/supplychainmap/images/cover.webp",
      imageAlt: "Supply chain map: a network of suppliers across tiers with a details panel",
      short: "Trace a disruption across tiers and act on the risk.",
      hook: "When one supplier stumbles, who else falls with it?",
      text: "The map makes that ripple visible, so teams can trace the risk instead of guessing.",
      metrics: [
        ["Views on one map: suppliers, materials, locations", "3"],
        ["Analytical lenses: compliance and geography", "2"],
      ],
    },
    works: {
      text: "An interactive map of a supplier network across tiers, so teams can trace how a disruption spreads, judge the risk and move straight to recommended actions.",
      meta: ["UX designer", "Enterprise SaaS, supply chain risk"],
    },
  },
  {
    // Case study: works/ainamenormalization.html (page-only styles in css/ainn.css, js/ainn.js)
    slug: "ainamenormalization",
    name: "AI Name Normalization",
    kind: "Case study",
    category: "Enterprise SaaS",
    year: "2026",
    tint: "sky",
    locked: false,
    thumbnail: "/assets/projects/ainamenormalization/images/thumbnail.jpg",
    thumbAlt:
      "A supplier record, Bosch Automotive Parts, with three candidate companies below it, each showing which fields match",
    works: {
      text: "Two connected consoles for a data operations team: leads take in, assign and approve work, and analysts see every candidate match and its evidence on one screen. Five tools became one flow.",
      meta: ["UX designer", "Enterprise SaaS, AI with people in the loop"],
    },
  },
  {
    // Case study: works/askresilinc.html (page-only styles in css/ai-research.css)
    slug: "askresilinc",
    name: "Humanizing In-House AI",
    kind: "Exploration",
    category: "AI research",
    year: "2026",
    tint: "lilac",
    locked: false,
    thumbnail: "/assets/projects/askresilinc/images/thumbnail.jpg",
    thumbAlt: "An AI assistant answering the same question two ways: padded and robotic, then short and direct",
    works: {
      text: "Research on making an in-house AI assistant talk like a sharp colleague: plain, direct and honest, without letting a friendlier tone change a single fact.",
      meta: ["UX designer", "Enterprise SaaS, in-house AI assistant"],
    },
  },
  {
    // Case study: works/dotadrafter.html (page-only styles in css/dotadrafter.css, js/dotadrafter.js)
    slug: "dotadrafter",
    name: "Dota Drafter",
    kind: "Exploration",
    category: "Gaming",
    year: "2026",
    tint: "rose",
    locked: false,
    thumbnail: "/assets/projects/dotadrafter/images/thumbnail.jpg",
    thumbAlt: "Dota Drafter on mobile: Juggernaut's counters against the enemy draft, each with a reason",
    works: {
      text: "A free, installable Dota 2 app that tells you which items counter the five enemies in front of you, and why, in the 30 seconds before the horn. Researched, designed and built solo, with AI as my engineer.",
      meta: ["Product Designer & Builder", "Personal project, installable web app"],
    },
  },
  {
    // Case study: works/barefootnomads.html (page-only styles in css/barefoot.css, js/barefoot.js)
    slug: "barefootnomads",
    name: "Barefoot Nomads",
    kind: "Case study",
    category: "Travel tech",
    year: "2025",
    tint: "sky",
    locked: false,
    thumbnail: "/assets/projects/barefootnomads/images/thumbnail.jpg",
    thumbAlt: "Barefoot Nomads on mobile: Explore handpicked adventures for an unforgettable travel experience",
    works: {
      text: "Turning a DM-run travel community into a self-serve booking platform: a traveller storefront and an internal admin console on one shared database.",
      meta: ["Lead Product Designer", "Travel community, responsive web and admin console"],
    },
  },
  {
    // Case study: works/zacksinsight.html (page-only styles in css/zacks.css, js/zacks.js)
    slug: "zacksinsight",
    name: "Zacks Insight",
    kind: "Case study",
    category: "Fintech",
    year: "2025",
    tint: "mint",
    locked: false,
    thumbnail: "/assets/projects/zacksinsight/images/thumbnail.jpg",
    thumbAlt: "Zacks Insight: the NVIDIA stock panel with Zacks Rank, target price and analyst consensus",
    works: {
      text: "A contract that began as a landing page refresh and grew into the whole product: an AI investment research assistant, from demo mode to pricing.",
      meta: ["Product Designer (contract)", "Fintech, AI investment research assistant"],
    },
  },
];
