/**
 * Words for the monthly check (S10). Five questions of our own (B4), written for this app and not
 * adapted from any test instrument. Answers run from 0 (easiest) to 4 (hardest), but the person
 * sees the sentences, never the numbers, and never a total.
 */
import type { CheckInAnswer, CheckInChange, CheckInQuestionId, DateKey } from "@clearing/core";
import { flowWords, onDay } from "../pause";

interface Question {
  /** Short name, for a chart. */
  name: string;
  question: string;
  /** One sentence for each answer, 0 to 4. */
  answers: Record<CheckInAnswer, string>;
  /** What changed since an earlier month: "January", or "January 2027" once the year is another one. */
  change: Record<CheckInChange, (since: string) => string>;
}

const questions: Record<CheckInQuestionId, Question> = {
  space: {
    name: "Room to live in",
    question: "This past month, how much room to live did your home give you?",
    answers: {
      0: "Plenty. I use my rooms the way I like.",
      1: "Enough, with a few tight spots.",
      2: "About half of it works for me.",
      3: "Not much. I work around things most of the day.",
      4: "Hardly any. Most rooms are too full to use.",
    },
    change: {
      easier: (since) => `You have more room to live in than in ${since}.`,
      same: (since) => `Your room to live in is about the same as in ${since}.`,
      harder: (since) => `You have less room to live in than in ${since}.`,
    },
  },
  lettingGo: {
    name: "Letting go",
    question: "When you thought about letting something go, how did it feel?",
    answers: {
      0: "Mostly fine.",
      1: "A small tug, and then it passed.",
      2: "Hard, but some of the time I could.",
      3: "Very hard. Most of the time I put it off.",
      4: "Too hard to try right now.",
    },
    change: {
      easier: (since) => `Letting go feels easier than in ${since}.`,
      same: (since) => `Letting go feels about the same as in ${since}.`,
      harder: (since) => `Letting go feels harder than in ${since}.`,
    },
  },
  bringingIn: {
    name: "Bringing things in",
    question: "How often did something come home that you had no plan or place for?",
    answers: {
      0: "Once, or not at all.",
      1: "A few times.",
      2: "About once a week.",
      3: "Several times a week.",
      4: "Most days.",
    },
    change: {
      easier: (since) => `Less comes in without a plan than in ${since}.`,
      same: (since) => `About as much comes in without a plan as in ${since}.`,
      harder: (since) => `More comes in without a plan than in ${since}.`,
    },
  },
  distress: {
    name: "On your mind",
    question: "How heavily did your home and your things sit on your mind?",
    answers: {
      0: "Lightly. It rarely came up.",
      1: "A little heavy now and then.",
      2: "Heavy on some days.",
      3: "Heavy on most days.",
      4: "Heavy nearly all the time.",
    },
    change: {
      easier: (since) => `Your home sits lighter on your mind than in ${since}.`,
      same: (since) => `Your home sits on your mind about as much as in ${since}.`,
      harder: (since) => `Your home sits heavier on your mind than in ${since}.`,
    },
  },
  life: {
    name: "Everyday life",
    question:
      "How often did your things get in the way of cooking, sleeping, seeing people or going out?",
    answers: {
      0: "Not at all.",
      1: "Once or twice.",
      2: "Some weeks more than others.",
      3: "Most days, in some way.",
      4: "Every day, in many ways.",
    },
    change: {
      easier: (since) => `Your things get in the way less than in ${since}.`,
      same: (since) => `Your things get in the way about as much as in ${since}.`,
      harder: (since) => `Your things get in the way more than in ${since}.`,
    },
  },
};

/** The page has one name, on the way in and with the checks so far on it. */
const TITLE = "Your monthly check";

export const checkInWords = {
  title: TITLE,
  /** On Patterns, when one is due. */
  due: { title: TITLE, detail: "Five questions, about two minutes" },
  intro: {
    title: TITLE,
    body: "How has this month been? Here are five questions about it. There are no right answers and there is no score. Over time, you can see what is changing.",
    privacy: "Your answers stay on this device unless you back them up.",
    stop: "You can stop at any time and come back to it.",
    button: "Start",
  },
  /** When they stopped part of the way through before. */
  resume: {
    ...flowWords.resume,
    title: (startedOn: DateKey, today: DateKey) =>
      `You started this check ${onDay(startedOn, today)}`,
  },
  questions,
  next: "Next",
  note: {
    title: "Anything you want to remember about this month?",
    label: "A few words",
    help: "Optional. For you to read later.",
    button: "Save",
  },
  saved: {
    title: "Saved",
    first: "This is your starting point. Clearing will offer the next one in about a month.",
    later: "Thank you for taking the time. Your answers are kept here.",
    seeAll: "See it month by month",
    button: "Done",
  },
  /** On a reason from `checkInWorry`. Offered beside "Done", never in its place. */
  help: {
    title: "You don’t have to carry this alone",
    distress: "Your answers say this has been heavy lately. Talking to someone can help.",
    life: "Your answers say daily life has been hard. There are people who help with this at home.",
    both: "Your answers say this has been heavy, and it gets in the way of daily life. There are people to talk to, and people who help with this at home.",
    button: "See who can help",
  },
  trend: {
    /** Over the charts, and wherever something leads to them. */
    title: "Month by month",
    about: "Each question by itself, from your first check to your latest.",
    /** Until there are checks in enough different months. */
    waiting: (more: number) =>
      `After ${more === 1 ? "1 more monthly check" : `${more} more monthly checks`}, you can see here what has changed.`,
    small: "Small ups and downs are part of any month, so they count as about the same.",
    axis: { top: "Easier", bottom: "Harder" },
    /** One line of the list a screen reader gets in place of the chart. */
    row: (date: string, id: CheckInQuestionId, answer: CheckInAnswer) =>
      `${date}: ${questions[id].answers[answer]}`,
    change: (id: CheckInQuestionId, change: CheckInChange, since: string) =>
      questions[id].change[change](since),
  },
  /** Every check, to read again. */
  past: {
    title: "Your checks",
    /** `on` is a date, "June 3". */
    next: (on: string) => `The next one is offered around ${on}.`,
    again: "Do a check now",
    changeToday: "Change today’s answers",
  },
};
