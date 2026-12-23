/**
 * The Help screen (X2, X6): people who can help, in the order someone is likely to need them.
 *
 * Every number and address was read on the organization's own page, or the page in `source`, on
 * the date in `checkedOn`. Check them all again before each release and change CHECKED once. How
 * each one was checked is in docs/research/verification-2026-12.md.
 *
 * Outside the course, this is the one place that may say "hoarding" (BRIEF, section 3).
 */

export { helpScreen } from "./screen";

/** A button. The label always shows the number, so it still helps on a computer that can't call. */
export interface HelpAction {
  kind: "call" | "text" | "web";
  label: string;
  /** For screen readers, where the label alone would garble a number. */
  spoken?: string;
  /**
   * Open this as it is: "tel:988", "sms:988", "https://…". A text that needs a word has it filled
   * in, written the way the Hotline and Crisis Text Line write it on their own sites so that
   * iPhones and Android phones both read it.
   */
  href: string;
}

export interface HelpResource {
  id: string;
  name: string;
  /** What it is for, in one plain line. */
  what: string;
  /** Hours, cost, languages, or what to expect. */
  note?: string;
  actions: HelpAction[];
  /** Where the details were read. For us, not shown. */
  source: string;
  /** YYYY-MM-DD. */
  checkedOn: string;
}

export interface HelpList {
  title: string;
  items: string[];
}

export type HelpSectionId = "danger" | "hardTime" | "home" | "housing" | "person" | "family";

export interface HelpSection {
  id: HelpSectionId;
  /** What the person would say. Works as a heading and as a link to the section. */
  title: string;
  intro: string;
  /** Things to do or say, shown before the resources. */
  tips?: string[];
  resources: HelpResource[];
  /** Longer guidance, shown after the resources, closed at first. */
  more?: HelpList[];
}

const CHECKED = "2026-12-23";

const web = (label: string, href: string): HelpAction => ({ kind: "web", label, href });

/* --------------------------------------------------------------- resources */

const emergency: HelpResource = {
  id: "911",
  name: "911",
  what: "Fire, ambulance or police, at any time.",
  note: "Call if you can, or text if you can't speak. Texts don't work everywhere. If yours fails, a message comes back.",
  actions: [
    { kind: "call", label: "Call 911", spoken: "Call 9 1 1", href: "tel:911" },
    { kind: "text", label: "Text 911", spoken: "Text 9 1 1", href: "sms:911" },
  ],
  source: "https://911.gov/calling-911/frequently-asked-questions",
  checkedOn: CHECKED,
};

const lifeline: HelpResource = {
  id: "988",
  name: "988 Lifeline",
  what: "Someone to talk to about suicide, or any time it all feels like too much.",
  note: "You don't have to be sure it's serious enough, and you can call about someone else. The 988 Lifeline is free and private, day and night, in English and Spanish.",
  actions: [
    { kind: "call", label: "Call 988", spoken: "Call 9 8 8", href: "tel:988" },
    { kind: "text", label: "Text 988", spoken: "Text 9 8 8", href: "sms:988" },
    web("Chat with 988 online", "https://chat.988lifeline.org/"),
  ],
  source: "https://988lifeline.org/",
  checkedOn: CHECKED,
};

const domesticViolence: HelpResource = {
  id: "hotline",
  name: "National Domestic Violence Hotline",
  what: "For when someone at home hurts you, threatens you or frightens you.",
  note: "Free and private, day and night. Your phone plan may charge for texts.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-799-7233",
      spoken: "Call 1, 8 0 0, 7 9 9, 7 2 3 3",
      href: "tel:+18007997233",
    },
    {
      kind: "text",
      label: "Text START to 88788",
      spoken: "Text the word start to 8 8 7 8 8",
      href: "sms:88788?&body=START",
    },
  ],
  source: "https://www.thehotline.org/",
  checkedOn: CHECKED,
};

const crisisTextLine: HelpResource = {
  id: "crisis-text-line",
  name: "Crisis Text Line",
  what: "For when typing is easier than talking.",
  note: "Free and private, day and night. Your phone plan may charge for texts. For Spanish, text HOLA.",
  actions: [
    {
      kind: "text",
      label: "Text HOME to 741741",
      spoken: "Text the word home to 7 4 1, 7 4 1",
      href: "sms:741741?&body=HOME",
    },
  ],
  source: "https://www.crisistextline.org/text-us/",
  checkedOn: CHECKED,
};

