/**
 * The Help screen (X2, X6): people who can help, in the order someone is likely to need them.
 *
 * Every number and address was read on the organization's own page, or the page in `source`, on
 * the date in `checkedOn`. Check them all again before each release, and give them all one date. How
 * each one was checked is in docs/research/verification-2026-12.md.
 *
 * Outside the course, this is the one place that may say "hoarding" (BRIEF, section 3).
 *
 * Someone who is here for another person gets the same people and numbers, with the words turned
 * round to fit and their own pages first: see `forSupporter` and `nearThem`.
 */
import { opensNext } from "@clearing/core/help";
import type { EasternHours } from "@clearing/core/help";
import type { Audience, Ms } from "@clearing/core";
import { letterWords } from "../safety/letter";
import { either, read } from "../supporter/either";
import type { Written } from "../supporter/either";
import { homeWords } from "../supporter/home";
import { fightWords } from "../supporter/fight";
import { roomWords } from "../supporter/room";
import { CANT_WAIT } from "./cant-wait";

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
  /** Where somebody answers at some hours only. While it's closed it says when it opens, and goes last. */
  hours?: EasternHours;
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

/** A way to one of the app's own pages. */
export interface HelpWay {
  title: string;
  detail: string;
  route: string;
}

export type HelpSectionId =
  | "danger"
  | "hardTime"
  | "cantWait"
  | "far"
  | "talk"
  | "cleared"
  | "home"
  | "housing"
  | "person"
  | "therapist"
  | "money"
  | "shopping"
  | "family"
  | "hurt";

/** A part of a page with a heading of its own. */
export interface HelpPart {
  title: string;
  text?: string;
  tips?: string[];
  links?: HelpWay[];
  resources?: HelpResource[];
}

export interface HelpSection {
  id: HelpSectionId;
  /** What the person would say. Works as a heading and as a link to the section. */
  title: string;
  intro: string;
  /** Things to do or say, shown before the resources. */
  tips?: string[];
  /** A line or two under the tips. */
  then?: string[];
  /** On a card: what has to be in sight. The rest is behind `more` or on a page of its own. */
  short?: string;
  /** Pages of the app, shown before the resources, under a heading if it has one. */
  ways?: { title?: string; links: HelpWay[] };
  /** What to know before calling, shown before the resources. */
  before?: HelpPart;
  /** Over the resources, when there is something before them. */
  who?: string;
  resources: HelpResource[];
  /** What else there is, after the resources. */
  parts?: HelpPart[];
  /** One more page of Help, after the resources. */
  onward?: Exclude<HelpSectionId, "danger" | "hardTime"> | "animals";
  /** Longer guidance, shown after the resources, closed at first. */
  more?: HelpList[];
}

const CHECKED = "2026-12-23";
/** Added a day later: the credit counselors, Debtors Anonymous and the SAMHSA line. */
const CHECKED_LATER = "2026-12-24";

const web = (label: string, href: string): HelpAction => ({ kind: "web", label, href });

/* --------------------------------------------------------------- resources */

const emergency: HelpResource = {
  id: "911",
  name: "911",
  what: "Fire, ambulance or police, at any time.",
  note: "Call if you can, or text if you can’t speak. Texts don’t work everywhere. If yours fails, a message comes back.",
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
  note: "You don’t have to be sure it’s serious enough, and you can call about someone else. The 988 Lifeline is free and private, day and night, in English and Spanish.",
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
      "Read about smoke alarms",
      "https://www.usfa.fema.gov/prevention/home-fires/prepare-for-fire/smoke-alarms/",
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
  note: "Free and private, day and night. If they collapse, have a seizure, have trouble breathing or won’t wake up, call 911.",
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
  note: "Private, day and night. You don’t have to give your name.",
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

/** At other hours nobody answers. New York time, as the pages in `source` give it. */
const weekdays = (from: number, to: number): EasternHours => ({ days: [1, 2, 3, 4, 5], from, to });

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
  what: "A list of therapists, clinics and groups, and plain facts about hoarding.",
  note: "Enter where you live, then look for someone who treats hoarding.",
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
  note: "Some work with housing inspectors, so you can ask how they work before you give your name. If your area isn’t listed, call your local health department.",
  actions: [web("See the list by state", "https://hoarding.iocdf.org/hoarding-task-forces/")],
  source: "https://hoarding.iocdf.org/hoarding-task-forces/",
  checkedOn: CHECKED,
};

