# QUESTIONS-GUIDE: add a Q&A to a course's "Perguntas" page

Use when Jose asks a question about a course or book and wants the answer saved.

1. Find the answer. Ground it in the book or course (web search ok). Use the book's real terms (for Pryor: her 8 methods).
2. Open `courses/<id>/perguntas.json`. If it does not exist, create it: `{"title":"Perguntas","intro":"...","entries":[]}`, and add `"questions": true` to `courses/<id>/course.json` (this shows the "Perguntas e respostas" button on the course page).
3. Add one entry at the END of `entries` (the page shows newest first):
   `{"date":"YYYY-MM-DD","q":"short, general question","methods":["method names"],"a":["paragraph", "..."],"example":"one practical example"}`
   - Language: Portuguese, like Jose. Use `**bold**` for key words. No HTML.
   - Public page: **no names, no ages, no photos.** Write "a filha mais nova", "uma criança pequena".
   - Make the question general, so it helps any reader.
   - Name the method from the book in the answer, then say how to use it.
4. Check JSON loads: `python3 -c "import json;json.load(open('courses/<id>/perguntas.json'))"`.
5. Commit, push to `main` (account JGEsteves89), wait about 1 minute for Pages.
6. Open `https://jgesteves89.github.io/learn-site/#/<id>/perguntas` at phone width and check the new entry shows.
7. Report the live link.
