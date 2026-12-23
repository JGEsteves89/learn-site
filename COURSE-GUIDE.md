# COURSE-GUIDE: how to build a course when Jose says "learn <subject or book>"

Follow this guide step by step. Read one finished course first: `courses/money-basics/`.
Language of the site: plain, simple English. Short sentences. Explain every technical word once.

## 1. Add a course (the file steps)

1. Pick an id, for example `history-rome`. Make the folder `courses/<id>/`.
2. Write `courses/<id>/course.json` (title, description, note, `parts` list, `sources` list).
3. Write one file per part: `courses/<id>/p01.json` ... `pNN.json`.
4. Add the course to `courses/index.json`: `{"id","title","subtitle"}`.
5. Check every JSON file loads: `python3 -c "import json,glob;[json.load(open(f)) for f in glob.glob('courses/<id>/*.json')]"`.
6. Test locally (`python3 -m http.server`), open on a phone-size screen, play one part and one test.
7. Commit and push to `main` of the personal repo (JGEsteves89). Open the live link and check.

## 2. File formats

`course.json`: `{id,title,description,note,parts:[{id,title,goal}],sources:[{title,url}]}`

Part file: `{slides:[...], summary:[...], test:[...]}`. The summary slide is added by the site from `summary` (3 to 6 short lines).

Slide types (field `t`):

| t | fields | use |
|---|---|---|
| `text` (default) | `title`, `bullets[]`, `note?` | a short list of 2 to 4 points |
| `key` | `term`, `def`, `note?` | one definition (big word) |
| `example` | `title`, `problem`, `steps[]`, `answer` | a worked example with numbers |
| `flow` | `title`, `items[]`, `caption` | a simple picture: boxes with arrows down |
| `bars` | `title`, `data[[label,value]]`, `unit`, `caption` | a simple bar picture |
| `think` | `q`, `options[]` (3 to 4), `answer` (index from 0), `why` | "stop and think": a multiple choice question inside the slides. The learner taps an option, then sees right or wrong and the `why` |

Use `**bold**` for the key words. No HTML.

**Questions: multiple choice only** (Jose, 23 Dec 2026). One type: `{"type":"mc","q","options[]","answer","why"}`, with 3 to 4 options, one right (`answer` = index from 0), and a short `why` shown after the answer.

- **No open questions.** Nothing where the learner answers in their head and judges themselves. No true/false, no typed answers.
- **No simple math.** Never ask for arithmetic ("80% of 1000", multiply one number by another, plug numbers into a formula), not even as options. Ask what a number **means**, or what to do about it.
- Test **understanding of the ideas**, not memory of numbers.

Add `"review":"Part 3"` to a question that comes from an earlier part (see spacing below).

## 3. Split a subject or book into parts (10 to 30)

- One part = one learning goal, about 6 to 9 slides, 5 to 10 minutes. Memory holds only a few new items at once, so small chunks work better (Cowan 2001; Sweller 1988).
- Book: use its chapters as the base, but merge tiny ones and split heavy ones. Subject: list the 10 to 30 things a learner must be able to **do** at the end, then group them.
- Order: simple before hard; every part uses only ideas from earlier parts. Put the "why it matters" first.
- Part title = a plain name. `goal` = one line saying what the learner will understand.
- Last part: put it all together (a small plan, project or case).
- Size: a short topic gets 10 parts, a big book up to 30. Never pad.

## 4. Write good slides