const eldercare: HelpResource = {
  id: "eldercare",
  name: "Eldercare Locator",
  what: "Finds services near you for older adults and the people who help them.",
  note: "Monday to Friday, 8 am to 9 pm Eastern time. Help in many languages. They can help you find who to call if an older adult isn’t safe or cared for.",
  hours: weekdays(8, 21),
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
  what: "For when you’re worried that a child isn’t safe or cared for.",
  note: "Private, day and night, in many languages. They don’t ask for your name.",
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

const creditCounselor: HelpResource = {
  id: "nfcc",
  name: "National Foundation for Credit Counseling",
  what: "A nonprofit that puts you in touch with a trained credit counselor.",
  note: "By phone, online or in person. Most of what they do is free or low cost.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-388-2227",
      spoken: "Call 1, 8 0 0, 3 8 8, 2 2 2 7",
      href: "tel:+18003882227",
    },
    web("Read about them first", "https://www.nfcc.org/"),
  ],
  source: "https://www.nfcc.org/contact-us/",
  checkedOn: CHECKED_LATER,
};

const debtorsAnonymous: HelpResource = {
  id: "debtors-anonymous",
  name: "Debtors Anonymous",
  what: "Free groups of people who have had trouble with spending or debt.",
  note: "By phone, by video or in person. They follow twelve steps, so some of the talk is about a higher power.",
  actions: [web("Find a meeting", "https://debtorsanonymous.org/meeting-search-virtual/")],
  source: "https://debtorsanonymous.org/",
  checkedOn: CHECKED_LATER,
};

const samhsa: HelpResource = {
  id: "samhsa",
  name: "SAMHSA National Helpline",
  what: "Tells you where to find a therapist or a group near you, if you don’t have a doctor to ask.",
  note: "Run by the US health department for mental health, drugs and alcohol. Free and private, day and night, in English and Spanish.",
  actions: [
    {
      kind: "call",
      label: "Call 1-800-662-4357",
      spoken: "Call 1, 8 0 0, 6 6 2, 4 3 5 7",
      href: "tel:+18006624357",
    },
  ],
  source: "https://www.samhsa.gov/find-help/helplines/national-helpline",
  checkedOn: CHECKED_LATER,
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
  hours: weekdays(10, 22),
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
  what: "For when you’re worried about someone else’s animals: what to look for, and who to call.",
  actions: [web("Read the guide", "https://www.aspca.org/helping-people-pets/animal-hoarding")],
  source: "https://www.aspca.org/helping-people-pets/animal-hoarding",
  checkedOn: CHECKED,
};

/* ------------------------------------------------------------------ screen */

const THERAPIST_QUESTIONS = [
  "How many people with hoarding have you worked with?",
  "What training have you had in it?",
  "What would we do in the first few visits?",
  "Do you ever visit homes, or work by video?",
  "Who decides what I keep and what I let go?",
  "What do you think about medicine for this?",
  "What does it cost, and do you take my insurance?",
];

const HOUSING_LAW: HelpList = {
  title: "What the law says about hoarding",
  items: [
    "In the US, hoarding can count as a disability. A landlord may then have to give more time to someone who needs it.",
    "This can be true even after an eviction has started. A legal aid office can tell you what counts where you live.",
  ],
};