/** There is no national number for this. What each department offers differs, so the words say "some". */
const fireDepartment: HelpResource = {
  id: "fire-department",
  name: "Your local fire department",
  what: "Some put up smoke alarms for free. Some will also visit and look for dangers with you.",
  note: "Use their everyday number, not 911. You can ask first what happens if they find a problem.",
  actions: [
    web(
      "Read about fire safety",
      "https://usfa.fema.gov/prevention/home-fires/at-risk-audiences/hoarding",
    ),
  ],
  source: "https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/",
  checkedOn: CHECKED,
};

const redCross: HelpResource = {
  id: "red-cross",
  name: "Red Cross home fire safety visit",
  what: "A free visit to plan for fire safety and install a smoke alarm.",
  note: "Not in every area. Enter your ZIP code to find out.",
  actions: [web("Ask for a Red Cross visit", "https://www.redcross.org/sound-the-alarm.html")],
  source: "https://redcross.org/soundthealarm",
  checkedOn: CHECKED,
};

const poisonHelp: HelpResource = {
  id: "poison-help",
  name: "Poison Help",
  what: "For when someone swallows, breathes in or touches something that could hurt them.",
  note: "Free and private, day and night. If they collapse, have a seizure, have trouble breathing or won't wake up, call 911.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-222-1222",
      spoken: "Call 1, 8 0 0, 2 2 2, 1 2 2 2",
      href: "tel:+18002221222",
    },
  ],
  source: "https://www.poison.org/contact-us",
  checkedOn: CHECKED,
};

const twoOneOne: HelpResource = {
  id: "211",
  name: "211",
  what: "Finds help near you with housing, heat, power, food and more.",
  note: "Private, day and night. You don't have to give your name.",
  actions: [
    { kind: "call", label: "Call 211", spoken: "Call 2 1 1", href: "tel:211" },
    web("Find your local 211", "https://211.org/"),
  ],
  source: "https://211.org/about-us",
  checkedOn: CHECKED,
};

const legalAid: HelpResource = {
  id: "legal-aid",
  name: "LawHelp",
  what: "Free legal help from nonprofits, listed by state.",
  note: "Each office decides who it can help. If you have a court date, tell them that first.",
  actions: [web("Find free legal help", "https://www.lawhelp.org/find-help")],
  source: "https://www.lawhelp.org/find-help",
  checkedOn: CHECKED,
};

const housingCounselor: HelpResource = {
  id: "housing-counselor",
  name: "Housing counselor",
  what: "Someone to talk through rent, eviction or a mortgage with.",
  note: "Approved by the US housing department, HUD. Often free or low cost.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-569-4287",
      spoken: "Call 1, 8 0 0, 5 6 9, 4 2 8 7",
      href: "tel:+18005694287",
    },
    web("Find one near you", "https://www.consumerfinance.gov/find-a-housing-counselor/"),
  ],
  source:
    "https://www.consumerfinance.gov/housing/housing-insecurity/help-for-renters/what-to-do-if-youre-facing-eviction/",
  checkedOn: CHECKED,
};

const iocdf: HelpResource = {
  id: "iocdf",
  name: "International OCD Foundation: hoarding",
  what: "A directory of therapists, clinics and groups, and plain information about hoarding.",
  note: "In the directory, enter where you live, then look for someone who treats hoarding.",
  actions: [
    web("Search for a therapist", "https://iocdf.org/find-help/"),
    web("Read about hoarding", "https://hoarding.iocdf.org/"),
  ],
  source: "https://hoarding.iocdf.org/how-to-use-the-resource-directory/",
  checkedOn: CHECKED,
};

const supportGroups: HelpResource = {
  id: "support-groups",
  name: "Support groups",
  what: "People who know what this is like. Some meet online.",
  actions: [web("Find a support group", "https://hoarding.iocdf.org/supportgroups/")],
  source: "https://hoarding.iocdf.org/supportgroups/",
  checkedOn: CHECKED,
};

