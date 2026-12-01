# Hoarding disorder: what the research says, and what it means for Clearing

Written 2026-12-01 for Phase 1. Each finding has a code (F1…), the evidence, and the design implication (→). Citations are listed at the end with a link where one was found. **Verification:** citations marked ✓ had their source page located during this research; the rest are standard references in the field given from knowledge and should be checked against the paper before any number is used in product copy or marketing (see A1 in `docs/design/system.md`).

## 1. What hoarding disorder is

**F1 · Definition.** Hoarding disorder (HD) became its own diagnosis in DSM-5 (2013): persistent difficulty discarding possessions regardless of their value, a perceived need to save them and distress at discarding, which leads to clutter that stops living areas being used as intended and causes distress or impairment. DSM-5 adds two specifiers: *with excessive acquisition* and insight level (good/fair, poor, absent/delusional) [C1].
→ The three targets of the app are the three parts of the disorder: **bringing less in**, **letting go**, and **living space restored**. Everything else serves those.

**F2 · How common.** A meta-analysis of 12 studies estimated pooled prevalence at about 2.5% [C2 ✓]. Hoarding is more common than OCD and is under-treated.
→ Large audience; most people will never see a specialist. A self-help product fills a real gap, which is exactly the role *Buried in Treasures* groups were created for (F12).

**F3 · Onset and course.** Symptoms usually begin in adolescence (often ages 11–15) and are chronic, with severity tending to rise each decade; most people seeking help are in middle or later life [C3].
→ Design for adults 40–75 by default, matching Dashwood's accessibility minimums (large type, plain language, no time pressure). Expect long-term use: recovery is a slope, not a finish line.

**F4 · Acquiring is part of it for most people.** Most people with HD (roughly 80–90% in clinical samples) also acquire excessively, by buying and often by collecting free things: curbside items, giveaways, samples [C4 ✓].
→ Dashwood's Check carries over almost directly, but it must cover **free items** too. Money-based reframes (relative cost) do not work on a free item, so Clearing adds **space cost** and **time cost** (F16).

**F5 · Insight is often limited, and ambivalence is the norm.** Family members rate insight lower than the person does; many people do not see the clutter as a problem, or see it and still feel strongly about each object [C5]. Treatment manuals therefore start with motivational interviewing [C6, C7].
→ The onramp and Day 2 of the course work on **values and ambivalence** first, not on rules. The app never argues; it asks. Copy is never shaming.

**F6 · Comorbidity.** About half of people with HD also meet criteria for major depression; anxiety disorders and attention problems (inattention) are common [C8].
→ Rewards must never punish (no streak loss, no lost progress; Dashwood already rules this out). Short sessions, reminders that can be snoozed, and a visible way to crisis resources. Low mood days still count if the person journals.

**F7 · Beliefs about possessions.** The Saving Cognitions Inventory measures four kinds of belief that drive saving: **emotional attachment** (comfort, identity), **memory** (the object holds the memory; fear of forgetting), **control** (others must not touch my things) and **responsibility** (not wasting, being prepared, "it could be useful") [C9].
→ These four are the backbone of **Reframing** in Clearing: each reframing card and each insight is tagged with the belief it addresses, so the app can learn which beliefs drive which person (Awareness) and offer the matching reframe.

**F8 · Information-processing and decision-making differences.** People with HD show difficulty with categorising, deciding and attention, and brain-imaging work found unusual activity in decision-related regions (anterior cingulate, insula) specifically when deciding about their own possessions [C10]. Older adults with HD show executive-function difficulties [C11].
→ Keep decisions small: one item, one shelf, one bag. Offer few choices per screen. Provide **simple categories and a "where it goes" plan** so each decision is lighter. Make "not sure yet" a valid answer with a set place to go (the Maybe box, with a revisit date).

## 2. What helps

