# AI tutor: product vision

Status: discovery, for decision. No implementation has started.
Date: 22 December 2026

## Summary

**Recommendation.** Build a tutor that asks you to guess before it explains. The tutor is a character called **Ravel** (working name): one red thread that bends itself into every diagram. Your marks are a blue thread. The space between the two is the lesson.

**Why this and not "an AI that draws".** An AI that talks while it draws is no longer rare. Sketchd, SketchMind and Brilliant's Koji all do a version of it, and there is an MIT-licensed open-source one. In most of them the AI makes the first mark. In ours, you do.

**Where to start.** Probability and data, for adults. Confident wrong guesses are common there, and the browser can compute the correct picture exactly.

**What the codebase gives us.** Sign-in, database, payments, video and UI primitives are reusable. The learning part is not: today, "learning" means that a video ended. The app also has several defects to fix first (section 1.5).

**Decisions needed from you** are in section 12.

### How sure we are

| Label | Meaning |
|---|---|
| **Verified** | Seen in the code, in a running build, or on the vendor's public site |
| **Evidence** | Published research, linked |
| **Hypothesis** | Our judgement. A phase of the roadmap tests it |

No user research has been done. Everything about what users want is a hypothesis.

---

## 1. Existing application audit

### 1.1 What it is

Learnify is a course marketplace, built from a "Build an LMS" tutorial (see `README.md`). A creator uploads video chapters and sets a price. A student buys the course, watches, and marks chapters complete. There is no AI, quiz, exercise or voice in the code.

It is about 6,900 lines of TypeScript in 10 commits, the last from March 2024.

### 1.2 Architecture

| Layer | Today |
|---|---|
| Framework | Next.js 16.0.1 (App Router), React 19.2, TypeScript 5.2 |
| UI | Tailwind 3.3, shadcn/ui on Radix, lucide icons, Inter |
| Data | PostgreSQL through Prisma 5, 8 models |
| Auth | Clerk 6, enforced in `proxy.ts` |
| Media | UploadThing for files, Mux for video |
| Payments | Stripe one-time checkout, in INR |
| State | Server components, axios to route handlers, one Zustand store (confetti) |

The dependency upgrade (Next 13 to 16, React 18 to 19, MySQL to PostgreSQL) is **not committed**. It touches 41 tracked files.

### 1.3 User journeys

**Student:** sign in → dashboard (in progress / completed) → browse by category → open a free chapter or buy → watch → chapter completes when the video ends or a button is pressed → confetti after the last chapter.

**Creator:** create a course → title, description, image, category, price, attachments → add chapters, reorder by drag and drop → upload video → publish → see revenue by course.

**Visitor:** none. Every page except sign-in and sign-up requires an account.

### 1.4 Strengths to keep

- A complete creator flow, with publish checks.
- Clear ownership checks on creator routes.
- Free preview chapters, a good "try before you pay" idea.
- Small, readable code with consistent patterns.
- Accessible Radix primitives.

### 1.5 Problems found

I built a throwaway copy to check health. The production build and type check pass. These problems remain:

| # | Problem | Status | Effect |
|---|---|---|---|
| 1 | `search/page.tsx` spreads `searchParams` without `await`. In Next 16 it is a Promise | Verified in a probe build | Search and category filters do nothing |
| 2 | `react-quill` calls `findDOMNode`, which React 19 removed | Verified: the page crashes | Creators cannot edit course chapter descriptions |
| 3 | Course search uses `contains` without `mode: "insensitive"` | From Prisma docs | After the move to PostgreSQL, "react" will not match "React" |
| 4 | `courses/[courseId]/page.tsx` reads `chapters[0].id` with no check | Code reading | Crash when a course has no published chapter |
| 5 | `getProgress` divides by the chapter count | Code reading | `NaN` progress for an empty course |
| 6 | Stripe webhook uses `purchase.create` | Code reading | A repeated event hits the unique key, returns 500, and Stripe retries |
| 7 | `preview.tsx` renders stored HTML with no sanitizing | Code reading | Script injection risk. Must never receive AI output |
| 8 | Progress route does not check for a purchase | Code reading | Any signed-in user can mark any chapter complete |
| 9 | Course `PATCH` passes the whole request body to Prisma. Chapter `PATCH` removes only `isPublished` | Code reading | A creator can publish a course by `PATCH` and skip the publish checks |
| 10 | Mux videos use a public playback policy | Code reading | A paid video plays for anyone with its ID |
| 11 | `npm run lint` calls `next lint`, which Next 16 removed. ESLint 9 also rejects `.eslintrc.json` | Verified | No linting |
| 12 | No tests, no CI, no Prisma migrations, three lockfiles | Verified | No safety net for a pivot |
| 13 | Stripe keys are absent from `.env.local` | Verified | Checkout cannot run locally |