const taskForces: HelpResource = {
  id: "task-forces",
  name: "Hoarding task forces",
  what: "Local groups of services that work on hoarding together. Some places have one.",
  note: "Some work with housing inspectors, so you can ask how they work before you give your name. If your area isn't listed, call your local health department.",
  actions: [web("See the list by state", "https://hoarding.iocdf.org/hoarding-task-forces/")],
  source: "https://hoarding.iocdf.org/hoarding-task-forces/",
  checkedOn: CHECKED,
};

const eldercare: HelpResource = {
  id: "eldercare",
  name: "Eldercare Locator",
  what: "Finds services near you for older adults and the people who help them.",
  note: "Monday to Friday, 8 am to 9 pm Eastern time. Help in many languages. They can help you find who to call if an older adult isn't safe or cared for.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-677-1116",
      spoken: "Call 1, 8 0 0, 6 7 7, 1 1 1 6",
      href: "tel:+18006771116",
    },
    web("Find help near you", "https://eldercare.acl.gov/"),
  ],
  source: "https://eldercare.acl.gov/Public/About/Contact_Info/Index.aspx",
  checkedOn: CHECKED,
};

/** Hours, languages and privacy: childwelfare.gov, "How to Report Child Abuse and Neglect". */
const childhelp: HelpResource = {
  id: "childhelp",
  name: "Childhelp National Child Abuse Hotline",
  what: "For when you're worried that a child isn't safe or cared for.",
  note: "Private, day and night, in many languages. They don't ask for your name.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-422-4453",
      spoken: "Call 1, 8 0 0, 4 2 2, 4 4 5 3",
      href: "tel:+18004224453",
    },
    web("Chat online", "https://www.childhelphotline.org/"),
  ],
  source: "https://www.childhelphotline.org/",
  checkedOn: CHECKED,
};

const familyGuide: HelpResource = {
  id: "iocdf-family",
  name: "International OCD Foundation: for families",
  what: "How to help someone you love without taking over.",
  actions: [
    web(
      "Read the family guide",
      "https://hoarding.iocdf.org/for-families/how-to-help-a-loved-one-with-hd/",
    ),
  ],
  source: "https://hoarding.iocdf.org/for-families/how-to-help-a-loved-one-with-hd/",
  checkedOn: CHECKED,
};

const namiFamily: HelpResource = {
  id: "nami-family",
  name: "NAMI Family Caregiver HelpLine",
  what: "Someone for you to talk to, when a person you care about is struggling.",
  note: "Run by the National Alliance on Mental Illness. Free and private. Monday to Friday, 10 am to 10 pm Eastern time. When you call, press 4.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-950-6264",
      spoken: "Call 1, 8 0 0, 9 5 0, 6 2 6 4",
      href: "tel:+18009506264",
    },
    {
      kind: "text",
      label: "Text FAMILY to 62640",
      spoken: "Text the word family to 6 2 6 4 0",
      href: "sms:62640?&body=FAMILY",
    },
  ],
  source: "https://www.nami.org/nami-helpline/family-caregiver-helpline",
  checkedOn: CHECKED,
};

const findAHelpline: HelpResource = {
  id: "find-a-helpline",
  name: "Find A Helpline",
  what: "Free, private helplines in more than 175 countries, by phone, text or chat.",
  actions: [web("Find a helpline in your country", "https://findahelpline.com/")],
  source: "https://findahelpline.com/",
  checkedOn: CHECKED,
};

const animalHelp: HelpResource = {
  id: "aspca",
  name: "ASPCA: when there are too many animals",
  what: "Written for someone worried about another person's animals: what to look for, and who to call.",
  actions: [web("Read the guide", "https://www.aspca.org/helping-people-pets/animal-hoarding")],
  source: "https://www.aspca.org/helping-people-pets/animal-hoarding",
  checkedOn: CHECKED,
};

/* ------------------------------------------------------------------ screen */

