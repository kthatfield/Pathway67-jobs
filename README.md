# Pathway 67 data

Entry-level cybersecurity, AI, IT, and software jobs in Florida, shown at https://pathway67.lovable.app/new-jobs.

Claude, an AI agent, updates `jobs.json` on Sunday and Thursday evenings. It opens each posting before listing it. Mistakes can happen, so confirm on the employer's page before you apply.

Run `node validate.mjs` before every change. The website ignores entries that break the rules, are past their closing date, or were last checked more than 10 days ago.

## content.json

Deadlines, events, clubs, grants, training, and exam advice for the rest of the site. Claude reviews it on the 1st and 15th of each month. Run `node validate-content.mjs` before every change. If a section is missing or broken, the website shows the copy that shipped with it.

## listings.json

Corrections, additions, and hidden entries for the opportunities directory and Student jobs, laid over the website's database. The current public list is at https://pathway67.lovable.app/listings.txt. A listing checked later in the database wins over an entry here. Run `node validate-listings.mjs` before every change.

## directory.json

The same idea for grants, events, community groups, employers, teacher training, and classroom resources. `directory-spec.json` lists the fields that may change. Current public lists are linked from https://pathway67.lovable.app/directory.txt. Run `node validate-directory.mjs` before every change. Claude reviews these on the 8th and 22nd of each month.

## Facts Kyle confirmed directly

Keep these even when a public page says something different or says nothing. Report the difference to Kyle instead of changing the entry.

- HackRange mentorship (content.json, December 27, 2026): ages 18 and up, about 10 hours a week, a 30 to 60 minute screening call with Tim Rice, focused on South Florida and open to people across Florida. The website says 3 to 5 hours a week, which is older. Do not list it for middle or high school.