const sections: HelpSection[] = [
  {
    id: "danger",
    title: "I’m in danger now",
    intro: "Call too if someone is hurt, or hurting you, or if you can’t get out.",
    tips: [
      "If there’s fire, smoke or gas, get out now and call from outside. Everything else can wait.",
      "Say where you are first, then which doors and paths are blocked.",
    ],
    resources: [emergency, domesticViolence],
  },
  {
    id: "hardTime",
    title: "I’m having a very hard time",
    intro:
      "If you’re thinking about ending your life, or it all feels like too much, talk to someone now.",
    short: "Free and private, day and night. You don’t have to be sure it’s serious enough.",
    resources: [lifeline, crisisTextLine],
  },
  {
    id: "talk",
    title: "I need someone to talk to",
    intro: "A hard day is easier with someone to tell.",
    ways: {
      title: "Someone you know",
      links: [
        {
          title: "Ask someone to call you",
          detail: "A message, ready to send",
          route: "/share?say=badNight",
        },
        {
          title: "Another message",
          detail: "How it’s going, or what you need",
          route: "/share",
        },
      ],
    },
    who: "Someone who will answer now",
    resources: [lifeline, crisisTextLine],
    onward: "person",
  },
  {
    id: "housing",
    title: "I might lose my home",
    intro:
      "A letter from a landlord, a court or the city is a good reason to call someone, and it’s easier early. You don’t have to fix the home before you call.",
    tips: [
      "You can ask for more time. Ask in writing, and keep a copy or a photo of what you send.",
      "If a letter is from a court, answer by the date in it, even if the home isn’t ready.",
      "If a health condition makes this hard, the law may give you the right to ask for more time.",
    ],
    ways: {
      links: [{ title: letterWords.title, detail: "Step by step", route: "/safety/letter" }],
    },
    resources: [legalAid, housingCounselor, twoOneOne],
    more: [HOUSING_LAW],
  },
  {
    id: "home",
    title: "My home isn’t safe",
    intro: "Safe comes first. Your home doesn’t have to look any particular way.",
    tips: [
      "Clear one path from where you sleep to a door that opens.",
      "Keep things at least 3 feet from the stove and from heaters.",
      "Press the test button on your smoke alarm, or ask someone to.",
    ],
    ways: {
      links: [
        {
          title: "Your safety list",
          detail: "One thing at a time, with first steps",
          route: "/safety",
        },
      ],
    },
    resources: [fireDepartment, redCross, poisonHelp, twoOneOne],
  },
  {
    id: "person",
    title: "I want a person to help me",
    intro: "You don’t have to get the home ready before you ask.",
    ways: {
      title: "Someone you know",
      links: [
        {
          title: "“Could you give me a hand at home?”",
          detail: "Ready to send",
          route: "/share?say=hand",
        },
        {
          title: "“I’d like some company while I sort.”",
          detail: "Ready to send",
          route: "/share?say=company",
        },
      ],
    },
    who: "People whose job it is",
    resources: [twoOneOne, eldercare, fireDepartment],
    onward: "therapist",
  },
  {
    id: "therapist",
    title: "I want a therapist or a group",
    intro:
      "There are people whose work is to help with letting go. The word to look for is hoarding, and you don’t have to like the word.",
    resources: [iocdf, supportGroups, taskForces],
    more: [
      {
        title: "How to look for a therapist",
        items: [
          "Your doctor is a good first call. You can say, “I have trouble letting things go, and it’s affecting my home. Who could I see?”",
          "Look for someone who has worked with hoarding. The kind of therapy with the most research behind it is CBT, short for cognitive behavioral therapy.",
          "If nobody near you does this, ask about video visits. They can help too.",
          "It’s normal to talk to more than one before you choose.",
        ],
      },
      {
        title: "Questions to ask them",
        items: THERAPIST_QUESTIONS,
      },
      {
        title: "What a good answer sounds like",
        items: [
          "They’re glad you asked, and they answer plainly.",
          "They say the decisions about your things are yours.",
          "If they seem annoyed, or won’t answer, you can look for someone else.",
        ],
      },
    ],
  },
  {
    id: "money",
    title: "I owe money",
    intro:
      "A credit counselor can go through it with you: what you owe, what to pay first, and what to say to the people you owe.",
    tips: [
      "Have your bills beside you when you call. The ones you can find are enough to start.",
      "Stay away from a company that wants money first to settle your debts.",
    ],
    resources: [creditCounselor, twoOneOne],
  },
  {
    id: "shopping",
    title: "I can’t stop buying",
    intro: "There are people who help with this, and you can start with one call or one meeting.",
    tips: [
      "Your doctor is a good first call. You can say, “I buy more than I want to, and I can’t stop. Who could I see?”",
    ],
    resources: [debtorsAnonymous, samhsa],
    onward: "money",
  },
  {
    id: "cleared",
    title: "Someone cleared my home without me",
    intro:
      "They were your things, and nobody asked you. It can hurt for a long time. You don’t have to be thankful, whatever anyone says.",
    who: "Someone to talk to tonight",
    resources: [lifeline, crisisTextLine],
    parts: [
      {
        title: "When you’re ready",
        links: [
          {
            title: "Write to the person who did it",
            detail: "What it did, and what you need now",
            route: "/share?say=cleared",
          },
          {
            title: "Tell a friend",
            detail: "And ask them to call or come by",
            route: "/share?say=clearedFriend",
          },
          {
            title: "Write down something you lost",
            detail: "Your notebook keeps it. It doesn’t need a photo.",
            route: "/notebook?part=memories&entry=new",
          },
        ],
      },
      {
        title: "If a landlord or a letter was part of it",
        text: "In some states, a landlord can’t clear out a tenant’s things without going to court. A lawyer can tell you what counts where you live.",
        tips: [
          "Write down what’s gone, who took it and when.",
          "Keep every letter and message.",
          "If any of it may still be somewhere, ask in writing for it to be kept.",
        ],
        resources: [legalAid],
      },
    ],
    onward: "housing",
  },
  {
    id: "family",
    title: "For family and friends",
    intro: "Living close to this is hard, and you may be worn out. There’s help for you too.",
    tips: [
      "If they talk about not wanting to live, or suddenly give away what they love most, call or text 988 with them.",
      "Start with what’s dangerous: a blocked door, a covered heater, a fall. The rest can wait.",
      "Ask before you touch anything. Clearing things out behind someone’s back hurts, and the things often come back.",
      "Say what you’re afraid of, not what’s wrong with them.",
      "Expect it to be slow and uneven. A step back isn’t the end of it.",
    ],
    resources: [familyGuide, namiFamily, childhelp, eldercare],
  },
];

