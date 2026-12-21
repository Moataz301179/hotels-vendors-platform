export type Bi = readonly [en: string, ar: string];

export type Pain = {
  title: Bi;
  body: Bi;
};

export type Step = {
  title: Bi;
  body: Bi;
  owner?: Bi;
};

export type Boundary = {
  title: Bi;
  body: Bi;
};

export type Action = {
  label: Bi;
  href: string;
  variant?: "primary" | "link";
};

export type Tool = {
  name: Bi;
  solves: Bi;
  body: Bi;
  cta?: Action;
};

export type FounderBlock = {
  eyebrowKey: string;
  titleKey: string;
  nameKey: string;
  experienceKey: string;
  originKey: string;
  todayKey: string;
};

export type PainLedContent = {
  eyebrow: Bi;
  founder?: FounderBlock;
  image?: { src: string; alt: Bi };
  tools?: {
    eyebrow: Bi;
    title: Bi;
    lead?: Bi;
    items: Tool[];
  };
  title: Bi;
  lead: Bi;
  actions?: Action[];
  problems: {
    eyebrow: Bi;
    title: Bi;
    lead?: Bi;
    items: Pain[];
  };
  resolution: {
    eyebrow: Bi;
    title: Bi;
    lead?: Bi;
    steps: Step[];
  };
  boundaries?: {
    eyebrow: Bi;
    title: Bi;
    lead?: Bi;
    items: Boundary[];
  };
  close: {
    title: Bi;
    body: Bi;
    actions: Action[];
  };
};