**F9 · CBT for hoarding works, with moderate gains.** A meta-analysis of 10 studies (232 people) found large pre-to-post improvement in hoarding severity; difficulty discarding improved most, then acquiring and clutter. Only about a quarter to a third of people reached clinically significant improvement by the end of treatment [C12]. A waitlist-controlled trial of the individual CBT manual showed clear benefit over waitlist [C13], as did a group CBT trial [C14 ✓].
→ The core techniques are proven, but progress is partial and slow. Clearing must **reward effort and practice, not results**, and must keep people going for months.

**F10 · The ingredients of CBT for hoarding.** The Steketee and Frost model combines: motivational interviewing; psychoeducation and a personal model of the problem; goal-setting around values; **skills for organising and decision-making**; **graded exposure to sorting and discarding**; **graded exposure to not acquiring** (going to triggers and leaving empty-handed); cognitive restructuring of beliefs about objects; and relapse prevention [C6, C7].
→ This list is the feature map. Each ingredient gets a course module and a tool (see system.md §3).

**F11 · Exposure and behavioural experiments.** Sorting and discarding are treated as exposure: the person predicts how distressed they will be, discards, and tracks distress as it falls. Predictions are usually worse than reality [C6, C7].
→ The **Sort session** asks for a predicted discomfort score before, a peak score during, and a score at the end. Over time the app shows the person their own gap between predicted and actual discomfort. That gap is the most persuasive reframe we have, because it is theirs.

**F12 · Self-help groups and peers work.** *Buried in Treasures* (BIT) facilitated support groups, run by non-clinicians over about 13–20 sessions, reduced hoarding severity in a waitlist-controlled trial [C15]. A later trial found peer-facilitated BIT groups were not inferior to psychologist-led group CBT [C16 ✓].
→ Strong evidence that a **structured, non-clinician programme** helps. Clearing's course is modelled on BIT's sequence. Peer support is a candidate Phase 3 feature (Q6).

**F13 · Online and remote delivery is feasible.** An internet self-help group (D.I.T.C.H.) produced modest improvement [C17 ✓]. Group CBT with between-session internet clinician support was feasible and acceptable [C18 ✓].
→ Digital delivery is plausible, but evidence for a standalone app is thin. Clearing should measure outcomes from day one (F20) and say plainly in its copy that it is self-help.

**F14 · Older adults: add skill-building.** CREST (cognitive rehabilitation for planning, categorising and attention, followed by exposure and sorting) beat case management for adults 60+ [C19 ✓].
→ Add short **skill practice** for categorising and planning (for example, "make three piles from these photos"), especially early in the course, before heavy sorting.

**F15 · Harm reduction when change is slow.** For people not ready to discard much, harm-reduction approaches put safety first: clear exits and paths, a usable kitchen and bathroom, fire and fall risk, rather than an uncluttered home [C20].
→ The first goals Clearing suggests are **safety goals** (a clear path to the door, a usable stove, a clear bed). Progress on these counts as progress, even if few things leave.

**F16 · Questions before acquiring.** *Buried in Treasures* gives a list of questions to ask before getting something: Do I already have something like it? Will I use it soon? Do I have a specific place to put it? Is it really valuable, or does it only feel so right now? Could I get it later if I need it? [C7].
→ These map onto Dashwood's Check necessity questions almost one for one. Clearing's **Pause** uses them, plus "where will it live?" (space cost) and "how long will it take to deal with?" (time cost).

**F17 · Forced clean-outs backfire.** Clean-outs done to a person, without their decisions, cause distress, damage trust, and are usually followed by rapid re-accumulation [C20, C21].
→ The app never sets item-count targets, never rewards volume discarded, and gives support people guidance that says the same.

**F18 · Family and support people matter.** Family members carry heavy burden and frustration; guidance for them stresses harm reduction, motivation, and not taking over [C20].
→ An optional **support person** role (Phase 2+): they get their own short course and can send encouragement, but see only what the person chooses to share.

## 3. What to watch out for