Rules (cognitive load theory and Mayer's multimedia principles):

1. **One idea per slide.** If a slide has "and" in the title, split it.
2. **Few words.** At most about 40 words. Short bullets (2 to 4). Plain words (coherence principle: remove anything that is only decoration).
3. **Say it, then show it.** Add a picture slide (`flow`, `bars`) where a process, a comparison or a number is clearer as a picture (dual coding; multimedia principle).
4. **Worked example before practice.** Show full steps with real numbers (`example`). Beginners learn more from studied examples than from solving blind (Sweller and Cooper 1985).
5. **Define a term once, at the moment it is first needed** (`key`). Then use the same word every time.
6. **Ask before telling.** Use a `think` slide (multiple choice) once or twice per part: the learner predicts first, which makes the answer stick (the same idea as the Socratic tutor skill by Jane Street).
7. **Start with a hook:** a real question, a surprising number or a small story.
8. **Common mistakes:** add a slide on the wrong idea people usually hold, and correct it.
9. Same order every part: goal → ideas → example → picture → think → summary. Predictable layout means less effort.
10. The summary: 3 to 6 lines. They must be the same ideas the test checks.

## 5. Write good tests (5 to 8 questions per part)

1. Test **understanding and use**, not trivia and not arithmetic. At least half of the questions apply an idea to a new case (a short scenario).
2. One question per important idea in the summary. Cover the whole part.
3. **Distractors from real misconceptions.** Wrong options should be what a confused learner would pick. Not silly. Not tricks. All options similar in length; the right answer is not the longest. Avoid "all of the above" and "none of the above" (Haladyna, Downing and Rodriguez 2002).
4. Vary the position of the right answer.
5. **After every answer: show the right answer and a one-line why.** Feedback is what turns a test into learning (Butler and Roediger 2008). Write the `why` so it also corrects the wrong option.
6. **Spaced review:** from part 3 on, put 1 question from an earlier part (mark it `review`). Spaced repetition makes memory last (Cepeda et al. 2006). The site also has a "Quick review" button.
7. Mix difficulty: easy first, last question integrates. Questions must be answerable from the slides. Do not test what was not taught.
8. Multiple choice only, no simple math (see section 2). The site shuffles the options, so never write "the first option" or "both of the above".
9. Pass mark on the site is 70%. A part counts as done after the test is finished; the best score is kept.

## 6. Research and check facts

1. Find 3 or more good sources before writing: official bodies, standards, university or textbook sources, the book itself. Wikipedia only to find the primary source.
2. Every number, date and rule: confirm in at least **two** sources, or one official primary source. If sources disagree, write "about" and the range, or drop it.
3. Put the sources in `course.json` `sources` (title + working URL). Open every URL (`curl -sIL`). Some sites block bots (403): then check in a browser.
4. Time-bound facts (laws, prices, rates): say the year. Local rules (tax, law): say "check your country".
5. For a book: summarise in your own words. Never copy long text. Name the book and author in the course note.
6. Add a short note on the course page if it is not professional advice (money, health, law).
7. Do not invent. If you could not check it, leave it out.

## 7. Final checklist

- [ ] 10 to 30 parts, each with slides, summary, 5 to 8 questions
- [ ] Every part: one idea per slide, at least one worked example, one picture, one think slide
- [ ] Every question and think slide is multiple choice (3 to 4 options), no simple math, why on each, review questions from part 3 on
- [ ] Numbers recomputed, sources listed and opened
- [ ] JSON loads, no console errors, checked on a phone-size screen
- [ ] Pushed to `main`, live link opened

## Sources for these practices

- Dunlosky, Rawson, Marsh, Nathan, Willingham (2013). Improving students' learning with effective learning techniques. Psychological Science in the Public Interest. https://doi.org/10.1177/1529100612453266
- Roediger and Karpicke (2006). Test-enhanced learning. Psychological Science. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Cepeda, Pashler, Vul, Wixted, Rohrer (2006). Distributed practice in verbal recall tasks. Psychological Bulletin. https://doi.org/10.1037/0033-2909.132.3.354
- Sweller (1988). Cognitive load during problem solving. Cognitive Science. https://doi.org/10.1207/s15516709cog1202_4
- Sweller and Cooper (1985). The use of worked examples as a substitute for problem solving. Cognition and Instruction. https://doi.org/10.1207/s1532690xci0203_1
- Cowan (2001). The magical number 4 in short-term memory. Behavioral and Brain Sciences. https://doi.org/10.1017/S0140525X01003922
- Mayer (2009, 2nd ed.). Multimedia Learning. Cambridge University Press (12 principles: coherence, signalling, segmenting, multimedia, and more).
- Haladyna, Downing, Rodriguez (2002). A review of multiple-choice item-writing guidelines. Applied Measurement in Education. https://doi.org/10.1207/S15324818AME1503_5
- Butler and Roediger (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. Memory and Cognition. https://doi.org/10.3758/MC.36.3.604
- Bjork and Bjork (2011). Making things hard on yourself, but in a good way: creating desirable difficulties. In Gernsbacher et al. (eds), Psychology and the Real World.
- Jane Street, socratic-tutor skill (ask first, strict checking, spaced review, skill levels). https://github.com/janestreet/agent_skills

To save a question and answer for a course: see `QUESTIONS-GUIDE.md`.

## Book courses: the real content first (Jose, 23 Dec 2026)

- A book course is a **full course**: at least one part per chapter (or chapter group), never a single overview part.
- First find what is really inside: contents page, publisher samples, worksheets, author material, long summaries. No pirated copies.
- Each part says where it comes from. The course description says what was **not found**. Never fill a gap with a guess.
- Every part ends with "Talk about it with another reader".
- **Tell Jose** what was not found. If too little was found to make a real course, tell him before publishing.
