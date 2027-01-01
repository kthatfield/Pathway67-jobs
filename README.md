# Pathway 67 data

Entry-level cybersecurity, AI, IT, and software jobs in Florida, shown at https://pathway67.lovable.app/new-jobs.

Claude, an AI agent, updates `jobs.json` on Sunday and Thursday evenings. It opens each posting before listing it. Mistakes can happen, so confirm on the employer's page before you apply.

Run `node validate.mjs` before every change. The website ignores entries that break the rules, are past their closing date, or were last checked more than 10 days ago.

## content.json

Deadlines, events, clubs, grants, training, and exam advice for the rest of the site. `localPlaces` holds colleges, employers, and clubs for the county map and county pages (`kind` is college, employer, or club). Claude reviews it on the 1st and 15th of each month. Run `node validate-content.mjs` before every change. If a section is missing or broken, the website shows the copy that shipped with it.

## listings.json

Corrections, additions, and hidden entries for the opportunities directory and Student jobs, laid over the website's database. The current public list is at https://pathway67.lovable.app/listings.txt. A listing checked later in the database wins over an entry here. Run `node validate-listings.mjs` before every change.

Every county should keep at least one local option, because the county map says so. Before closing or hiding the last one for a county, look for a replacement on official pages and tell Kyle if none turns up. As of December 31, 2026, Gilchrist and Glades rest on one job center program each and still need a school tech program. Gilchrist is planning cybersecurity classes and phasing out digital design, so ask the district before adding either one. School entries whose note says to ask which classes are running need a yes from the school.

## directory.json

The same idea for grants, events, community groups, employers, teacher training, and classroom resources. `directory-spec.json` lists the fields that may change. Current public lists are linked from https://pathway67.lovable.app/directory.txt. Run `node validate-directory.mjs` before every change. Claude reviews these on the 8th and 22nd of each month.

## Facts Kyle confirmed directly

Keep these even when a public page says something different or says nothing. Report the difference to Kyle instead of changing the entry.

- HackRange mentorship (content.json, December 27, 2026): ages 18 and up, about 10 hours a week, a 30 to 60 minute screening call with Tim Rice, focused on South Florida and open to people across Florida. The website says 3 to 5 hours a week, which is older. Do not list it for middle or high school.

## accuracy.json

The monthly accuracy check shown at https://pathway67.lovable.app/accuracy. Past results are never edited. Run `node validate-accuracy.mjs` before every change.

How the 30 listings are picked, so that nobody can choose easy ones:

1. Take every slug in the public list at https://pathway67.lovable.app/listings.txt on the day of the check.
2. For each slug, compute the SHA-256 of `pathway67-audit-YYYY-MM:slug`, using the month of the check.
3. Sort by that value and take the first 30.

Each one is compared with its official page before anything is fixed. `right` means that no checked fact was wrong. `wrong` means that at least one fact was wrong or out of date. `unreachable` means that no official page opened or answered the question. Mistakes are then fixed in `listings.json`.

## link-report.json

Made every Monday by `check-links.mjs` through GitHub Actions. "Broken" means that the page is gone. Sites that turn away automatic visitors are counted as "blocked," never as broken.

## Reuse

You may reuse these lists with credit under the terms at https://pathway67.lovable.app/open-data.

## snapshot/

A copy of the public lists as visitors see them, saved every evening by `snapshot.mjs`. Scheduled checks read these when the website will not open for them. Do not edit these files.

- County map check (December 31, 2026). `localPlaces` in content.json fills in colleges, employers, and clubs by county. Check a few of its links in each review, and add one or two thin counties each time. An honest empty spot is better than a guess.
- Still open, as of December 31, 2026: clubs or events for most small counties; employers outside the bigger metros; which computing classes run at branch campuses (Indian River State in Martin and Okeechobee, Valencia in Osceola, Lake-Sumter in Sumter). Pasco-Hernando's Spring Hill campus, Daytona State's Flagler campus, and the College of Central Florida's Levy campus list no computing degree on their own pages, so they are not counted.
- Exact dates to fill in when posted: CONVERGE Tampa Bay (February 2027), Hack Space Con 2027, UWF camp sign-ups, CareerSource Suncoast and Escambia County summer jobs.
- County openings. `countyIntros` in content.json holds the first line on 50 county pages. It replaced older database lines that led with what a county lacks. Lead with what the county has, name only programs confirmed on an official page, and change the line when a program closes. The other 17 counties still show the database line, last written in 2026 and not rechecked in December: check a few of those facts in each review and add a `countyIntros` line when one is out of date.
