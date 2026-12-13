## ADDED Requirements

### Requirement: An application form is filled from the candidate's resume, and the candidate submits it

The extension SHALL, when activated on a page with an application form, offer to fill it. Filling
SHALL put the chosen resume's contact details — first, last and full name, email, phone, location,
LinkedIn, GitHub and website links, current title and current company — into the form fields it
identifies, and SHALL attach that resume as a PDF to the form's resume upload when there is one.
It SHALL NOT change a field that already holds a value, SHALL NOT touch selects, radio buttons or
checkboxes, SHALL NOT fill fields about references, compensation, work authorisation, demographics
or free-text questions, and SHALL NOT submit the form. It SHALL report what it filled and how many
required fields remain empty.

#### Scenario: A standard form is filled and the resume attached

- **WHEN** the candidate presses Fill the form on a page with name, email, phone and LinkedIn fields
  and a resume upload
- **THEN** those fields hold the chosen resume's values, the upload holds the resume PDF, and the
  report lists them

#### Scenario: Screening questions and existing answers are left alone

- **WHEN** the form also asks about sponsorship, salary or demographics, or a field already holds a
  value
- **THEN** none of those fields change

#### Scenario: The form is not submitted

- **WHEN** filling completes
- **THEN** the page has not been submitted, and the extension asks the candidate to check the form
  and submit it on the site

#### Scenario: No form on the page

- **WHEN** the page has no fields the extension would fill and no resume upload
- **THEN** the fill control is not offered

#### Scenario: LinkedIn

- **WHEN** the candidate activates the extension on a `linkedin.com` page
- **THEN** the fill control is not offered

### Requirement: The candidate sees the details a form will receive, and where they come from

Before filling, the extension SHALL show the details it will use — name, email, phone, location,
links and education — as held by the chosen resume in Resume Graph, SHALL say when one is missing
from that resume, and SHALL offer to edit them in the app.

#### Scenario: A resume without a phone number

- **WHEN** the chosen resume has no phone
- **THEN** the popup shows the phone as not in this resume, and filling leaves phone fields empty

#### Scenario: Editing the details

- **WHEN** the candidate presses Edit these details in Resume Graph
- **THEN** the app opens on that resume's editor

### Requirement: A cover letter is added from the candidate's letters

When the form asks for a cover letter, the extension SHALL offer the candidate's letters,
preselecting the one linked to this application, else the one written from the chosen resume.
Filling SHALL attach the letter's PDF to a letter upload, else put its text in a letter box, and
SHALL NOT replace a letter already there.

#### Scenario: A letter box

- **WHEN** the form has a cover letter text box and a letter is chosen
- **THEN** the box holds the letter's text after filling

### Requirement: The job is tailored to from where it was found

The extension SHALL offer to tailor a new resume to the posting on the page: it SHALL save the
posting to the tracker when it is not yet tracked and open the app's tailoring flow on that
application.

#### Scenario: Tailoring an untracked posting

- **WHEN** the candidate presses Tailor a new resume to this job on an untracked posting
- **THEN** one application is saved from the posting and the app opens tailoring for it

### Requirement: Selected text is tailored to or saved from the right-click menu

On a text selection, the extension SHALL offer to tailor the candidate's resume to it and to save
it as a job. Either SHALL save the job to the tracker with the selection as its posting (or use the
tracked application for that page). With a career record, tailoring SHALL write the resume in the
background (`POST /runs/unattended`) — no questions, no tab opened — mark the toolbar icon while it
works and with a check when it is in the library, and the popup SHALL open on that resume next.
With no career record or no tailorings left, the app's tailoring flow SHALL open on the saved job.

#### Scenario: Tailoring a selection with a career record

- **WHEN** the candidate selects a job description and picks Tailor my resume to this job
- **THEN** a job is saved with that text, the resume is written in the background, the icon shows
  a check when it is ready, and the next popup opens on it marked New

#### Scenario: No career record

- **WHEN** the candidate has no career record
- **THEN** the job is saved and the app's tailoring flow opens on it

#### Scenario: It fails

- **WHEN** the background resume cannot be written
- **THEN** the icon shows a failure mark and no tab is opened; the app's notice offers the retry

### Requirement: The candidate's resumes are listed, downloaded and opened from the extension

The popup SHALL list the candidate's resumes in the library, newest first, and SHALL let them
download a finished one as its PDF and open any one in the app — a resume waiting for answers on
its questions.

#### Scenario: Downloading a resume

- **WHEN** the candidate presses Download PDF on a finished resume in My resumes
- **THEN** its PDF is saved to their downloads

### Requirement: Saving keeps the posted salary and a note

Saving a job SHALL store the page's published salary range, when it publishes one with a known
currency and period, as the application's posted compensation, and the candidate's optional note
as a note on the application.

#### Scenario: A posting with a salary range

- **WHEN** the page publishes `baseSalary` 85,000–105,000 USD per year and the candidate saves
- **THEN** the application's posted range is 85,000–105,000 USD per year

### Requirement: A posting published as microdata is read like one in JSON-LD

The extension SHALL read a schema.org `JobPosting` published as microdata (`itemscope` and
`itemprop` in the page) the same way as one published as JSON-LD.

#### Scenario: A board that publishes microdata

- **WHEN** the page marks its posting up as microdata rather than JSON-LD
- **THEN** the form shows that posting's title, hiring organisation and description

### Requirement: The resume to attach is chosen by the candidate, the tracked one first

The extension SHALL list the candidate's finished, unarchived resumes and SHALL preselect the resume
already linked to this posting's application, otherwise the newest. The values filled SHALL come
from the same resume that is attached.

#### Scenario: A tracked application with a linked resume

- **WHEN** the posting is tracked and a resume is linked to its application
- **THEN** that resume is preselected

#### Scenario: No resume yet

- **WHEN** the candidate has no finished resume
- **THEN** the extension offers to tailor one in the app instead of filling

### Requirement: A submitted application is recorded with its resume

After filling, the extension SHALL offer to record the submission. Recording SHALL use the
tracker's submission endpoint with the attached resume, moving a saved application to applied; when
the posting is not tracked yet, the extension SHALL first create the application from the page's
posting.

#### Scenario: Recording a tracked application

- **WHEN** the candidate presses I submitted it on a tracked posting
- **THEN** the application's submission records that resume and its stage is at least Applied

#### Scenario: Recording an untracked posting

- **WHEN** the candidate presses I submitted it on a posting not yet tracked
- **THEN** one application is created from the posting and its submission is recorded

## MODIFIED Requirements

### Requirement: The extension reads only what it is asked to, and sends only on save

The extension SHALL read a page only when the candidate activates it on that tab, SHALL hold no
permission to read pages in general, and SHALL send nothing to the API until the candidate saves,
fills a form or records a submission. It SHALL write into a page only when the candidate presses
Fill the form on that tab. It SHALL store nothing but its own sign-in session; the resume values
and file used to fill a form SHALL be held only in memory for that popup.

#### Scenario: Browsing without clicking

- **WHEN** the candidate visits job pages without activating the extension
- **THEN** the extension reads none of them, writes into none of them, and sends nothing

#### Scenario: Opening the popup on a form

- **WHEN** the candidate activates the extension on an application form and does not press Fill
- **THEN** no field on the page changes