const sections: HelpSection[] = [
  {
    id: "danger",
    title: "I'm in danger now",
    intro: "Call too if someone is hurt, or hurting you, or if you can't get out.",
    tips: [
      "If there's fire, smoke or gas, get out now and call from outside. Everything else can wait.",
      "Say where you are first, then which doors and paths are blocked.",
    ],
    resources: [emergency, domesticViolence],
  },
  {
    id: "hardTime",
    title: "I'm having a very hard time",
    intro:
      "If you're thinking about ending your life, or it all feels like too much, talk to someone now.",
    resources: [lifeline, crisisTextLine],
  },
  {
    id: "home",
    title: "My home isn't safe",
    intro: "Safe comes first. Your home doesn't have to look any particular way.",
    tips: [
      "Clear one path from where you sleep to a door that opens.",
      "Keep things at least 3 feet from the stove and from heaters.",
      "Press the test button on your smoke alarm, or ask someone to.",
    ],
    resources: [fireDepartment, redCross, poisonHelp, twoOneOne],
  },
  {
    id: "housing",
    title: "I might lose my home",
    intro:
      "A letter from a landlord, a court or the city is a good reason to call someone, and it's easier early. You don't have to fix the home before you call.",
    tips: [
      "Look for a date in the letter. If it's from a court, answer by that date, even if the home isn't ready.",
      "You can ask for more time. In the US, hoarding can count as a disability, and a landlord may have to give more time to someone who has one.",
      "Ask in writing, and keep a copy or a photo of what you send.",
    ],
    resources: [legalAid, housingCounselor, twoOneOne],
  },
  {
    id: "person",
    title: "I want a person to help me",
    intro:
      "Many people live with hoarding, and there are people whose work is to help with it. You don't have to get the home ready before you ask.",
    resources: [iocdf, supportGroups, taskForces, eldercare],
    more: [
      {
        title: "How to look for a therapist",
        items: [
          "Your doctor is a good first call. You can say, “I have trouble letting things go, and it's affecting my home. Who could I see?”",
          "Look for someone who has worked with hoarding. The kind of therapy with the most research behind it is CBT, short for cognitive behavioral therapy.",
          "If nobody near you does this, ask about video visits. They can help too.",
          "It's normal to talk to more than one before you choose.",
        ],
      },
      {
        title: "Questions to ask them",
        items: [
          "How many people with hoarding have you worked with?",
          "What training have you had in it?",
          "What would we do in the first few visits?",
          "Do you ever visit homes, or work by video?",
          "Who decides what I keep and what I let go?",
          "What do you think about medicine for this?",
          "What does it cost, and do you take my insurance?",
        ],
      },
      {
        title: "What a good answer sounds like",
        items: [
          "They're glad you asked, and they answer plainly.",
          "They say the decisions about your things are yours.",
          "If they seem annoyed, or won't answer, you can look for someone else.",
        ],
      },
    ],
  },
  {
    id: "family",
    title: "For family and friends",
    intro: "Living close to this is hard, and you may be worn out. There's help for you too.",
    tips: [
      "If they talk about not wanting to live, or suddenly give away what they love most, call or text 988 with them.",
      "Start with what's dangerous: a blocked door, a covered heater, a fall. The rest can wait.",
      "Ask before you touch anything. Clearing things out behind someone's back hurts, and the things often come back.",
      "Say what you're afraid of, not what's wrong with them.",
      "Expect it to be slow and uneven. A step back isn't the end of it.",
    ],
    resources: [familyGuide, namiFamily, childhelp, eldercare],
  },
];

export const help = {
  title: "Help",
  /** True because the screen saves nothing. Keep it that way. */
  privacy:
    "Clearing doesn't keep a record of what you open here. Calls, texts and websites can still show in your phone's own history.",
  jumpTitle: "What do you need?",
  sections,
  outsideUS: {
    title: "Outside the United States",
    intro:
      "The numbers in Help work in the US. If you're in danger somewhere else, call your local emergency number.",
    /** The foundation's directory covers other countries too. */
    resources: [findAHelpline, iocdf, supportGroups],
  },
  animals: {
    title: "If it's animals",
    intro:
      "If you have more animals than you can look after, Clearing isn't made for that, but people can help. Call your vet or a local animal shelter. Asking early is kind to them and to you.",
    resources: [animalHelp],
  },
  notCare:
    "Clearing is self-help. It isn't medical care and doesn't replace it. For decisions about your health, talk to a doctor or therapist.",
  checked:
    "We looked up these numbers and links on December 23, 2026. If one has changed, call 211 and ask.",
  /** When the device has no phone, or nothing opens. */
  cantOpen: "That didn't open here. You can use this on another phone or computer.",
};