**F19 · Collecting is a risk in itself.** Dashwood's Garden is a collection game modelled on Neko Atsume. For people with HD, a collection mechanic may feed the urge to acquire and keep (this is our inference; we found no study testing it).
→ Clearing's incentive is **space and hosting, not owning**: the clearing has limited room, things in it are passed on to visitors, and the reward is who comes, not what you keep. See system.md §5. This is a hypothesis to test (R2).

**F20 · Validated measures exist.** The Saving Inventory-Revised (23 items: clutter, difficulty discarding, acquiring) [C22], the Hoarding Rating Scale (5 items) [C23] and the Clutter Image Rating (nine photos per room, pick the closest) [C24] are standard.
→ Clearing offers a monthly self-check with the HRS-style questions and a CIR-style picture rating per room, private to the person. Licensing for each instrument must be checked before use (Q4).

## Citations

| Code | Reference | Link |
|---|---|---|
| C1 | American Psychiatric Association (2013). *Diagnostic and Statistical Manual of Mental Disorders* (5th ed.), Hoarding Disorder 300.3 (F42). | [APA patient page](https://psychiatry.org/patients-families/hoarding-disorder) |
| C2 ✓ | Postlethwaite, A., Kellett, S., & Mataix-Cols, D. (2019). Prevalence of hoarding disorder: a systematic review and meta-analysis. *Journal of Affective Disorders*, 256, 309–316. | [PubMed 31200169](https://pubmed.ncbi.nlm.nih.gov/31200169/) |
| C3 | Grisham, J. R., Frost, R. O., Steketee, G., Kim, H.-J., & Hood, S. (2006). Age of onset of compulsive hoarding. *Journal of Anxiety Disorders*, 20, 675–686. | |
| C4 ✓ | Frost, R. O., Tolin, D. F., Steketee, G., Fitch, K. E., & Selbo-Bruns, A. (2009). Excessive acquisition in hoarding. *Journal of Anxiety Disorders*, 23, 632–639. | [PMC2735347](https://pmc.ncbi.nlm.nih.gov/articles/PMC2735347) |
| C5 | Tolin, D. F., Fitch, K. E., Frost, R. O., & Steketee, G. (2010). Family informants' perceptions of insight in compulsive hoarding. *Cognitive Therapy and Research*, 34, 69–81. | |
| C6 | Steketee, G., & Frost, R. O. (2014). *Treatment for Hoarding Disorder: Therapist Guide* (2nd ed.). Oxford University Press. | |
| C7 | Tolin, D. F., Frost, R. O., & Steketee, G. (2014). *Buried in Treasures: Help for Compulsive Acquiring, Saving, and Hoarding* (2nd ed.). Oxford University Press. | |
| C8 | Frost, R. O., Steketee, G., & Tolin, D. F. (2011). Comorbidity in hoarding disorder. *Depression and Anxiety*, 28, 876–884. | |
| C9 | Steketee, G., Frost, R. O., & Kyrios, M. (2003). Cognitive aspects of compulsive hoarding. *Cognitive Therapy and Research*, 27, 463–479. | |
| C10 | Tolin, D. F., Stevens, M. C., Villavicencio, A. L., et al. (2012). Neural mechanisms of decision making in hoarding disorder. *Archives of General Psychiatry*, 69, 832–841. | |
| C11 | Ayers, C. R., Wetherell, J. L., Schiehser, D., et al. (2013). Executive functioning in older adults with hoarding disorder. *International Journal of Geriatric Psychiatry*, 28, 1175–1181. | |
| C12 | Tolin, D. F., Frost, R. O., Steketee, G., & Muroff, J. (2015). Cognitive behavioral therapy for hoarding disorder: a meta-analysis. *Depression and Anxiety*, 32, 158–166. | [PubMed 25639467](https://pubmed.ncbi.nlm.nih.gov/25639467/) |
| C13 | Steketee, G., Frost, R. O., Tolin, D. F., Rasmussen, J., & Brown, T. A. (2010). Waitlist-controlled trial of cognitive behavior therapy for hoarding disorder. *Depression and Anxiety*, 27, 476–484. | |
| C14 ✓ | Tolin, D. F., Wootton, B. M., Levy, H. C., et al. (2019). Efficacy and mediators of a group cognitive-behavioral therapy for hoarding disorder: a randomized trial. *Journal of Consulting and Clinical Psychology*, 87, 590–602. | [UTS repository](https://opus.lib.uts.edu.au/handle/10453/135212) |
| C15 | Frost, R. O., Ruby, D., & Shuer, L. J. (2012). The Buried in Treasures Workshop: waitlist control trial of facilitated support groups for hoarding. *Behaviour Research and Therapy*, 50, 661–667. | |
| C16 ✓ | Mathews, C. A., Mackin, R. S., Chou, C.-Y., et al. (2018). Randomised clinical trial of community-based peer-led and psychologist-led group treatment for hoarding disorder. *BJPsych Open*, 4, 285–293. | [PMC6066983](https://pmc.ncbi.nlm.nih.gov/articles/PMC6066983) |
| C17 ✓ | Muroff, J., Steketee, G., Himle, J., & Frost, R. (2010). Delivery of internet treatment for compulsive hoarding (D.I.T.C.H.). *Behaviour Research and Therapy*, 48, 79–85. | [PubMed 19800051](https://pubmed.ncbi.nlm.nih.gov/19800051/) |
| C18 ✓ | Ivanov, V. Z., Enander, J., Mataix-Cols, D., et al. Enhancing group cognitive-behavioral therapy for hoarding disorder with between-session internet-based clinician support: a feasibility study. | [PMC6686153](https://pmc.ncbi.nlm.nih.gov/articles/PMC6686153) |
| C19 ✓ | Ayers, C. R., Dozier, M. E., Twamley, E. W., et al. (2018). Cognitive Rehabilitation and Exposure/Sorting Therapy (CREST) for hoarding disorder in older adults: a randomized clinical trial. *Journal of Clinical Psychiatry*, 79(2), 16m11072. | [Journal page](https://www.psychiatrist.com/jcp/mental/crest-for-hoarding-disorder-in-older-adults/) |
| C20 | Tompkins, M. A., & Hartl, T. L. (2009). *Digging Out: Helping Your Loved One Manage Clutter, Hoarding, and Compulsive Acquiring*. New Harbinger. | [Tompkins keynote (PDF)](https://admin.masshousing.com/-/media/Files/Housing-Stability/Hoarding/2014-Conference/Tompkins_Keynote_Engaging-People-Who-Hoard.pdf) |
| C21 | Bratiotis, C., Schmalisch, C. S., & Steketee, G. (2011). *The Hoarding Handbook: A Guide for Human Service Professionals*. Oxford University Press. | |
| C22 | Frost, R. O., Steketee, G., & Grisham, J. (2004). Measurement of compulsive hoarding: Saving Inventory-Revised. *Behaviour Research and Therapy*, 42, 1163–1182. | |
| C23 | Tolin, D. F., Frost, R. O., & Steketee, G. (2010). A brief interview for assessing compulsive hoarding: the Hoarding Rating Scale-Interview. *Psychiatry Research*, 178, 147–152. | |
| C24 | Frost, R. O., Steketee, G., Tolin, D. F., & Renaud, S. (2008). Development and validation of the Clutter Image Rating. *Journal of Psychopathology and Behavioral Assessment*, 30, 193–203. | |

Other pages found during the search: [Boston University Hoarding Research Team](https://www.bu.edu/ssw/research/hoarding/), [systematic review of CBT for HD (PubMed 26795499)](https://pubmed.ncbi.nlm.nih.gov/26795499/), [CREST trial registration](https://clinicaltrials.gov/study/NCT01227057), [peer vs psychologist trial registration](https://clinicaltrials.gov/study/NCT02040805).