The README is also out of date (Next 13, MySQL).

### 1.6 Reuse, evolve, replace

| Reuse | Evolve | Replace |
|---|---|---|
| Clerk auth and `proxy.ts` | Proxy: add public routes, so people can try before sign-up | Dashboard as the home screen |
| Prisma, PostgreSQL | Schema: add learning models beside the course models | Completion percentage as the measure of learning |
| shadcn/Radix primitives | Theme tokens in `globals.css` | Inter, slate/sky palette, gradient logo |
| zod, Zustand, react-hook-form | Stripe: add subscriptions beside one-time purchases | Confetti as the only reward |
| Mux, UploadThing, creator studio | Creator studio: later, a tool to author Ravel lessons | `react-quill` |

**Existing courses stay.** They move under a "Library" link and keep working. Nothing is deleted until you confirm whether real customers use them.

---

## 2. Product vision and positioning

> **Guess first. Then see.**

**Vision.** A companion that makes you curious about the gap between what you thought and what is true.

**Positioning.** For adults who passed the exam but never really got the idea, Ravel is a learning companion that starts from *your* guess. Chatbots answer you. Drawing tutors show you. Ravel finds out what you think, lets you test it, then explains only the part you had wrong.

### Principles

1. **The learner makes the first mark.** No explanation comes before an attempt, even a wild one. "No idea" is a valid attempt.
2. **Wrong is interesting.** A confident wrong guess is the best thing that can happen in a lesson.
3. **The character is the diagram.** Ravel does not stand beside the content. It becomes the content.
4. **Under 40 words, then a turn for you.** Nobody reads a wall of text here.
5. **Every lesson ends.** There is no infinite feed.
6. **Understanding is shown, not claimed.** An idea counts only when you explain it and still have it a week later.

### Why guess first: the evidence