/**
 * What reads differently for someone who is here for another person. Their two own pages:
 * "cantWait" is what to get help with even when the answer is no, "talk" is for them. Where both
 * live in the same home, it is theirs as well.
 */
const forSupporter: Partial<Record<HelpSectionId, Written<Partial<HelpSection>>>> = {
  danger: {
    title: "Someone is in danger now",
    intro: "Call too if someone is hurt or being hurt, or can’t get out.",
  },
  hardTime: {
    title: "It’s too much, for them or for you",
    intro:
      "If they talk about ending their life, or you feel you can’t go on, talk to someone now.",
    short: "Free and private, day and night. You can call about someone else.",
  },
  talk: {
    title: "Someone for you to talk to",
    intro: "Living close to this is hard, and you may be worn out. There’s help for you too.",
    ways: { links: [{ title: roomWords.title, detail: roomWords.row, route: "/share/room" }] },
    who: undefined,
    resources: [namiFamily, lifeline, familyGuide],
    onward: undefined,
  },
  home: {
    title: either("Their home isn’t safe", "Our home isn’t safe"),
    intro: "Safe comes first. The home doesn’t have to look any particular way.",
    tips: [
      either(
        "Clear one path from where they sleep to a door that opens.",
        "Clear one path from where each of you sleeps to a door that opens.",
      ),
      "Keep things at least 3 feet from the stove and from heaters.",
      either(
        "Press the test button on their smoke alarm.",
        "Press the test button on every smoke alarm.",
      ),
    ],
    ways: {
      links: [
        {
          title: homeWords.title,
          detail: "What to look at, and what you can do",
          route: "/share/home",
        },
        {
          title: "When they say no to something dangerous",
          detail: "What you could say",
          route: "/share?moment=danger",
        },
      ],
    },
    onward: "cantWait",
  },
  housing: {
    title: either("They might lose their home", "We might lose our home"),
    intro:
      "A letter from a landlord, a court or the city can be too frightening to open. Offer to read it together. It’s easier early, and the home doesn’t have to be fixed before you call.",
    tips: [
      "They can ask for more time. Ask in writing, and keep a copy or a photo of what is sent.",
      either(
        "If a letter is from a court, they need to answer by the date in it, even if the home isn’t ready.",
        "If a letter is from a court, whoever it’s addressed to needs to answer by the date in it, even if the home isn’t ready.",
      ),
      "If a health condition makes this hard, the law may give them the right to ask for more time.",
    ],
    ways: undefined,
  },
  person: {
    title: "They want a person to help them",
    intro: "They don’t have to get the home ready before they ask.",
    ways: undefined,
    who: undefined,
  },
  therapist: {
    title: "They want a therapist or a group",
    intro:
      "There are people whose work is to help with letting go. The word to look for is hoarding.",
    more: [
      {
        title: "How to look for a therapist",
        items: [
          "Their doctor is a good first call. They can say, “I have trouble letting things go, and it’s affecting my home. Who could I see?”",
          "Look for someone who has worked with hoarding. The kind of therapy with the most research behind it is CBT, short for cognitive behavioral therapy.",
          "If nobody nearby does this, ask about video visits. They can help too.",
          "It’s normal to talk to more than one before choosing.",
        ],
      },
      {
        title: "Questions they can ask",
        items: THERAPIST_QUESTIONS,
      },
    ],
  },
};

