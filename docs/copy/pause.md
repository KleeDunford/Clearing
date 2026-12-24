# Something is tempting me

The words are in `packages/content/src/pause`. This page is made from them by `pnpm copy`, so change them there.

## Flow words

- **next:** Continue
- **skip:** Skip
- **resume:**
  - **body:** You stopped part of the way through.
  - **carry on:** Continue
  - **start over:** Start over
- **close:**
  - **title:** Stop here?
  - **body:** If you save it for later, it opens at the same place.
  - **keep:** Save it for later
  - **leave:** Leave without saving
  - **stay:** Continue

## On day

- today
- tomorrow
- on {date}

## Price label

- **price label:** ${/\B(?=(\d{3})+$)/g}{.{cents}}

## With price

- **with price:** {name}, {price}

## Place labels

- **shop:**
  - **label:** In a store
- **online:**
  - **label:** Online store
- **curbside:**
  - **label:** By the curb
- **home:**
  - **label:** At home
- **post:**
  - **label:** Marketplace or free post
- **thrift:**
  - **label:** Thrift store or yard sale
- **free table:**
  - **label:** Free table or giveaway
- **person:**
  - **label:** Someone is offering it
- **other:**
  - **label:** Somewhere else

## Route labels

- **bought:**
  - **label:** I’d buy it
- **free:**
  - **label:** It’s free
- **gift:**
  - **label:** It’s a gift
- **found:**
  - **label:** I found it

## Feeling labels

- **calm:**
  - **label:** Calm
- **hopeful:**
  - **label:** Hopeful
- **proud:**
  - **label:** Proud
- **tired:**
  - **label:** Tired
- **lonely:**
  - **label:** Lonely
- **anxious:**
  - **label:** Anxious
- **sad:**
  - **label:** Sad
- **angry:**
  - **label:** Angry
- **ashamed:**
  - **label:** Ashamed
- **bored:**
  - **label:** Bored
- **overwhelmed:**
  - **label:** Overwhelmed
- **irritated:**
  - **label:** Irritated

## Answer labels

- **yes:**
  - **label:** Yes
- **no:**
  - **label:** No
- **unsure:**
  - **label:** Not sure

## Length labels

- **full:**
  - **label:** A few more questions
  - **detail:** One at a time. You can skip any.
- **trip:**
  - **label:** Practice trip
  - **detail:** Go, look, and leave with empty hands.

## Outcome labels

- **left:**
  - **label:** Leave it
- **waiting:**
  - **label:** Wait
- **took:**
  - **label:** Get it

## Pause words

- **next:** Continue
- **skip:** Skip
- **resume:**
  - **body:** You stopped part of the way through.
  - **carry on:** Continue
  - **start over:** Start over
  - **title:** You started one before
- **start:**
  - **title:** Something is tempting me
  - **lede:** Take a minute before it comes home. You can still get it.
  - **more title:** If you have more time
  - **carry on:** Continue the one you started
  - **another:** Something else: where would it live?
  - **start another:** Start a new one
- **to choice:** I’ve decided
- **to talk:** Think a bit longer
- **item:**
  - **title:** What is it?
  - **item label:** The thing
  - **item placeholder:** Such as a lamp
  - **place label:** Where are you?
  - **route label:** How would it come in?
  - **more:** Add a price or a photo
  - **price label:** Price
  - **price needs:** Type the price as a number, like 12.50, or leave it blank.
- **spot:**
  - **title:** Where would it live?
  - **help:** Picture the exact spot. Is it empty right now?
  - **choice label:** Is there a spot for it?
  - **choices:**
    - **yes:**
      - **label:** Yes, and it’s empty
    - **no:**
      - **label:** There’s no empty spot yet
    - **unsure:**
      - **label:** I’m not sure
  - **spot label:** Which spot?
  - **spot placeholder:** Such as the hall hook
  - **lost:** Is it to replace something you lost?
  - **lost said:** Of course you’d want it back.