| Finding | What it means for us |
|---|---|
| In a [field experiment with almost 1,000 students](https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html), open GPT-4 access improved practice, then cut unassisted exam grades by 17%. A guarded version largely removed the harm, but exam scores were about the same as with no AI | Giving answers can hurt. Guardrails alone are not a benefit. We must measure unassisted results |
| [High-confidence errors are corrected more readily than low-confidence ones, but they tend to return after a week](https://pubmed.ncbi.nlm.nih.gov/21989771/) | Ask for confidence. Come back to the idea later |
| [Prompts to self-explain](https://doi.org/10.1007/s10648-018-9434-x) have a mean effect of g = 0.55 across 64 reports | Make "tell it back" a core step |
| [Teaching after study](https://doi.org/10.1007/s10648-024-09871-4) has g = 0.27 overall, and 0.48 when learners expect to teach | Say at the start that you will explain it back |
| Students [worked harder for a teachable agent](https://link.springer.com/doi/10.1007/s10956-009-9180-4) than for themselves. The effect was strongest in lower achievers | Let the learner correct the tutor |

These studies support the ingredients. None of them tests our exact combination, so that remains a hypothesis. I read abstracts and summaries, not the full papers.

---

## 3. Target users and learning scenarios

### Who

| | User | Need | Priority |
|---|---|---|---|
| **A** | **The "passed but never got it" adult.** 18 to 35, student or early career | "I can use the formula. I don't know why it works" | Launch |
| **B** | **The returner.** Needs data, maths or code for a new job | Rebuild foundations without shame | Launch |
| **C** | **The curious.** Asks odd questions at 11 pm | A satisfying ten minutes | Growth |
| **D** | **The creator.** Already in our codebase | Turn a course into guess-first lessons | Later |

**Not at launch:** children under 18, and exam cramming. Children bring consent, safety and AI-companion rules that need legal work. Cramming rewards fast answers, which is the opposite of this product. SketchMind already serves Indian exam preparation.

### Why probability and data first

- Intuition fails here often, and confidently. That makes guess-first shine.
- The browser can simulate the truth. The language model never has to compute it.
- It is useful to A, B and C.

Other topics are available in a lighter **open thread** mode: guess, diagram, tell it back, but no simulation. The interface says so.

### Scenarios

1. **The itch.** Maya reads "90% accurate test" in the news. She guesses that a positive result means a 90% chance of illness. She has 1,000 dots to sort. Only a few turn out to be ill.
2. **The block.** Dev has a lecture tomorrow on the central limit theorem. He has read the page four times. He samples until a bell shape appears, then says why.
3. **The commute.** Ana listens, answers aloud, and ties one old idea. Four minutes.
4. **The detour.** During a lesson on averages, Sam asks "is that why insurance works?" Ravel pins the lesson, follows the question, and returns.

---

## 4. Sketchd comparison and differentiation

### 4.1 What Sketchd does

**Limit of this study.** Sketchd is in private preview. I used its public site, public physics lab and policies. I did not sign in or request access, so I have not seen a live tutoring session.

| Area | What I saw |
|---|---|
| **Promise** | "Ask anything. See it click." The tutor speaks as it draws |
| **Lesson shape** | Ask in your own words → watch the idea take shape → try it yourself |
| **Labs** | Seven: physics, electronics, maths, music, data, code, economics |
| **Physics lab** | Clean and fast. Tap where you think the ball will land, launch, and see "4.6 m short of the landing". Trials are logged in a table |
| **Visual story** | An animated proof of πr²: slices of a circle rearrange themselves |
| **Voice** | Included in every plan. Microphone or typing |
| **Courses** | 34 courses and 678 lessons, from primary school to first-year university |
| **Progress** | A "knowledge tree". Each finished lesson adds a leaf |
| **Character** | A hand-drawn boy with a pencil. Black ink on cream, yellow accents, handwritten labels |
| **Price** | $19.99, $49.99 and $99.99 per month, by credits. One credit covers $0.05 of AI cost. An explanation averages 1.6 credits, so about $0.08 |
| **Audience** | Adults, English, best on a laptop |
| **Suppliers** | Its privacy notice names OpenAI, Anthropic, ElevenLabs and Cloudflare |

It is a strong product. Its labs and visual proofs set a high bar for craft.

### 4.2 Openings

1. **The guess is optional, and spoiled.** The physics lab invites a prediction, but it launches without one, and the range (40.77 m) is on screen before you launch. The three-step lesson also has you watch before you try.
2. **Finishing is the progress.** A leaf means that a lesson was completed, not that the idea stayed.
3. **The character is a host.** The boy stands near the drawing. He could be removed and the lesson would still work.
4. **Credits make questions feel expensive.** Each follow-up is another charge. That punishes curiosity.
5. **The first try is thin.** One free explanation, after approval.

### 4.3 The wider field

| Product | Known for | What it means |
|---|---|---|
| [SketchMind (Lumi)](https://sketchmind.ai/) | Talks and draws, six languages, Indian exams, free start | Talk-and-draw is not a moat |
| [Brilliant (Koji)](https://brilliant.org/) | Shared canvas, guiding questions, hints, polished interactives | Socratic hints are not a moat either |
| [Sketch](https://github.com/logxdx/sketch-tutor) | MIT-licensed whiteboard tutor on Next.js | Anyone can copy the basic feature |
| ChatGPT, Gemini, Claude learning modes | Free, general, trusted | "Ask anything" alone cannot win |

### 4.4 How we differ

| | Drawing tutor | Ravel |
|---|---|---|
| First mark | The AI's | Yours |
| Explanation | Of the topic | Of the gap in your thinking |
| Character | Beside the diagram | Is the diagram |
| A mistake | Gets corrected | Gets kept, as the moment you changed your mind |
| Progress | Lessons finished | Ideas you can still explain |
| Reason to return | Next lesson, streak | A question you left open |

**The defensible part** is the record of your guesses, how sure you were, and what changed your mind. It improves every later lesson, and a copy of our interface would not have it.

---

## 5. Three product directions

### Direction A: The Thread

One continuous line is the tutor, the diagram and your progress. Each lesson is a pull on a thread: guess, test, see the gap, tell it back, tie a knot.

- **Feels like:** a conversation with a drawing that is alive.
- **Strength:** personality and teaching are the same thing. Works for any topic.
- **Risk:** needs excellent motion. If the line moves badly, there is no product.

### Direction B: The Apprentice

You are the expert. A small creature with a glass head shows what it currently believes, and it is usually wrong. You teach it by fixing the picture in its head.

- **Feels like:** raising a very bright, very mistaken friend.
- **Strength:** the best research support, and a strong emotional bond.
- **Risk:** a beginner cannot teach what they do not know. It fails the "I have a question now" moment.

### Direction C: The Case Desk

Learning is an investigation. Each week opens a mystery, such as "Why did the safest hospital have the most deaths?" You collect evidence, and the concept is the tool that solves the case.

- **Feels like:** a puzzle podcast that you can touch.
- **Strength:** great stories, easy to share.
- **Risk:** costly to write, slow to grow, and weak for on-demand questions.

### Comparison

| | A: Thread | B: Apprentice | C: Case Desk |
|---|---|---|---|
| Answers a question now | Strong | Weak | Weak |
| Active learning | Strong | Strongest | Strong |
| Distinct identity | Strongest | Strong | Medium |
| Works for any topic | Strong | Medium | Weak |
| Content cost | Medium | Medium | High |
| Reason to return | Medium | Strong | Strong |

### Recommendation

**Build A.** Take one thing from each of the others:

- From B, the **tell-it-back** step, where Ravel plays a sincere but confused student.
- From C, one hand-written **Friday Knot** a week: a public puzzle that needs no account.

---

## 6. Mascot and personality

### 6.1 Three characters

| | **Ravel**, a thread | **Vesper**, a moth | **Odd**, the glass-headed apprentice |
|---|---|---|---|
| Idea | One line that becomes the diagram | Drawn to bright questions. Its open wings are the canvas | Its current belief is visible inside its head |
| Fits | Direction A | A or C | Direction B |
| Strength | Cannot be separated from the lesson | Beautiful, calm | Funny, easy to love |
| Weakness | Emotion must come from movement | The wings are still only a frame | Looks like a cartoon for children |

**Recommended: Ravel.** To *ravel* can mean both to tangle and to untangle, which is what learning feels like.

![Six poses of Ravel: resting, curious, becoming a bell curve, showing the gap between a blue guess and a red result, tangled, and tied](images/ravel-poses.svg)

*Concept sketch, not final art.*

**Design rules.** One line, two eyes. No mouth, hands or costume. Eyes disappear when they would block the data.

### 6.2 Known risks

- **Clippy.** Microsoft's paperclip was also a bent line with eyes. People disliked it because it interrupted. Ravel never opens a conversation while you work.
- **La Linea.** Osvaldo Cavandoli's animation (1971 to 1986) stars a man formed from one line. Ravel must not have a human outline, a walking baseline or an animator's hand.
- **The name.** A quick search found no learning product called Ravel. That is not a trademark check. Do one before any public use.

### 6.3 Character

Ravel has spent a long time tangled up in ideas and enjoys it. It is a fellow puzzler that knows a lot, not a teacher who marks your work.

| Ravel is | But never |
|---|---|
| Curious: asks what made you think that | Interrogating |
| Encouraging: names the exact good move | "Amazing job!!!" |
| Clever: loves a precise word | Showing off |
| Playful: dry, brief, a little odd | Joking when you are upset |
| Patient: tries another picture | Repeating itself more slowly |
| Honest: says "I'm not sure" | Bluffing |

**Vocabulary.** Pull a thread (ask). Loosen it (simplify). Loose end (open question). Tie a knot (remember). Use one such phrase per screen at most, and keep plain labels on buttons. A joke must never make a control unclear.

### 6.4 How it reacts

Reactions come from learning events, in code. The language model writes the words but does not choose the emotion. This keeps the character consistent.

| Event | Body | Example line |
|---|---|---|
| Question asked | End lifts into a hook | "Ooh. Before I say anything: what's your gut?" |
| "No idea" | Goes slack, lies flat | "Good place to start. Point anywhere." |
| Sure, and wrong | Goes still, then stretches to show the gap | "You were sure, and so are most people. Look where it splits." |
| Unsure, and right | Leans in | "You had it. What made you doubt it?" |
| Right, and sure | Small bounce, then moves on | "Yes. So let's break it: what if there were 100 doors?" |
| Stuck twice | Tangles, then loosens one loop | "My picture isn't helping. Let me try a different one." |
| Asks for the answer | Stays calm | "I'll show you all of it. Give me one guess first." |
| Good explanation | The two threads tie | "That's yours now. I liked 'the group is mostly healthy'." |
| Ravel made an error | Unpicks its own line | "I got that wrong. Here's the fix, and why." |
| Back after three weeks | Rests as before | "You left a loose end: why do averages hide things?" |

### 6.5 Limits on the bond

A genuine connection must not become a dependency.

- Ravel says that it is an AI when asked, and never claims to have feelings about you.
- No guilt: never "I missed you", never a sad face because you left.
- No romance, no secrets, no advice on medical, legal or crisis matters. It points to real help.
- What it remembers is visible, editable and deletable.
- **It never plants an undeclared mistake.** When it plays the confused student, it says so first.

---

## 7. Core learning experience and journeys

### 7.1 The loop

```mermaid
flowchart LR
  A[Pull<br/>ask or pick] --> B[Guess<br/>and say how sure]
  B --> C[Test<br/>try it yourself]
  C --> D[The gap<br/>short explanation]
  D --> E[Tell it back<br/>correct Ravel]
  E -->|unclear| D
  E --> F[Tie<br/>your own words]
  F --> G[Loose end<br/>one open question]
  F -.about a week later.-> B
```

| Step | You | Ravel | Target time |
|---|---|---|---|
| **Pull** | Type, speak, or pick a question | Turns it into something you can guess | 10 s |
| **Guess** | Draw a line, drop a pin, sort, choose. Then: hunch, fairly sure, or certain | Waits. Gives no hint | 20 s |
| **Test** | Run it, drag it, break it | Keeps your blue guess on screen | 60 s |
| **The gap** | Watch, interrupt at any time | Explains only the difference, in 40-word beats | 90 s |
| **Tell it back** | Correct Ravel's confused version | "So a 90% test means 90% ill?" | 60 s |
| **Tie** | Write one sentence for later | Ties both threads | 15 s |

One loop takes about four to five minutes. These targets are hypotheses.

**Safety valve.** If you say "just tell me", Ravel asks for one guess. If you decline, it explains. A tutor that refuses to help is worse than a chatbot.

### 7.2 Example: the 90% test

1. **Pull.** "If a test is 90% accurate and I'm positive, am I ill?"
2. **Guess.** Slide to a number. Maya picks 90 and "certain".
3. **Test.** 1,000 dots, 10 of them ill. She runs the test. 9 ill people and 99 healthy people light up.
4. **The gap.** Her blue mark sits at 90%. The red one lands near 8%. "The test did well. There were just far more healthy people to be wrong about."
5. **Tell it back.** Ravel: "So the test is rubbish?" Maya: "No, the illness is rare."
6. **Tie.** Her words: "Rare thing, so most alarms are false."
7. **Loose end.** "What if you take the test twice?"

(9 ÷ 108 = 8.3%, with 1% of people ill, and the test right 90% of the time for both groups.)

### 7.3 When you get stuck

Ravel changes the *kind* of help. It does not repeat itself more slowly.

1. Point at the part that matters.
2. Use a smaller number or an extreme case.
3. Change the picture.
4. Step back to the idea underneath.
5. Show a full worked example, then offer a near twin to try.

You can also press **Loosen** at any time to go down one step.

### 7.4 Interrupting

Speak, type, or tap any part of the drawing and ask "why this?" Ravel stops at once. The lesson is pinned as a small loop at the edge, and one tap returns to the exact beat.

### 7.5 What "adaptive" means

| Signal | Change |
|---|---|
| Right and sure | Skip ahead, or meet a harder twist |
| Right but unsure | Same idea, new setting |
| Wrong and sure | Stay with the gap, and recheck within a week |
| Two changes of picture fail | Go to the idea underneath |
| Fast, short answers | Shorter beats |

These are plain rules in code. They are easy to test and explain.

### 7.6 Progress: the cloth

There is no percentage and no score. Each idea has a state:

| State | You have |
|---|---|
| **Loose** | Met it |
| **Tied** | Explained it in your own words |
| **Woven** | Recalled it without help after at least 7 days, **and** used it in a new setting |

Woven ideas join into a personal map, linked where one idea helped with another. It also shows **"Where I changed my mind"**: your best wrong guesses, next to what you think now.

### 7.7 Why people come back

We want curiosity, not compulsion.

| We use | We refuse |
|---|---|
| One loose end, chosen by you | Streaks that you can lose |
| "You were sure about this last week. Still?" | Guilt messages |
| The Friday Knot | Leaderboards |
| Links between ideas you already have | Random rewards |
| A clear end: "That's a good place to stop" | Endless next lesson |

[Research on Duolingo](https://arxiv.org/pdf/2203.16175.pdf) describes how game mechanics can pull users away from learning. Reminders are off until you ask for one.

### 7.8 Journeys

**First visit (no account).** Land on a live question, not a slogan. Guess within 15 seconds. See the gap. Only then: "Want to keep this knot?" Sign up.

**Daily use.** Home shows one thing: a box to ask, one loose end, and at most two knots to check. There is no dashboard.

**A longer path.** State a goal, such as "understand A/B tests at work". Ravel proposes 5 to 8 ideas, asks two guesses to find your level, and removes what you know.

---

## 8. Feature architecture and priorities

```mermaid
flowchart TB
  subgraph Experience
    Canvas[Thread canvas] --- Voice[Voice and captions] --- Home[Home and cloth]
  end
  subgraph Teaching
    Loop[Lesson loop] --- Help[Stuck ladder] --- Rules[Adaptive rules]
  end
  subgraph Truth
    Shapes[Shape library] --- Sims[Simulations] --- Checks[Beat validation]
  end
  subgraph Memory
    Guesses --- Knots --- Ends[Loose ends]
  end
  Experience --> Teaching --> Truth
  Teaching --> Memory
```

| Priority | Feature | Why |
|---|---|---|
| **Must** | Thread canvas, 6 shapes, body states | The identity |
| **Must** | Guess with confidence, test, gap | The difference |
| **Must** | 6 hand-made probability lessons | Quality before generation |
| **Must** | Live tutor inside those lessons: questions, stuck ladder, tell it back | Makes it a tutor |
| **Must** | Captions, keyboard control, reduced motion | Access |
| **Must** | Public first lesson | The current app has no front door |
| **Should** | Knots, weekly recheck, loose ends, cloth | Lasting learning |
| **Should** | Spoken explanations | Frees the eyes for the picture |
| **Should** | Friday Knot | Low-cost discovery |
| **Could** | Speaking to Ravel, open topics, goals, photo of your notes | After the core works |
| **Later** | Creator-made threads, more subjects | Reuses the creator studio |
| **Not planned** | Leaderboards, chat history as home, 3D avatar, generated video, accounts for children | Wrong product |

**Launch lessons:** the 90% test, Monty Hall, shared birthdays, small samples, return to the average, and correlation with a hidden cause.

---

## 9. Visual design and motion

**Idea: two threads on cloth.** Sketchd owns cream paper, black ink, yellow highlights and handwriting. We use none of those.

### Colour carries meaning

Named after madder, woad and weld, three traditional dye plants.

| Name | Light | Dark | Meaning |
|---|---|---|---|
| Cotton | `#EEF0F7` | text in dark mode | Ground |
| Indigo | `#1C1A3A` | ground in dark mode | Text |
| **Madder** | `#C8321F` | `#FF7A66` | Ravel, and what is true. Nothing else is red |
| **Woad** | `#2456C7` | `#8FB2FF` | You: every guess, mark and word |
| **Weld** | `#F2B705` fill, `#8A6500` text | `#F2B705` | The gap, and links between ideas |

Text pairs in the table meet the 4.5:1 contrast minimum on their ground. Light-mode Weld fill does not (1.6:1), so it is decoration and always has a label. Colour is never the only signal: Ravel is a solid line, and you are dotted. Errors are not shown in red, because red is the tutor.

### Type

- **Bricolage Grotesque** for questions and headings: warm, slightly irregular.
- **Atkinson Hyperlegible Next** for everything else: designed for easy reading.

Both are available through `next/font`. No handwriting fonts.

### Layout

The canvas is the page. There is no sidebar, no card grid and no chat column. Ravel's words appear beside the part of the drawing they describe. On a phone, the canvas takes the top two thirds and your control sits under your thumb. Design for the phone first.

### Motion

| Rule | Detail |
|---|---|
| One line, never cut | Shapes bend into each other. No fades between ideas |
| Tension shows mood | Slack is calm, taut is attention, tangle is confusion |
| Motion explains or stops | If nothing is being explained, nothing moves |
| Your thread is immediate | It follows your finger with no easing |
| React first | Ravel moves within 100 ms, before any AI reply |

**Reduced motion:** shapes change in still steps with captions. **Screen readers:** every shape has a text description made from its data. **Sound:** a soft pluck when a knot ties. Off by default on the public page.

**Voice:** warm, mid-range, unhurried, with a trace of dry humour. Not a child, not an announcer. Captions are always available.

---

## 10. Technical feasibility

### 10.1 The key decision: the model never draws

The language model writes a **script of beats**. Our code draws them.

```ts
// Illustrative, not final
type Beat = {
  say: string;                    // 40 words at most
  shape?: { kind: "bell" | "dots" | "tree" | "line" | "loop" | "balance"; params: unknown };
  point?: string;                 // id of a part of the shape
  ask?: { kind: "slider" | "pin" | "draw" | "sort" | "choice" | "say"; prompt: string };
};
```

- **Correct:** simulations compute the numbers. The model picks parameters and words.
- **Safe:** no model-written HTML or SVG reaches the page. zod, already installed, checks each beat. An invalid shape is dropped and the words remain.
- **Consistent:** every lesson looks like Ravel.
- **Cost:** new topics need new shapes. That is craft work, and it is the main limit on growth.

### 10.2 Request flow

```mermaid
sequenceDiagram
  participant L as Learner
  participant C as Canvas
  participant S as Route handler
  participant M as Language model
  participant V as Voice
  L->>C: Guess and confidence
  C->>C: Ravel reacts, simulation runs
  C->>S: Guess, result, lesson state
  S->>M: Fixed persona, lesson plan, learner notes
  M-->>S: Beats, streamed
  S->>S: Validate each beat
  S-->>C: Beats
  S->>V: Text to speech
  V-->>C: Audio
  L->>C: Interrupts, everything stops
```

Route handlers can stream. No separate service is needed for launch.

### 10.3 Data

New Prisma models sit beside the eight that exist. None of those change.

| Model | Holds |
|---|---|
| `Concept` | Idea, prerequisites, shape |
| `Session` | One lesson: learner, concept, position, beats |
| `Guess` | Value, confidence, result, whether help was used |
| `Knot` | Learner's sentence, state, next check date |
| `LooseEnd` | Open question, source session |
| `LearnerNote` | What Ravel remembers. The learner can edit and delete it |

### 10.4 Additions

| Need | Proposal |
|---|---|
| Language model | Claude through `@anthropic-ai/sdk`, server-side. Begin with Opus 5.6, then test Sonnet 5.6 on the same evaluation set. Opus 5.6 requires 30-day data retention, so the privacy notice must say so |
| Voice | ElevenLabs. Pre-record hand-made lessons |
| Thread | SVG paths with a fixed number of points, and a small spring loop. No animation library until we need one |
| Usage limits | Per-user and per-visitor caps before any public AI route |
| Tests | Vitest for simulations and rules, Playwright for the lesson loop |

### 10.5 Cost of one lesson

An estimate, not a measurement. It assumes 8 model turns, 8,000 cached tokens read per turn, 14,000 tokens written to cache, 1,000 output tokens per turn including thinking, 2,000 spoken characters and 2 minutes of microphone. Prices: [Claude](https://platform.claude.com/docs/en/about-claude/pricing), [ElevenLabs](https://elevenlabs.io/pricing/api).

| | Model | Voice out | Microphone | Total |
|---|---|---|---|---|
| Opus 5.6 | $0.24 | $0.08 | $0.01 | **$0.33** |
| Sonnet 5.6 | $0.12 | $0.08 | $0.01 | **$0.21** |

Three things follow:

- A full lesson costs more than a single Sketchd explanation (about $0.08), because it has many turns.
- Hand-made lessons with recorded audio cost almost nothing to replay. **Make those free and unlimited.** Limit live AI time instead.
- Show a simple allowance, such as "live lessons this month". Do not charge per question.

For reference, a Sketchd subscriber who uses every credit costs it 50% to 60% of the price in AI services. Set our price after phase 2 gives real costs.

### 10.6 Risks

| Risk | Response |
|---|---|
| Guessing feels like a test | Prototype first. "No idea" is always allowed. This is the largest risk |
| The thread is charming once, then tiring | Watch the fifth session, not the first. Offer a quieter Ravel |
| The tutor states something false | Code computes the numbers. Expert review of launch lessons. "This looks wrong" button |
| Slow replies break the spell | Instant local reaction, streamed beats, short turns |
| Open topics are weaker | Label them, and launch without them |
| AI cost grows | Caps, caching, recorded lessons |
| Rules on AI companions | Adults only, clear AI disclosure, no romantic behaviour. California's SB 243 on companion chatbots is reported to be in force since January 2026. I did not check whether it covers a tutor. Get legal advice before launch |
| Learner data | Say what is stored. Offer export and delete. Send no names to the model |

---

## 11. Roadmap

There are no dates, because team size and budget are not known. Each phase ends with a gate. If a gate fails, stop and rethink.

| Phase | Build | Gate |
|---|---|---|
| **0. Steady ground** | Commit the upgrade. Fix problems 1 to 9 and 11. One lockfile, a first migration, tests and CI | Build, lint and tests pass. The course flow works end to end |
| **1. One lesson, no AI** | "The 90% test", fully scripted: thread, guess, gap, tell it back by choice, recorded voice | 8 people try it. At least 6 finish, 5 explain it correctly afterwards, and most say they would do another |
| **2. A live tutor** | Beat scripts, stuck ladder, interruptions, spoken lines, 6 lessons, evaluation set, usage caps, public first lesson | Reviewers find no serious factual error in 100 test sessions. Median first word under 2 s. Real cost known |
| **3. Memory** | Knots, weekly recheck, loose ends, cloth, editable notes | At least 40% of tied ideas are recalled without help after 7 days, and better than with a plain chat comparison |
| **4. Open up** | Speaking to Ravel, open topics, goals, subscription, Friday Knot | People pay, and the margin holds |
| **5. Creators** | Creator studio makes guess-first lessons. Decide the future of video courses | 5 creators publish a lesson that meets our quality bar |

The gate numbers are starting points. Adjust them before each phase begins, not after the results arrive.

**Phase 1 is the important one.** It is cheap, it uses no AI, and it tests the whole idea: do people enjoy guessing first?

### What we measure

**Main measure:** ideas *woven* per active learner per month: recalled without help after 7 days, and used in a new setting.

| Also watch | Alarm |
|---|---|
| Lessons with a guess before the explanation | Many people skip the guess |
| Confident wrong guesses later corrected | They return after a week |
| Loose ends followed | Return visits come only from reminders |
| Unassisted results against plain chat | No better than chat |

We do not set targets for time in the app.

---

## 12. Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | Is Direction A, guess-first with a thread, the one? | Yes |
| 2 | Is probability and data the right first subject? | Yes |
| 3 | Is the launch for adults only? | Yes |
| 4 | Do real customers use the current courses? | If not, hide the marketplace instead of maintaining it |
| 5 | Keep the Learnify name for the company and use Ravel for the tutor? | Decide after a trademark check |
| 6 | What is the monthly budget for AI and voice in phase 2? | Needed before phase 2, not before |

**Next step after approval:** phase 0, then the phase 1 prototype.
