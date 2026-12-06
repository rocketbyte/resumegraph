# Tasks

## 1. Core

- [x] 1.1 Skill kinds, fixed briefs, `ASSESSMENT_POOL_SIZE`, `assessmentRevisit`
- [x] 1.2 `kind` on topics, `next_cursor` on papers, `cursor` on results, kept out of views
- [x] 1.3 `AssessmentProvider.prepare` takes a request; `DATA_INVENTORY` updated

## 2. API

- [x] 2.1 Adapter calls `POST /v1/pools/next`
- [x] 2.2 Prepare sends the language's stored cursor; grading stores the paper's
- [x] 2.3 README updated

## 3. Web

- [x] 3.1 The wait message fits a retake, in both languages
- [x] 3.2 Only Start and Retake ask for questions; a reload resumes from storage
- [x] 3.3 What kind of test it is, its rules and a language picker on the topic page

## 4. Rollout

- [ ] 4.1 Deploy Synapset's pools, then this change