- **questions:**
  - **ask:**
    - **already have:** Do you already have something like it?
    - **use soon:** Will you use it in the next month?
    - **where live:** Is there an empty spot for it?
    - **can pay:** Can you pay for it without borrowing?
    - **get later:** Could you get one later if you needed it?
    - **which room:** Which room would it go in?
    - **helps goal:** Would it help with this?
    - **replaces lost:** Is it to replace something you lost?
  - **no room:** None of these
- **verdict:**
  - **reasons label:** What you said
  - **because label:** Because you said
  - **reasons:**
    - **use soon:** You’d use it in the next month.
    - **has spot:** There’s an empty spot for it.
    - **none like it:** You don’t have one like it.
    - **helps goal:** It would help with the room.
    - **have one:** You already have something like it.
    - **not soon:** You don’t expect to use it in the next month.
    - **no spot:** There’s no empty spot for it yet.
    - **can get later:** You could get one later.
    - **cant get later:** You don’t think you could get one later.
    - **not goal:** It wouldn’t help with the room.
    - **can pay:** You can pay for it without borrowing.
    - **cant pay:** You’d have to borrow to pay for it.
    - **replaces lost:** It would replace something you lost.
- **urge:**
  - **title:** How strong is the pull?
  - **help:** There’s no right number.
  - **rating label:** The pull right now
  - **low:** no pull
  - **high:** as strong as it gets
  - **beliefs label:** What is it about? Pick any that fit.
  - **feeling label:** How are you feeling?
- **reframes:**
  - **title:** Another way to look at it
  - **helps:** This one helps
  - **another:** Show me another
  - **more:** Find more like these
- **ride:**
  - **title:** Ride it out
  - **lines:**
    - A pull is a bit like a wave. It builds, it peaks, and it usually starts to ease, even if you do nothing about it.
    - Put the thing down, or look away from the screen. Let your shoulders drop.
    - Breathe out slowly. Notice where in your body you feel the pull, and let it be there.
    - There’s no clock here. Stay as long as you want.
  - **another:** Show me another
  - **ready:** I’m ready
- **urge again:**
  - **title:** How strong is it now?
  - **help:** Lower, the same or higher: all three are useful to know.
  - **rating label:** The pull now
  - **before:** Before
  - **now:** Now
  - **eased:** It got smaller with a little time.
- **choice:**
  - **title:** What will you do?
  - **label:** What will you do?
  - **wait label:** When do you want to choose?
  - **days:**
    - **today:** Later today
    - **tomorrow:** Tomorrow
    - **week:** In a week
  - **own date:** Pick a day
  - **date label:** The day
  - **note label:** A note to yourself for that day
  - **note placeholder:** Such as measure the shelf first
  - **save:** Save
  - **missing:** Pick one first, and then save.
  - **missing date:** Pick a day first, and then save.
- **notes:**
  - **item label:** What was it?
  - **item help:** You can leave this blank.
  - **place label:** Where were you?
  - **took:**
    - **item label:** What is it?
    - **item help:** You can leave this blank.
    - **place label:** Where were you?
  - **waiting:**
    - **item label:** What is it?
    - **item help:** So you know it when it comes back. You can leave this blank.
    - **place label:** Where is it?
- **rule offer:**
  - **label:** A rule for next time, if you like
  - **rules:**
    - **online:** Things wait in the cart until morning.
    - **night:** What I want at night waits until morning.
  - **save:** Make this my rule
  - **said:** Your rule is saved. You’ll see it next time something tempts you.
- **make room:**
  - **label:** What would have to leave first?
  - **placeholder:** Such as the old lamp
  - **plan:** Plan for it to leave
  - **said:** It leaves tomorrow. You’ll find it under What’s waiting.
  - **undo:** Take it off the plan

## Choice title

- Your answers lean toward {buying/getting} it
- Your answers lean toward {not buying/leaving} it
- Your answers go both ways

## Trip words

- **to choice:** I’m done here
- **trip:**
  - **title:** A practice trip
  - **help:** Practice wanting something and leaving it.
  - **steps:**
    - Pick a place that pulls at you a little, not the hardest one.
    - Leave your cards and big bags at home, if that helps.
    - Look at whatever you like. Pick things up. Notice the pull.
    - Leave with what you came with.
  - **place label:** Where will you go?
  - **next:** I’m there
