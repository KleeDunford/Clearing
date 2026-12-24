/**
 * The short course for a family member or friend (S12, B2). Four lessons, all our own words.
 * People in the examples are invented, and the card says so. Where someone who lives there needs
 * another line than someone who visits, both stand side by side: see supporter/either.
 *
 * "Hoarding disorder" appears once, in supporter-1, which explains it. Nowhere else.
 */
import { CANT_WAIT } from "../help/cant-wait";
import { either, read } from "../supporter/either";
import type { Written } from "../supporter/either";
import { fightWords } from "../supporter/fight";
import { roomWords } from "../supporter/room";
import { choicesFor, OFFERS, PUT_DOWN, visitWords } from "../supporter/visit";
import type { Choice } from "../supporter/visit";
import type { CourseDay } from "./types";

/** What to say for the one they picked, so they don't have to leave the lesson to find it. */
const withWords = (choices: Written<Choice[]>) => {
  const options = (together: boolean) =>
    choicesFor(choices, together).map(({ value, label, say }) => ({
      value,
      label,
      reply: say ? `You could say, “${say}”` : undefined,
    }));
  return either(options(false), options(true));
};
const { ask } = visitWords;

const DAYS: Written<CourseDay>[] = [
  {
    id: "supporter-1",
    audience: "supporter",
    number: 1,
    title: "What is going on",
    summary: "Why letting go is so hard for them, and what you can and can’t change.",
    minutes: 5,
    closing:
      "You know more now about why it’s hard for them, and which half is yours to look after.",
    required: true,
    habit: null,
    cards: [
      {
        id: "supporter-1-c1",
        kind: "insight",
        title: "When a home fills up",
        spot: "shoulder",
        blocks: [
          {
            type: "text",
            text: either(
              "It’s hard to love someone whose home is filling up. You may be worried, angry and tired, all before breakfast. None of that makes you unkind.",
              "It’s hard to share a home that is filling up, with someone you love. You may be worried, angry and tired, all before breakfast. None of that makes you unkind.",
            ),
          },
        ],
        button: "Continue",
        evidence: ["F18"],
      },
      {
        id: "supporter-1-c2",
        kind: "insight",
        title: "They are trying",
        spot: "boots",
        blocks: [
          {
            type: "text",
            text: "Most of us decide about an old magazine in a second. For some people, each one is a hard decision, and letting go of it hurts.",
          },
          {
            type: "text",
            text: "So a full table isn’t one job. It’s a hundred hard decisions, waiting.",
          },
          {
            type: "key",
            text: "What looks like not caring may be someone worn out by deciding.",
          },
        ],
        button: "Continue",
        evidence: ["F8"],
      },
      {
        id: "supporter-1-c3",
        kind: "insight",
        title: "There is a name for it",
        spot: "notebook",
        blocks: [
          {
            type: "text",
            text: "When letting go is so hard that rooms can’t be used, and it causes harm or distress, doctors may call it hoarding disorder. It’s a recognized condition, and there is help for it.",
          },
          {
            type: "text",
            text: "Whether it fits the person you care about is for a professional to say, not you or this app. The name can hurt, so it’s best kept out of arguments. Use the words they use.",
          },
        ],
        button: "Continue",
        evidence: ["F1", "F5", "F9"],
      },
      {
        id: "supporter-1-c4",
        kind: "insight",
        title: "Four reasons to keep",
        spot: "quilt",
        blocks: [
          { type: "text", text: "Behind most things that stay, there is a reason like these:" },
          {
            type: "items",
            items: [
              "Feelings: it comforts me. It’s part of who I am.",
              "Memory: if it goes, I’ll forget.",
              "Control: it’s mine, and I decide.",
              "Not wasting: it’s still good. Someone could use it.",
            ],
          },
          {
            type: "text",
            text: "They are good reasons, held very tightly. You may know one or two of them yourself.",
          },
        ],
        button: "Continue",
        evidence: ["F7"],
      },
      {
        id: "supporter-1-c5",
        kind: "practice",
        title: "Listen for the reason",
        spot: "chairs",
        blocks: [
          {
            type: "pick",
            id: "hears",
            question: "What do you hear most from them?",
            options: [
              {
                value: "memory",
                label: "“That was your grandmother’s.”",
                reply:
                  "That sounds like memory. Asking about the person gets further than asking about the object.",
              },
              {
                value: "responsibility",
                label: "“I might need it one day.”",
                reply:
                  "That sounds like being ready and not wasting. Arguing about the odds rarely helps. “Where would it live?” is easier to answer.",
              },
              {
                value: "control",
                label: "“Don’t touch my things.”",
                reply:
                  "They may be saying: it’s mine, and I decide. Keeping your hands off until you’re asked is the best answer you can give.",
              },
              {
                value: "emotional",
                label: "“I love it. It makes me happy.”",
                reply:
                  "That sounds like feelings. You can agree that it’s lovely and still talk about the path to the door.",
              },
              {
                value: "quiet",
                label: "They don’t talk about it",
                reply:
                  "Shame can make a person go quiet. Time together that has nothing to do with the house may help them talk.",
              },
            ],
          },
        ],
        button: "Continue",
        evidence: ["F7"],
      },
      {
        id: "supporter-1-c6",
        kind: "insight",
        title: "Of two minds",
        spot: "scales",
        blocks: [
          {
            type: "text",
            text: "They may not see the danger you see. Or they may see it, want things to change, and still want to keep everything. Both can be true in the same hour.",
          },
          {
            type: "text",
            text: "When you argue for change, they are left to argue against it. When you ask and listen, there is room for the part of them that wants it too.",
          },
        ],
        button: "Continue",
        evidence: ["F5"],
      },
      {
        id: "supporter-1-c7",
        kind: "insight",
        title: "Your half",
        spot: "path",
        blocks: [
          {
            type: "text",
            text: "You can’t change how they feel about their things, how fast they go, or whether they start.",
          },
          { type: "text", text: "You can change:" },
          {
            type: "items",
            items: [
              "how you talk about it",
              "what you offer to do",
              "how safe they feel with you",
              "what you do with your own time",
            ],
          },
          { type: "key", text: "Look after your half. It matters more than it looks." },
        ],
        button: "Continue",
        evidence: ["F5", "F18"],
      },
      {
        id: "supporter-1-c8",
        kind: "practice",
        title: "More than the house",
        spot: "cup",
        blocks: [
          {
            type: "text",
            text: either(
              "When every visit is about the house, the two of you can get lost behind it. This week, do one ordinary thing together and leave the house out of it.",
              "When every evening is about the house, the two of you can get lost behind it. This week, do one ordinary thing together and leave the house out of it.",
            ),
          },
          {
            type: "write",
            id: "together",
            label: ask.together.label,
            help: either(
              "It goes on your page for the next visit.",
              "It goes on your page for this week.",
            ),
            savesTo: "visit",
            placeholder: either(
              "cards, a walk, a phone call about nothing",
              "breakfast out, a movie, a walk",
            ),
          },
        ],
        button: "Done",
        evidence: ["F18"],
      },
    ],
  },
  {
    id: "supporter-2",
    audience: "supporter",
    number: 2,
    title: "What helps",
    summary: "How to help without deciding for them.",
    minutes: 5,
    closing: "Ask first, think small, and let them decide. That’s most of it.",
    required: false,
    habit: null,
    cards: [
      {
        id: "supporter-2-c1",
        kind: "insight",
        title: "They decide, every time",
        spot: "key",
        blocks: [
          {
            type: "text",
            text: either(
              "Their things, their home, their decision. Even about something small. Even when the answer is keep.",
              "Their things, their decision. Even about something small. Even when the answer is keep. Your own things, and your own side of the room, are yours to decide about in the same way.",
            ),
          },
          {
            type: "text",
            text: "It can be slow to watch. But when you decide for them, the loss is theirs and the choice was yours.",
          },
          { type: "key", text: "Nobody can let go for someone else." },
        ],
        button: "Continue",
        evidence: ["F10", "F11", "F17"],
      },
      {
        id: "supporter-2-c2",
        kind: "insight",
        title: "Safe first",
        spot: "hall",
        blocks: [
          { type: "text", text: "If you can help with one thing, make it one of these:" },
          {
            type: "items",
            items: [
              "a clear way from the bed to the door",
              "nothing on or close to the stove and heaters",
              "smoke alarms that work",
              "a toilet, a sink and a bed they can use",
            ],
          },
          {
            type: "text",
            text: "This is often easier to agree on, too. You’re asking to move things, not to lose them.",
          },
        ],
        button: "Continue",
        evidence: ["F15"],
      },
      {
        id: "supporter-2-c3",
        kind: "howTo",
        title: "Ask before you touch",
        spot: "chairs",
        blocks: [
          {
            type: "text",
            text: either(
              "Before you pick up, move or straighten anything, ask. Every time, even if you’ve known them for forty years.",
              "Before you pick up, move or straighten something of theirs, ask.",
            ),
          },
          {
            type: "items",
            items: [
              "“Is it OK if I move this?”",
              "“Where would you like it?”",
              either("“Want me to hold it while you think?”", undefined),
            ],
          },
          {
            type: "text",
            text: either(
              "If the answer is no, leave it where it is and stay friendly. That builds trust as well.",
              "You live here too, so now and then something has to move first. Then keep it in one pile, and tell them where it is: “Your papers are on the chair, all of them. I needed the table.”",
            ),
          },
        ],
        button: "Continue",
        evidence: ["F7", "F17"],
      },
      {
        id: "supporter-2-c4",
        kind: "howTo",
        title: "If they don’t want to sort",
        spot: "path",
        blocks: [
          {
            type: "text",
            text: "Many people don’t, this year or ever. Then leave the sorting alone. You can still do a lot:",
          },
          {
            type: "items",
            items: [
              "a way to the door they can walk in the dark",
              "a stove with nothing on it",
              either("lunch, a walk, a call about nothing", "lunch, a walk, a movie on the couch"),
            ],
          },
          { type: "text", text: "None of it needs them to agree that there’s a problem." },
        ],
        button: "Continue",
        evidence: ["F5", "F15", "F18"],
      },
      {
        id: "supporter-2-c5",
        kind: "howTo",
        title: "If they do",
        spot: "drawer",
        blocks: [
          {
            type: "items",
            numbered: true,
            items: [
              "Let them pick something small: one bag, one shelf, one corner of the table. Ten minutes is plenty.",
              "Hold up one thing at a time. Ask: “Keep, let go, or not sure yet?” Then wait.",
              "Put it where they say. All three are good answers.",
              "Stop when they want to, even if it’s going well. Offer to carry out what they chose to let go.",
            ],
          },
        ],
        button: "Continue",
        evidence: ["F8", "F10", "F17"],
      },
      {
        id: "supporter-2-c6",
        kind: "insight",
        title: "Let it be quiet",
        spot: "vine",
        blocks: [
          {
            type: "text",
            text: "The hardest part of helping can be saying nothing. They may hold a cup for two minutes and tell you its whole story. Let them. The deciding is happening in there.",
          },
          {
            type: "text",
            text: "If they get upset, you don’t have to fix it. Strong feelings tend to rise and then ease. “I’m here. Take your time” is enough.",
          },
        ],
        button: "Continue",
        evidence: ["F8", "F11"],
      },
      {
        id: "supporter-2-c7",
        kind: "practice",
        title: "Try it: the blue jacket",
        spot: "coat",
        blocks: [
          {
            type: "example",
            title: "An invented example",
            text: "Someone like Sam, your brother, asks you to help. He’s holding a blue jacket that stopped fitting years ago. “I’m not sure,” he says.",
          },
          {
            type: "pick",
            id: "jacket",
            question: "What could you say?",
            options: [
              {
                value: "ask",
                label: "“What would you like to do with it?”",
                reply:
                  "This leaves the decision with Sam, and “not sure yet” is still a fine answer.",
              },
              {
                value: "story",
                label: "“Where did you get it?”",
                reply:
                  "Good, if you both have time. Sometimes the story has to come out before the decision can.",
              },
              {
                value: "fact",
                label: "“You haven’t worn that in years.”",
                reply:
                  "True, and Sam knows it. Now the talk is about who is right. A question keeps it about the jacket.",
              },
              {
                value: "decide",
                label: "“Let it go. You’ll feel better.”",
                reply:
                  "You may be right. But now it’s your decision, not his. A question hands it back.",
              },
            ],
          },
        ],
        button: "Continue",
        evidence: ["F5", "F17"],
      },
      {
        id: "supporter-2-c8",
        kind: "practice",
        title: "Make one small offer",
        spot: "calendar",
        blocks: [
          {
            type: "pick",
            id: "offer",
            question: "Which could you offer this week?",
            savesTo: "visit",
            options: withWords(OFFERS),
          },
          {
            type: "write",
            id: "offerOwn",
            ifPicked: { id: "offer", value: "own" },
            label: ask.offerOwn.label,
            placeholder: "fix the porch light",
            savesTo: "visit",
          },
          {
            type: "text",
            text: either(
              "Say it once, lightly. It goes on your page for the next visit.",
              "Say it once, lightly. It goes on your page for this week.",
            ),
          },
        ],
        button: "Done",
        evidence: ["F18"],
      },
    ],
  },
  {
    id: "supporter-3",
    audience: "supporter",
    number: 3,
    title: "What backfires",
    summary: "Four things that feel like help and make it harder.",
    minutes: 5,
    closing:
      "You know four things that tend to make it harder, and how to mend it if one has happened.",
    required: false,
    habit: null,
    cards: [
      {
        id: "supporter-3-c1",
        kind: "insight",
        title: "When patience runs out",
        spot: "wave",
        blocks: [
          {
            type: "text",
            text: "This lesson is about four things that tend to make it worse. Most people who do them are frightened, worn out, or trying to be kind.",
          },
          {
            type: "text",
            text: "You may have done one or two. That doesn’t make you the villain, and it isn’t too late.",
          },
        ],
        button: "Continue",
        evidence: ["F18"],
      },
      {
        id: "supporter-3-c2",
        kind: "insight",
        title: "A home cleared as a surprise",
        spot: "door",
        blocks: [
          {
            type: "example",
            title: "An invented example",
            text: "Someone like Rosa comes home from the hospital to a bare living room. Her daughter took two days off work to do it. Rosa doesn’t see a gift. She sees that her things are gone, and who took them.",
          },
          {
            type: "text",
            text: "Clearing a home when nobody asked can end their trust in you, and the rooms often fill up again. Deciding is still as hard as it was before.",
          },
        ],
        button: "Continue",
        evidence: ["F17"],
      },
      {
        id: "supporter-3-c3",
        kind: "insight",
        title: "Arguing over objects",
        spot: "scales",
        blocks: [
          {
            type: "text",
            text: "You say the lamp is broken. They say it can be fixed. You say, “When?” Now there are two sides, and their side is the lamp.",
          },
          {
            type: "text",
            text: "Talk about what you both want instead: dinner at the table, a visit from the grandchildren, a safe way out at night.",
          },
          {
            type: "key",
            text: "You can win the argument about the lamp and still lose the evening.",
          },
        ],
        button: "Continue",
        evidence: ["F5"],
      },
      {
        id: "supporter-3-c4",
        kind: "insight",
        title: "Ultimatums",
        spot: "calendar",
        blocks: [
          {
            type: "text",
            text: either(
              "“Clear this by Sunday or I’m not coming back.” A threat may bring a rush of panic. It rarely brings trust, and the next offer of help is harder to accept.",
              "“Clear this by Sunday or I’m leaving.” A threat may bring a rush of panic. It rarely brings trust, and the next offer of help is harder to accept.",
            ),
          },
          {
            type: "text",
            text: either(
              "A limit is different. It’s about what you will do, and you can say it calmly: “I can’t stay over while the hall is blocked. I’d love to take you to lunch.”",
              "A limit is different. It’s about what you will do, and you can say it calmly: “I can’t sleep in here while the bed is full, so I’ll stay at my sister’s tonight. I’ll call you in the morning.”",
            ),
          },
        ],
        button: "Continue",
        evidence: ["F17", "F18"],
      },
      {
        id: "supporter-3-c5",
        kind: "insight",
        title: "Throwing things away in secret",
        spot: "key",
        blocks: [
          {
            type: "text",
            text: "It’s one broken toaster. They’d never know. But people often do know, and from then on, anything they can’t find is something you might have taken.",
          },
          {
            type: "text",
            text: "They may start to guard everything, even what they were nearly ready to let go.",
          },
          { type: "key", text: "Letting go counts when they are the one who chose it." },
        ],
        button: "Continue",
        evidence: ["F7", "F17"],
      },
      {
        id: "supporter-3-c6",
        kind: "howTo",
        title: "If you already did",
        spot: "seedling",
        blocks: [
          { type: "text", text: "Trust can be mended, slowly." },
          {
            type: "items",
            numbered: true,
            items: fightWords.mend.steps,
          },
          { type: "text", text: "They may be angry for a while. That’s allowed." },
        ],
        button: "Continue",
        evidence: ["F17", "F18"],
      },
      {
        id: "supporter-3-c7",
        kind: "practice",
        title: "Try it: the bag by the stove",
        spot: "alarm",
        blocks: [
          {
            type: "example",
            title: "An invented example",
            text: either(
              "You’re visiting someone like your father. A paper bag full of old letters is leaning on the stove. He’s in the other room.",
              "You share a kitchen with someone like your father. A paper bag full of old letters is leaning on the stove. He’s in the other room.",
            ),
          },
          {
            type: "pick",
            id: "stove",
            question: "What could you do?",
            options: [
              {
                value: "ask",
                label: "Tell him, and ask where to put it",
                reply:
                  "This keeps him safe and keeps him in charge. You asked to move it, not to lose it. If a burner is on, move the bag first, then tell him.",
              },
              {
                value: "take",
                label: either(
                  "Take the bag out with you when you leave",
                  "Take the bag out with the trash tonight",
                ),
                reply:
                  "The stove would be safe, and one day he’d look for those letters. Asking takes a minute and keeps his trust.",
              },
              {
                value: "quiet",
                label: "Say nothing and keep the peace",
                reply:
                  "Often that’s wise. Paper on a stove is different, because it’s about fire. A calm word is worth it.",
              },
            ],
          },
        ],
        button: "Continue",
        evidence: ["F15", "F17"],
      },
      {
        id: "supporter-3-c8",
        kind: "practice",
        title: "One thing you won’t do",
        spot: "path",
        blocks: [
          {
            type: "pick",
            id: "putDown",
            question: "Is there one you’d like to leave out this week?",
            savesTo: "visit",
            options: withWords(PUT_DOWN),
          },
          {
            type: "write",
            id: "putDownOwn",
            ifPicked: { id: "putDown", value: "own" },
            label: ask.putDownOwn.label,
            placeholder: either("talk about the garage", "talk about the hall at dinner"),
            savesTo: "visit",
          },
          {
            type: "text",
            text: either(
              "One is enough, and none is fine. It goes on your page for the next visit.",
              "One is enough, and none is fine. It goes on your page for this week.",
            ),
          },
        ],
        button: "Done",
        evidence: ["F17", "F18"],
      },
    ],
  },
  {
    id: "supporter-4",
    audience: "supporter",
    number: 4,
    title: "Looking after yourself",
    summary: "Your own limits, and when to bring in more help.",
    minutes: 6,
    closing: "You have a few ways to say what you can’t do, and people to call.",
    required: false,
    habit: null,
    cards: [
      {
        id: "supporter-4-c1",
        kind: "insight",
        title: "You count too",
        spot: "cup",
        blocks: [
          {
            type: "text",
            text: either(
              "This kind of worry wears people out. You may lie awake, dread the next visit, or feel like the one person who can see the problem.",
              "This kind of worry wears people out. You may lie awake, dread coming home, or feel like the one person who can see the problem.",
            ),
          },
          {
            type: "text",
            text: "You’re allowed to be tired of it. You’re allowed a good day that has nothing to do with it. Resting isn’t giving up on them.",
          },
        ],
        button: "Continue",
        evidence: ["F18"],
      },
      {
        id: "supporter-4-c2",
        kind: "howTo",
        title: "Say your limits kindly",
        spot: "door",
        blocks: [
          {
            type: "text",
            text: "A limit says what you will do. It isn’t a punishment, and it doesn’t need a speech.",
          },
          {
            type: "items",
            items: [
              "“I can help for an hour on Saturdays.”",
              either(
                "“I can’t store any more boxes at my place.”",
                "“I need my half of the bed to stay clear.”",
              ),
              either("“I can’t lend money for this.”", "“I can’t put our money into this.”"),
            ],
          },
          {
            type: "text",
            text: "Say it once, kindly, and keep to it. A limit you keep is easier on both of you than one you shout about.",
          },
        ],
        button: "Continue",
        evidence: ["F18"],
      },
      {
        id: "supporter-4-c3",
        kind: "practice",
        title: "Find yours",
        spot: "scales",
        blocks: [
          {
            type: "twoSides",
            id: "limits",
            left: "I’m glad to",
            right: "I can’t",
            help: either(
              "A few words on each side. They stay on your page, for every visit.",
              "A few words on each side. They stay on your page, week after week.",
            ),
            ideas: {
              left: [
                "Help for an hour on Saturdays",
                "Drop off what they’ve decided to give away",
                "Keep them company while they sort",
              ],
              right: [
                either("Store any more boxes", "Give up my half of the bed"),
                either("Lend money for this", "Put our money into this"),
                "Argue over things",
              ],
            },
            savesTo: "visit",
          },
        ],
        button: "Continue",
        evidence: ["F18"],
      },
      // Only for whoever lives there. A visitor's lesson goes on without it.
      either(undefined, {
        id: "supporter-4-c4",
        kind: "howTo" as const,
        title: "Your half of the home",
        spot: "bed" as const,
        blocks: [
          {
            type: "text" as const,
            text: "Your own shelf, desk and side of the bed are yours to decide about.",
          },
          {
            type: "text" as const,
            text: "Agree on one place that stays clear for both of you: the bed, the table, or the way to the door. And on one box or chair for what lands there again. Then you can move it there yourself, and nobody has to ask each time.",
          },
          {
            type: "write" as const,
            id: "agreed",
            label: ask.agreed.label,
            help: "It stays on your page, week after week.",
            placeholder: "the window end of the table stays clear",
            savesTo: "visit" as const,
          },
        ],
        button: "Continue",
        evidence: ["F15", "F18"],
      }),
      {
        id: "supporter-4-c5",
        kind: "insight",
        title: "When it can’t wait",
        spot: "call",
        blocks: [
          { type: "text", text: "Going at their pace has limits. Get help if:" },
          { type: "items", items: CANT_WAIT },
          {
            type: "text",
            text: either(
              "In danger now: call 911, or the police in their town if you aren’t there. If they talk about not wanting to live, call or text 988 with them.",
              "In danger now: call 911. If they talk about not wanting to live, call or text 988 with them.",
            ),
          },
          { type: "tool", route: "/help", label: "Open Help" },
        ],
        button: "Continue",
        evidence: ["F15", "F24"],
      },
      {
        id: "supporter-4-c6",
        kind: "howTo",
        title: "Ask for help out loud",
        spot: "chairs",
        blocks: [
          {
            type: "text",
            text: "Getting help when someone could be hurt isn’t a betrayal. It lands better when it isn’t a secret.",
          },
          {
            type: "items",
            items: [
              "If it’s safe to, tell them first: “I’m worried about the stove, so I’m going to ask for advice.”",
              "Call the people whose job it is: a doctor, the fire department, or local services for children or older adults.",
              "Ask that they be part of every decision they can be.",
            ],
          },
        ],
        button: "Continue",
        evidence: ["F15", "F17"],
      },
      {
        id: "supporter-4-c7",
        kind: "howTo",
        title: either("If their home is at risk", "If your home is at risk"),
        spot: "letter",
        blocks: [
          {
            type: "text",
            text: "A letter from a landlord or the city can be too frightening to open. Offer to read it together.",
          },
          {
            type: "items",
            numbered: true,
            items: [
              "Find the date, and what exactly they are asking for. Don’t miss a court date.",
              "Call legal aid or a housing advice line before that date. Ask if more time is possible.",
              "Start with the way out, the stove and the heaters.",
            ],
          },
        ],
        button: "Continue",
        evidence: ["F15"],
      },
      {
        id: "supporter-4-c8",
        kind: "insight",
        title: "If it doesn’t change",
        spot: "path",
        blocks: [
          {
            type: "text",
            text: "Some people aren’t ready. Some go slowly, for years. You can be patient and kind and do all of this well, and the rooms may still be full.",
          },
          {
            type: "text",
            text: either(
              "That isn’t your fault, and it isn’t yours to finish. A clear way to the door is real progress. So is a visit where nobody fought.",
              "That isn’t your fault, and it isn’t yours to finish. A clear way to the door is real progress. So is an evening where nobody fought. How long you can live with the rest is yours to decide.",
            ),
          },
          { type: "tool", route: "/share/room", label: roomWords.title },
        ],
        button: "Continue",
        evidence: ["F9", "F15", "F18"],
      },
      {
        id: "supporter-4-c9",
        kind: "practice",
        title: "Someone for you",
        spot: "shoulder",
        blocks: [
          {
            type: "text",
            text: "Pick one person who can hear how this is for you. A friend, a sister, your own doctor.",
          },
          {
            type: "write",
            id: "myPerson",
            label: "Someone I can talk to",
            help: "A name is enough. It will be there in Help, and after a fight.",
          },
        ],
        button: "Done",
        evidence: ["F18"],
      },
    ],
  },
];

/** The four lessons for someone who visits, or for someone who lives there. */
export const supporterDays = (together: boolean) =>
  DAYS.map((day) => read(day, together) as CourseDay);
