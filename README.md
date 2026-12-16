# Query Desk 2.0

An offline practice desk for a handwritten or practical DBMS exam. Includes a PostgreSQL refresher for Labs 1–4 and focused work on Labs 5–10. All sample records are fictional practice data.

## Open locally

1. Download the repository ZIP and extract it. If you have just the standalone HTML file, skip extraction.
2. Double-click **index.html** or the standalone **QueryDesk-2.html**. Use an up-to-date desktop Chrome or Edge browser. A GitHub or chat file preview may display only source code.
3. Choose **Start lesson**. The question and explanation are available while the database starts. Wait for **Offline ready** before running queries.

The prebuilt page needs no server, package manager, database installation, account or network access. It uses WebAssembly, web workers and gzip decompression. School browser policies may prevent local scripts.

## How to study

- **Learn** starts with the concept, a different worked problem and its reasoning. Read the two steps, predict the result and run the example. Change one detail and predict again. Use Restore to return to the original. Some Java lessons ask you to reveal a mapping.
- **Fill gaps** hides important words. Green blanks are correct. Use Hint to review the reasoning. This drill checks the missing terms in the example, not every equivalent way to write it.
- **Your turn** asks a new question on the same skill. Computer mode checks runnable tasks. Paper mode keeps a separate draft without execution. For a handwritten answer, compare it against the model and mark it yourself.
- **Practise** skips directly to independent tasks. **Playground** has separate drafts for the employee tables, a 20,000-row directory and MongoDB. Every run starts from sample data. Run related statements together. Each preview displays at most 50 SQL rows and 40 notices.
- **Exam** draws seven tasks from the separate Labs 5–10 challenge pool. Each set includes two PL/pgSQL questions. The selection favors less frequently used questions. Questions can recur. The 25-minute deadline continues during reloads. Reopening the same file resumes the exam or marking guide if browser storage is available. Completing the timer submits the current drafts.
- **Revise** collects mistakes, bookmarks and exam results. **Fast track** gives 15 priority topics. **60-minute review** gives seven selected tasks with suggested time budgets. The review timer is advisory. The timer itself also stops the countdown when clicked.

For the shortest session, try Lab 5 live versus stored, Lab 6 department headcount and raise by department, then Lab 7 page by cursor. Use the first mock exam to identify other weaknesses.

## Controls

Use Ctrl+Enter or Cmd+Enter to run. Ctrl+Space opens completion when hints are enabled outside exams. Use A− or A+ for font size, the expand icon to focus the editor and Escape to return. Drag the divider on a desktop. On phones, Code jumps to the editor. The diagram and step buttons in Visual walkthrough are explanatory models. For measured query times use the Lab 7 example.

## What the scores mean

45 lesson sets include a worked example, a guided reconstruction and an independent task. There is also a separate bank of 45 challenges, including seven refresher variants reserved for future sets. Exams draw from the 38 Labs 5–10 challenges. Completion combines automated passes and self-marked work. It is a study record, not a prediction of your exam grade.

- SQL and PL/pgSQL execute in PGlite. Grading uses required constructs, sample output, additional records for selected tasks and targeted object or routine checks. Some tasks use only structure and plan checks. The department headcount function is tested for four inputs. Unordered aggregation groups may be returned in any order. Automated checks are heuristics. They may reject equivalent answers or miss mistakes. Check the requested column order and names, and compare your approach with the model.
- MongoDB uses an in-browser practice subset built with JSON5 and Mingo. Use db.students or db.employees, simple document syntax and semicolons between commands. The lessons cover basic reads, projection, sort, skip, limit, edits and aggregation. Index definitions are simulated. There is no live server, execution planner, validation of uniqueness or true database switching. Shell administration examples in the guide are for reading.
- Hibernate tasks use Java and Jakarta Persistence fragments with self-checking. No Java compiler, Hibernate runtime or database credentials are needed.
- A computer exam task can earn one point for the structural checks and one for the remaining checks when execution succeeds. Failed execution starts at zero. Review the rubric and adjust marks for valid alternatives. Java and paper tasks are self-marked. Save the marks to add weak topics to revision.
- Progress and drafts use local browser storage. Keep the file at the same path in the same browser. Moving it, private browsing, clearing site data or restrictive storage settings can reset progress. Version 2 starts a separate record from version 1. No accounts or analytics. Keep personal data and credentials out of scripts.

## Share on GitHub

Extract the ZIP and upload the contents with index.html at the repository root. Keep the src folder, package files, build scripts and THIRD_PARTY.txt. Exclude node_modules. Classmates can select Code → Download ZIP, extract it and open index.html.

For an empty remote repository, run these commands from the extracted folder after replacing the URL.

```sh
git init
git add .
git commit -m "Add Query Desk 2.0 offline DBMS trainer"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

## Edit or verify

Maintainers need Node.js (tested with Node 24) and npm. Dependency installation requires network access.

```sh
npm ci
npm test
npm run build
npm run checks
```

Open checks.html locally. It runs 120 executable example, practice and challenge smoke tests plus three grading regressions. The smoke tests verify execution and consistency with model answers. They are not independent proofs of correctness. The regression tests check two false positives for headcount and one unordered MongoDB case. Rebuild and commit index.html after changes.

The lesson data lives in src/tasks.js, src/lessons.js and src/bank.js. Keep their order aligned. Each worked example uses section signs to mark guided blanks and tildes for line breaks. src/worker.js runs code and validates results. src/app.js manages the workspace and progress. src/layout.html holds the page shell and styling. tests.mjs checks the content structure. build.mjs embeds the assets and worker directly in the offline page. Third-party license texts are in THIRD_PARTY.txt.

## English / العربية

Use the language button in the top bar on any screen. The interface starts in English and remembers your selection in local browser storage. Switching in place preserves the editor, unfinished answers and exam deadline. Arabic uses a right-to-left layout while code, schema names, sample values and database output stay left-to-right. Native database errors and comments within example scripts remain in their original language. A different browser, device or local file path can have its own settings.

اختر «العربية» من الشريط العلوي أو English للعودة إلى الإنجليزية. يحفظ المتصفح اللغة المختارة ويطبّقها على بقية الدروس والامتحانات. تظل الأوامر البرمجية وأسماء الحقول كما هي حتى تتمكن من تشغيلها مباشرة.

The translation files are src/ar.js for lesson content, src/ui-ar.js for labels and src/language.js for switching and persistence. Include them with the other sources. The prebuilt index.html contains both languages.