- **urge:**
  - **title:** How strong is the pull here?
  - **help:** There’s no right number.
  - **rating label:** The pull right now
  - **low:** no pull
  - **high:** as strong as it gets
  - **beliefs label:** What is it about? Pick any that fit.
  - **feeling label:** How are you feeling?
- **ride:**
  - **title:** Stay with it, then go
  - **lines:**
    - Stand near the thing that pulls the most. You don’t have to argue with it.
    - Breathe out slowly. Let the pull be there without doing anything about it.
    - When you’re ready, walk out. Slowly is fine.
  - **another:** Show me another
  - **ready:** I’m outside
- **urge again:**
  - **title:** How strong is it now you’re outside?
  - **help:** Lower, the same or higher: all three are useful to know.
  - **rating label:** The pull now
  - **before:** Before
  - **now:** Now
  - **eased:** It got smaller with a little time.
- **choice:**
  - **title:** How did it end?
  - **label:** How did it end?
  - **wait label:** When do you want to choose?
  - **own date:** Pick a day
  - **date label:** The day
  - **note label:** A note to yourself for that day
  - **note placeholder:** Such as measure the shelf first
  - **save:** Save
  - **missing:** Pick one first, and then save.
  - **missing date:** Pick a day first, and then save.
  - **item label:** What caught your eye?

## Pause finish

- Empty hands, on purpose
- You went, you looked, and you left with what you came with.
- If it still tugs at you tonight, that’s normal. Notice how it is by tomorrow.
- Something came home
- You went, you looked, and you noticed how it happened. That’s worth as much as empty hands.
- Give it a place, and enjoy it.
- You didn’t buy it
- You left it
- If it tugs at you later on, that’s normal. It’s often quieter by tomorrow.
- It can wait
- It comes back {wait until/today}. You’ll find it under What’s waiting.
- It’s coming home
- {When it comes, take/Take} it straight to its spot: {home spot}.
- {When it comes, give/Give} it a place first.
- It’s coming home
- {line} Then enjoy it.

## Pause finish done

- **pause finish done:** Done

## Pause finish waiting

- **pause finish waiting:** See what’s waiting

## Seen at

- **shop:** in a store
- **online:** in an online store
- **post:** in a post online
- **thrift:** at a thrift store or yard sale
- **curbside:** by the curb
- **free table:** at a giveaway
- **person:** that someone offered
- **home:** at home
- **other:** you saw

## No name at

- **no name at:** Something {place/other}

## Waiting words

- **title:** What’s waiting
- **due title:** Ready to decide
- **later title:** To decide later
- **leaving title:** On its way out
- **boxes title:** Maybe boxes
- **seen:**
  - Offered {day}.
  - Seen {day}{, {place}}.
- **comes up:** Comes back {date}.
- **your note:** Your note
- **you said:** What you said
- **in the way:**
  - you’d have to borrow to pay for it
  - there’s no empty spot for it yet
  - You said {said , and}.
- **ask:** Do you still want it?
- **left:** No, leave it
- **took:** Yes, get it
- **online:**
  - **left:** No, don’t buy it
  - **took:** Yes, buy it
- **gone:** It’s gone already
- **not today:** Not today
- **longer:** Pick another day
- **undo:** Undo
- **done:**
  - **left:** You gave it time, and it stays where it is.
  - **took:** You gave it time, and you still want it.
  - **gone:** Then there’s nothing left to decide.
  - **not today:** That’s fine. It will be here tomorrow.
  - **longer:** It comes back {date}.
- **empty:**
  - **title:** Nothing is waiting
  - **body:** What you’re not sure about, what’s going to leave the house and your Maybe boxes are listed here, each with its day.

## Pieces used inside the lines above

- Don’t buy it
- Buy it
- I left with empty hands
- Something came with me
- You said there’s an empty spot for it: {spot}.
- You said there’s an empty spot for it.
- You said there’s no empty spot for it yet.
- You weren’t sure where it would live.
- You said it would replace something you lost.
- {d}:{d}
- today after {from}
- yesterday