/** For someone who cares about them. These two aren't in the other list. */
const cantWait: Written<HelpSection> = {
  id: "cantWait",
  title: "When it can’t wait",
  intro: either(
    "If someone is in danger now, call 911, or the police in their town if you aren’t there. Going at their pace has limits. Even when they say no, get help soon if:",
    "If someone is in danger now, call 911. Going at their pace has limits. Even when they say no, get help soon if:",
  ),
  tips: CANT_WAIT,
  then: [
    "If it’s safe to, tell them first: “I’m worried about the stove, so I’m going to ask for advice.”",
  ],
  before: {
    title: "What happens if you call",
    tips: [
      "You can ask for advice first, without a name or an address. Most states take a report without your name too.",
      "For an older adult, someone usually comes to see them and offers help. An adult who can decide for themselves can say no, and that service can’t move them out without a judge.",
      "Fire and housing inspectors can order changes and, in the worst cases, close a home. Ask how they work before you give an address.",
    ],
  },
  who: "Who to call",
  resources: [fireDepartment, eldercare, childhelp, taskForces],
  onward: "animals",
};

/**
 * After a fight: for whoever was hurt or frightened, the words and the number for that, with 911
 * over them. It is behind that one line, and in neither list: the first card of Help has both.
 */
const hurt: HelpSection = {
  id: "hurt",
  title: fightWords.you.hurt.title,
  intro: "If someone is hurt, or could be hurt now, call 911 first.",
  then: [roomWords.hurt.body],
  resources: [emergency, domesticViolence],
};

/** 911.gov: with few exceptions a call can't be passed on to another town. */
const far: HelpSection = {
  id: "far",
  title: "If you live somewhere else",
  intro:
    "911 rings where you are, and it mostly can’t pass a call on to another town. If they’re in danger and you aren’t there, call the police where they live, on their full number.",
  then: [
    "Look for it now, on the police department’s website. For everything else in Help, give their address and ZIP code, not yours.",
  ],
  resources: [],
};

/** What reads differently when the home is somebody else's, and may be far away. The numbers are the same. */
const nearThem: Record<string, Partial<Pick<HelpResource, "name" | "what" | "note">>> = {
  "fire-department": {
    name: "Their local fire department",
    note: "Use the everyday number, not 911. You can ask first what happens if they find a problem.",
  },
  "red-cross": { note: "Not in every area. Enter their ZIP code to find out." },
  "211": {
    what: "Finds help near them with housing, heat, power, food and more.",
    note: "Private, day and night, with no name needed. 211 connects you near where you are, so for another town, search with their ZIP code.",
  },
  eldercare: {
    what: "Finds services near them, for older adults and the people who help them.",
  },
  "task-forces": {
    note: "Some work with housing inspectors, so you can ask how they work before you give a name. If their area isn’t listed, call the health department there.",
  },
  iocdf: { note: "Enter where they live, then look for someone who treats hoarding." },
};
const forThem = (r: HelpResource): HelpResource => ({ ...r, ...nearThem[r.id] });

export const help = {
  title: "Help",
  /** True because the screen saves nothing. Keep it that way. */
  privacy:
    "Clearing doesn’t keep a record of what you open here. Calls, texts and websites can still show in your phone’s own history.",
  jumpTitle: "What do you need?",
  sections,
  hurt,
  outsideUS: {
    title: "Outside the United States",
    intro:
      "The numbers in Help work in the US. If you’re in danger somewhere else, call your local emergency number.",
    /** The foundation's directory covers other countries too. */
    resources: [findAHelpline, iocdf, supportGroups],
  },
  animals: {
    title: "If it’s animals",
    intro:
      "If you have more animals than you can look after, Clearing isn’t made for that, but people can help. Call your vet or a local animal shelter. Asking early is kind to them and to you.",
    resources: [animalHelp],
  },
  notCare:
    "Clearing is self-help. It isn’t medical care and doesn’t replace it. For decisions about your health, talk to a doctor or therapist.",
  checked:
    "We looked up these numbers and links on December 23, 2026, and the newest of them on December 24, 2026. If one has changed, call 211 and ask.",
  /** When the device has no phone, or nothing opens. */
  cantOpen: "That didn’t open here. You can use this on another phone or computer.",
};

/** Who can help with a letter, on the letter's own page: free legal help, and somebody to read it with. */
export const letterHelp = { legal: legalAid, counselor: housingCounselor };

/** Words to start from, for a message the page about somebody to help opens: /share?say=hand. */
export const HAND_MESSAGE =
  "I could use a hand at home: carrying, driving, or fixing something. Could you come by for an hour? I’ll do the deciding, so please ask before you pick anything up.";

/**
 * The sections as this person needs to read them, in the order they are likely to need them.
 * `together`: they live with the person they help, so nothing is about another town.
 */
export function helpFor(audience: Audience, together = false): HelpSection[] {
  if (audience === "me") return sections;
  const theirs = Object.fromEntries(
    [...sections, read(cantWait, together) as HelpSection, far].map((s) => {
      const section = { ...s, ...(read(forSupporter[s.id], together) as Partial<HelpSection>) };
      const resources = together ? section.resources : section.resources.map(forThem);
      return [s.id, { ...section, resources }];
    }),
  ) as Record<HelpSectionId, HelpSection>;
  return (
    [
      "danger",
      "hardTime",
      "cantWait",
      ...(together ? [] : ["far" as const]),
      "talk",
      "home",
      "housing",
      "person",
      "therapist",
    ] satisfies HelpSectionId[]
  ).map((id) => theirs[id]);
}

/**
 * Who to show first at this moment: those who are there now, in the order they stand, and then
 * those who are closed, each with the moment it opens.
 */
export function openFirst(
  resources: readonly HelpResource[],
  now: Ms,
): { resource: HelpResource; opens: Ms | null }[] {
  const all = resources.map((resource) => ({
    resource,
    opens: resource.hours ? opensNext(resource.hours, now) : null,
  }));
  return [...all.filter((r) => r.opens === null), ...all.filter((r) => r.opens !== null)];
}

/** `help.animals`, for someone who is worried about another person's. */
export const animalsFor = (audience: Audience) =>
  audience === "me"
    ? help.animals
    : {
        ...help.animals,
        intro:
          "If there are more animals than they can look after, people can help. Call a vet or a local animal shelter and ask for advice. Asking early is kind to the animals and to them.",
      };
