## GM-COACHING-1.1.1 — regression repair

- Root cause: Naomy selection implicitly reverted to legacy coaching and unfinished legacy sessions bypassed new cues and recovery. One-time migration preserves voice choice and current exercise dose/index, enables numbered cues and recovery in unfinished sessions, and defaults new sessions to the fixed version. Explicit legacy rollback remains available.
- Missing set cues explicitly use phone speech and fail closed before counts on speech errors. Preserved existing recorded movement intros and counts. No paid generation. Nine unit tests passed, plus actual app sequencing simulations with an unfinished legacy Naomy session and fresh sessions with both voice providers. Set three preceded 1–10 in all three runs; 27 recovery intervals in the preserved three-set session and 54 in new six-set sessions. The actual speech routing function was tested with simulated phone speech error and success; error paused and did not advance; retry completed. Device listening and deployment verification pending.

## 20 December 2026 — GM-COACHING-1.1.0

- Versioned coaching: once-only introductions, explicit set numbers, slower repetition recovery, reversible personal per-side adaptations. Original imported programmes remain intact; adaptations are labelled personal, not clinician-confirmed. Prior version preserved in release/v1.0.0-pre-set-announcements.
- Phone voice v1.1.0; prerecorded Naomy v1.0.0 retained because matching set recordings are absent. No paid generation approved or performed. Existing sessions retain prior behaviour. Four seconds of recovery after each one-second hamstring hold except final rep, with prescribed holds accounted separately. Eight auto-mode unit tests passed using the connected JavaScript runtime. A full simulated generic session executed the actual app functions and verified six bilateral sets, one introduction, six set announcements, 60 counts, 54 four-second recovery intervals, and independent prescribed hold accounting. Release instruction is spoken once. Full Node/browser suite unavailable in this runtime (repository DNS blocked); physical device audio and live deployment pending.

## Short-hold voice cue — GM-SHORT-HOLD-CUE

- [x] Give the one-second instruction once per run of short holds in a set, then speak the repetition counts. Preserve the original timing and recorded voice.
- [x] All 72 Node tests passed. Chromium with simulated speech verified one full cue, nine count-only cues, and ten recorded one-second holds.
- [ ] Verify deployed assets after the merge of `fix/short-hold-voice`.

## Mobile session counters — GM-SESSION-COUNTERS

- [x] Put the set indicator, rep counter and countdown together above exercise instructions on `fix/mobile-session-counters`.
- [x] Chromium at 320×568 and 390×844 verified the set, repetition and countdown above the bottom navigation in standard and hands-free views through a rest and into the next set. `npm test` passed 71/71; `node --check app.js`, `node --check sw.js` and `git diff --check` passed.
- [x] PR #12 merged as `2ea2b2b`; production app, stylesheet and worker matched the tested source. The active, rest and next-set layout checks passed against the production URL.

## 8 December 2026 — GM-SET-REST — concise consecutive-set coaching

- Recognise contiguous explicitly numbered sets only if instructions and clinical dose match exactly. Introduce the movement once; single-repetition sets count by set, multi-repetition sets retain their prescribed count. Ten-second app-paced rest between sets, never added to prescribed holds or final exercise. Existing history remains separate by set. Release cue for held sets uses existing Naomy VO035; screen shows rest countdown. Resume preserves rest time. No new credits or private prescriptions committed.
- Verified corrected main `13070d888744994df80358bad46c32e2032bb14c`: fresh checkout, `node --check app.js`, 28/28 targeted Node tests passed. Actual session functions executed in a VM with simulated speech and clock: one introduction, three 60-second holds, two 10-second rests, paused at four seconds into rest and resumed with six seconds left; 180 hold seconds recorded. Production app.js, auto-mode.js and sw.js fetched successfully; live corrected auto-mode.js matched tested GitHub source byte-for-byte. Initial regex escaping defect caught by tests and corrected in this commit. Full physical Android and audible playback remain unverified. Existing VO035 is a release cue, not a separately recorded literal ten-second break announcement; no new paid generation.

## 8 December 2026 — GM-NAOMY-COACH — new recorded voice cues

- Five reusable non-identifying Naomy recordings (three movement intros, one- and sixty-second holds) stored in private ParrisVoiceBank main `2152bb3461e32bdd13d0dd40cae0a7fc3bc9441d` and app. Reuse existing exact recorded counts. The app matches original instruction fingerprints to generic paraphrases, not exercise-name guesses; actual written prescription and timings unchanged. No private text, identity, access code or credentials in source.
- Optional ElevenLabs Naomy coach, no runtime provider calls or automatic device fallback; generated audio attributed to elevenlabs.io, personal non-commercial use. Five successfully generated clips; first longer hamstring prompt rejected by quota and shorter version succeeded. MP3 transcode and Git blob hashes verified; human listening and device acceptance pending. Tests cover exact count/hold mapping and binary integrity. Cache updated.

## 8 December 2026 — GM-PRIVATE-IMPORT-SESSION — unfinished session recovery

- Android screenshot confirmed the existing-session guard rejected a decoded private import. Import review now offers explicit Save partial session & import, pauses any running guidance, saves existing exercise results and interrupted step without inventing completion or ratings, and atomically persists the new archive and history. Cancel retains the paused session; no patient data in source.
- Regression covers guarded and confirmed import, stopped status, preserved history and exact interrupted step; bumped service worker. CI and live browser acceptance pending.

## 8 December 2026 — GM-PRIVATE-IMPORT — Android import recovery

- Added local fragment-only compressed JSON import with confirmation, paste fallback, explicit file review, storage error handling and visible import errors. Preserves unrelated archive programmes, advice and history; guards active sessions. Opt-in phone narration for imported cues. No private programme data in repository.
- Added generic regression tests for compressed payload, invalid and oversized input, archive merge and voice selection. Source and production verification pending; real Android picker failure cause not independently reproduced.

## 8 December 2026 — GM-SHORT-HOLD-REMINDER — source repair, live acceptance pending

- Generic Auto Mode correction: only holds longer than ten seconds can emit the ten-second reminder. Short holds and untimed repetitions retain exact prescribed timing; no personal programme data committed.
- Added unit regression for zero/short/long durations and repeated/expired reminders; bumped service worker cache. Existing audio objectives remain open.
- Next: verify exact main commit and CI, then production source and actual spoken session. Do not claim device playback verified from code inspection.

## 6 November 2026 — GM-COMPLETION-REPORT-DRIFT — VERIFIED COMPLETE (scoped repair); CLAIM RELEASED

**Final reconciliation:** [PR #9](https://github.com/Parris-Tech-Services/GentleMovement/pull/9) squash-merged into `main` as `90cac27f6907a10079b807bb68a82e5651fcf317`. Exact-head negative control [#42126380525](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126380525) **FAILED as intended** at `Reject stale or untracked committed completion reports`; corrected candidate [#42126516329](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126516329) **PASS**, final PR head [#42126678076](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126678076) **PASS**, and post-merge main [#42126755913](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126755913) **PASS**. Independent canonical-main file readback: `completion/report.md` **OPEN 0/5**; `completion/report.json` `complete: false` with all five criteria unverified; the original objective ledger is unchanged; workflow checks for both tracked reports and `git diff --exit-code`. This closes only the **report-truth and future drift check**; the real original audio objective remains **OPEN** pending new evidence. No app source, audio, paid runner or third-party contact changed. **Scope RELEASED.**

### Historical implementation checkpoint (prior to merge)


**Original objective:** Finish Work's previously built accountability system; prevent the persisted GentleMovement completion report from showing “COMPLETE” after the repaired gate reopened GM-AUDIO-001. Original exclusion: no external contact/correspondence. Scope: existing completion report files, existing completion-gate workflow, and this checkpoint only. **No audio assets, original ledger criteria, paid repair runner, or app source changes.**

**Verification checkpoint before merge:** The unchanged original stale tracked report produced the **expected GitHub Actions rejection** [#42126380525](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126380525) at PR #9 head `d333cd42`: self-tests and gate itself passed but `Reject stale or untracked committed completion reports` failed. Added tracked `completion/report.json` and regenerated `completion/report.md` as **OPEN (0/5 independently evidenced)** without changing the ledger or pretending old historical references are fresh proof. The same real GitHub Actions job **passed** [#42126516329](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42126516329) at corrected head `dacd3a0f`. PR #9 is the sole scoped handover; final main merge/readback still required. Scope **NOT YET RELEASED**. Next: re-check PR head and main conflict status; squash-merge; verify main's report, JSON, workflow and post-merge CI; mark claim RELEASED.

**Start status: PARTIALLY COMPLETE.** Root cause independently read back on `main` at `53d6ee757b7c67efb35842be8a45b6957156cfdb`: `completion/objectives.json` says status `open` with five legacy string evidence references; checked-in `completion/report.md` still says `COMPLETE (5/5 evidenced)`. The repaired gate generates an honest OPEN report but the GitHub workflow did not check committed report drift. Branch `fix/completion-report-drift-20261106`, reserved files: `completion/report.md`, new `completion/report.json`, `.github/workflows/completion-gate.yml`, this checkpoint. No other agent PRs open at claim time.

**Acceptance:** Recompute checked-in report from the existing gate; preserve all five original criteria; ensure workflow rejects stale tracked report without disabling its actual gate; run real GitHub Action on exact PR head; safely merge; verify `main` readback and post-merge run; release this scoped claim. Do not claim the objective itself is complete because old evidence strings do not meet independent proof.

# WORK_CHECKPOINT — GentleMovement audio acceptance (24 October 2026)

**Task designation update (2026-10-25):** Each of the existing 55 subtasks now has a stable `GM-<parent>.<sequence>` ID. **Next AI work: GM-031.01**, then GM-031.03, then GM-030.02; follow ordered [TASK_TRIAGE.md](TASK_TRIAGE.md) and the [central 55-task registry](https://github.com/Parris-Tech-Services/ParrisVoiceBank/blob/main/docs/GENTLE_MOVEMENT_AUDIO_TASK_INDEX.md). **20 completed / 35 open**; 14 original parent numbers untouched. Earlier descriptive "next action" notes below are historical and are superseded by the prioritized queue.


## Objective
Complete all remaining numbered ElevenLabs audio acceptance requirements for GentleMovement, record proofs, update the integration tracker, and do not mark device-only or unverified requirements complete.

## Work completed and pushed in this continuation
1. Added changed-repetition clinical regression (commits `eeb69a3e`, syntax fix `07a80e6f`). Actual fresh `node --test` on Vercel sandbox passed **46/46** after fix.
2. Executed an unskipped full-five-exercise **accelerated silent timeline** against real production in Chromium/Playwright. Clock approx 100×, tick 500ms→5ms, voice disabled for timing test. Exercised indices 0–4, saved one `complete` timeline with five results, **zero browser page errors**. It does not prove audible completion. Evidence in `AUDIO_INTEGRATION_TODO.md`.
3. Executed fresh Chromium mobile viewport (390×844; touch; DPR 2) page-load smoke test: **18 total requests, 0 MP3 requests, 0 JavaScript errors, 0 horizontal overflow**.
4. Accelerated 30-second hold pause/resume in actual Chromium: reached index 1, step 0 hold, paused with 26,100ms remaining, simulated 60 seconds while paused with no progress, resumed same index/step and preserved remaining time. Evidence in tracker, commit `0b61faefa7cb2937da38f7eeaaeda63bb24adb81`.
5. Updated checked subtasks in `AUDIO_INTEGRATION_TODO.md`.

## Previously verified in this day's session
- 148/148 existing production MP3 binaries match checked-out sources.
- 148 MP3s decode with FFmpeg; sample mean volumes range -25 to -14.2 dB, peak max -0.3 dB.
- 148-row canonical audit CSV includes file paths, SHA-256, captions where documented.
- Real Chromium Auto Mode triggers VO021 playback and `playing`/advancing `currentTime`.
- MP3 404 failure pauses Auto Mode and produces explicit recording-unavailable notice; zero device SpeechSynthesis calls.
- Pause/resume, simulated backgrounding, offline shell startup, saved history and a five-step skip-through checked separately.

## Further completed after original checkpoint

- Full five-exercise **instrumented audio-trigger** simulated browser session: live production page, 150× clock, media element play stub emitting completed events; all five exercises finished without Skip; 69 clip-play triggers, 45 distinct URLs, 0 generic TTS calls, zero JS page errors, saved `complete` with five exercise results. Evidence in `AUDIO_INTEGRATION_TODO.md`, commit `a046c05538250433f68fa1d874c1e4d215c017c4`. Media was *synthetically ended*; real-time audibility not implied.

## Additional 24 October evidence

- Audio-flow full-length **simulated** run: 69 media play triggers (45 unique MP3 URLs), all five exercises, one saved complete timeline, no browser page exceptions or phone TTS; media `ended` events were simulated, not audible.
- Accessibility: axe-core WCAG2 AA / 2.1 AA scan flagged insufficient light-theme text contrast on Today, Settings and Progress. Fixed CSS to `--muted:#52635b` (`cc104b7`); scanned updated local checkout: zero WCAG AA violations on those three screens. Verified automated tests, not real screen-reader or deployed production alias.
- Browser playback failure simulation: blocked Service Workers and aborted all MP3 requests with `internetdisconnected`, confirmed Auto Mode paused at step=0 and displayed an explicit `Recording unavailable` warning.
- Caveat: Chromium context `setOffline(true)` sometimes still returned unplayed MP3s successfully despite cleared CacheStorage, so it is not credible proof of offline cache coverage. Explicit request-abort test is the reliable verified failure condition.

## Open acceptance — do not mark complete without evidence
- End-to-end **real-time narrated**, unskipped five-exercise session and each actual audio transition.
- Actual phone lock/unlock, background audio, operating-system interruptions.
- Fully proven offline MP3 playback, cache eviction/range request handling and recovery.
- 30-second prescribed hold interruption/remainder test against a live timer.
- Slow network/timeout/CORS/corrupt recording/retry and network-domain safeguards.
- LUFS/silence/pronunciation/speaker consistency and optional non-destructive mastering only when justified.
- Comprehensive keyboard/screen-reader accessibility, performance throttling and archive migration.
- Reconcile the master tracker in ParrisVoiceBank after individual objectives pass.

## Test environment
Vercel sandbox `sbx_7IQjzpheNkUQ4dk1HtNjkjsaA2IP`, project `gentle-movement`, Sydney region; GitHub checkout of `Parris-Tech-Services/GentleMovement`; Playwright Core Chromium with @sparticuz/chromium. Sandboxes expire, so provision a fresh one if necessary.

## Deployment blocker found

- Vercel project `prj_Iz2b2EFDuwedtPhr0FP3WXepociQ` is currently serving older `style.css` with light-theme `--muted:#64756d` even though GitHub has committed contrast fix `cc104b7` using `#52635b`.
- Explicit production deploy request for GitHub commit `45352950c176acbd45e0811f827bc7947b8f5f7b` was rejected: **HTTP 402** `payment_required`, Vercel quota `api-deployments-free-per-day`, more than 100 in a 24-hour window; retry after 86400 seconds. **DO NOT CLAIM THIS FIX IS DEPLOYED**. Do not attempt to bypass quotas or raise paid usage without user approval.
- GitHub changes and local axe/browser tests succeeded; production contrast fix remains pending release. Existing production audio release remains available.

## Exact next action
The synthetic media-ended full-flow test is now complete. Next execute a **real-time full-duration browser session with actual MP3 decoding** (and verify specific hold/repetition transitions); then physical phone and offline-media failure cases. Follow with hold pause/resume and offline cached/uncached tests. Update per-task checkboxes only when proof is captured. Keep clinical prescriptions unchanged.

## 25 October 2026 — task 030 full-media acceptance attempt

- Resumed from the numbered checklist without changing clinical prescriptions or recording IDs. The existing `recorded-session.e2e.mjs` exercises actual decoded MP3s with media playback rate 8× and virtual timer advances; it does **not** prove full wall-clock-duration narration or physical phone behaviour.
- Fixed cross-platform local-file path validation in `recorded-session.e2e.mjs` from POSIX slash to Node `path.sep`; commit [248d57f](https://github.com/Parris-Tech-Services/GentleMovement/commit/248d57f60cd59e3fb03a1029e142bb9ccb129a6c). This allows the existing test HTTP file server to handle paths on the Windows self-hosted runner.
- Created [recorded-session-acceptance.yml](https://github.com/Parris-Tech-Services/GentleMovement/blob/main/.github/workflows/recorded-session-acceptance.yml), commit [9f8d5d6](https://github.com/Parris-Tech-Services/GentleMovement/commit/9f8d5d61266ee40f55a3a45f90d06e894cd54dd9), using `[self-hosted,Windows,X64,parristech]` with clinical Node checks and actual Chromium MP3 online/offline/missing-clip journeys. This avoids paid GitHub-hosted CI.
- GitHub successfully created [run #40126871251](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40126871251); **queued, no runner assigned** at last check. No assertion of a passed browser test yet. Existing prior Pages deployments passing are separate evidence and cannot close task 030.
- Original task 030 and unresolved recorded-only, physical device, quality and production checks remain open until matching test reports exist. Next action: inspect #40126871251 steps and logs, fix actual failures, rerun with evidence, then tick only covered subtasks.

## Continuation: 25 October 2026 — actual-MP3 wall-clock acceptance

- Task 030 still **OPEN**. Added [real-time-hold.e2e.mjs](real-time-hold.e2e.mjs) at commit [76796a7](https://github.com/Parris-Tech-Services/GentleMovement/commit/76796a7ce36823315686b171b1edc7388638dac2): Chromium test uses actual decoded ElevenLabs MP3s, no virtual clock, no playback-rate acceleration, tests an actual 30-second prescribed hold, pause/remainder-preserving resume, confirms no native speech synthesis, and records wall-clock evidence. It is a *representative timed hold*, not the entire five-exercise full real-time narrated sequence.
- Fixed the full-session local HTTP server's Windows path check at [248d57f](https://github.com/Parris-Tech-Services/GentleMovement/commit/248d57f60cd59e3fb03a1029e142bb9ccb129a6c). The existing `recorded-session.e2e.mjs` test uses real media with accelerated playback and virtual exercise-clock waits; still distinct from a true full-duration real-time check.
- Added and enabled [recorded-session-acceptance.yml](.github/workflows/recorded-session-acceptance.yml), triggering on relevant changes and manually. Initial Windows runner run [#40126871251](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40126871251) queued while the personal runner was occupied. Switched to `ubuntu-latest` because this repository is **public** and standard GitHub-hosted actions are free for public repositories, committed [9b42308](https://github.com/Parris-Tech-Services/GentleMovement/commit/9b423080e5110a8dd3f0ecdded02e0b3f64a451e).
- At latest check [#40127260233](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40127260233) is **pending** with no completion conclusion. **Do not claim timing/audio success** from a committed test alone. The 20/55 previously checked subtask baseline is unchanged; none newly marked complete until actual run results.

**Exact next action:** Review run #40127260233 and its per-step logs, fix browser test issues, rerun and capture timestamps; tick the specific task-030 substep only after faithful evidence. If Actions cannot schedule, use a reviewed non-billable browser environment; never substitute a mocked full session as a real-time clinical test.


## 27 October 2026 — review-gate Auto Mode fix (new user-requested task)

- **Symptom:** Programme from 22 October expired after 26 October (Australia/Sydney), causing `Start Auto Mode` and `Start manually` to display a close-only review dialog. User could not start the saved neck routine.
- **Root cause:** `startAutoMode()` called `start()` on expiry, and `start()` always returned after a non-actionable review warning.
- **Fix:** Both entry paths show a review warning with an explicit continuation choice. Auto continuation starts hands-free mode; manual continuation retains the pre-session check-in. Prescription, expiry, warnings, and reminder suppression are unchanged. Review-due status remains visible in Today and session views; no renewed clinician approval is implied. Cache version bumped to v16.
- **Regression:** Extend `auto-mode.e2e.mjs` with 27 October simulated Sydney date, no silent start, explicit auto start and manual start after acknowledgement. Existing in-period Auto Mode test remains.
- **Status:** PARTIALLY COMPLETE pending automated test execution, successful GitHub persistence, Vercel deployment and live mobile verification. Do not claim deployed until checked.


### 27 October follow-up validation
- GitHub commit `24144ce75c9183dce6cbad75141aacdf7265e56b` pushed on `main`; automated Pages build passed.
- Initial existing recorded-session Actions job [#40406730969](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40406730969) failed on **its old wall-clock test setup**: `real-time-hold.e2e.mjs` clicked `Skip` before acknowledging the now-due review modal. This tests the newly exposed review behaviour, not a syntax or build error.
- Corrected that wall-clock test to explicitly acknowledge the review when shown. Added the new 27 October Auto Mode/browser test to the automatically triggered public repository Actions acceptance workflow, before long audio tests. It will exercise both continuation paths and original within-period flow. **Results pending; do not claim passed until observed.**
- The Vercel production release initially showed `QUEUED`; recheck after the latest commit and report actual state, not just a GitHub push.


### 27 October public-release validation
- At commit `01b75afb25369a0ee337583e1ff30a6ee2994c46`, GitHub Actions mobile expired-programme Auto Mode regression **PASS** and real-wall-clock 30-second hold **PASS** (run [#40407131982](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40407131982)); full recorded session test still executing at the time of this note.
- GitHub Pages deployment for the same commit succeeded; the deployment job explicitly reported environment URL `https://parris-tech-services.github.io/GentleMovement/`.
- Added `pages-live-review.e2e.mjs`, an independent mobile-Chromium test against the actual published URL, checks exact source SHA, review acknowledgement, running Auto Mode and no JS exceptions. Linked it into free public GitHub Actions; **live interaction outcome pending the Actions run**.
- Vercel deployments for the fix still reported `QUEUED`, not READY. GitHub Pages is the proven publication fallback; do not claim the Vercel alias has updated.


## 27 October 2026 — tested resolution of review gate (updated evidence)

**VERIFIED COMPLETE — GitHub Pages published mobile experience.** Source commit `963deff7b07cd2df4b440529da7f060a86f6c04a` includes the review acknowledgement and online test. Production URL: https://parris-tech-services.github.io/GentleMovement/

- Github Pages workflow [#40407131557](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40407131557) deployed previous code commit `01b75afb25369a0ee337583e1ff30a6ee2994c46`, which includes the functional changes. New Pages workflow for `963deff7` also triggered.
- Automated regression run [#40407131982](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40407131982): JavaScript syntax/core tests **PASS**, mobile Auto Mode including 27 Oct review acknowledgement and manual continuation **PASS**, real 30-second hold **PASS**, real recorded audio online and offline **PASS**. This earlier run completed successfully.
- New run [#40407643818](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40407643818): public GitHub Pages mobile Chromium acceptance **PASS** including checking published app.js SHA matches checkout, dismissal/acknowledgment choice, `session.auto===true`, session heading and no page exceptions. This establishes production Pages interaction rather than only localhost results. Remaining steps of the newest full audio workflow were in progress when last checked.
- Prescription dates/holds and automatic reminder suppression remain unchanged. User can explicitly opt into the old dated plan after review warning. This does not claim an updated clinician plan.
- **PARTIALLY COMPLETE — Vercel production alias** (`https://gentle-movement.vercel.app`) still had newer Git-triggered deployments **QUEUED** despite successful Pages publication. No proof the Vercel alias serves updated code. Do not mark that particular host complete.
- No physical Samsung device/browser lock-screen test performed. Hands-free playback remains subject to browser/device limits documented in existing audio tracker. Those original audio tasks remain open where not otherwise verified.

Next: if Vercel deploys, verify exact release SHA and live modal flow there before declaring the original alias updated; otherwise use GitHub Pages as the supported live entrypoint.


## 27 October 2026 — corrected unsupported prescription stop date

**VERIFIED COMPLETE — false expiry removal and live Pages Auto Mode.**

- Source clarification: The 22 October clinician summary specified an intensive exercise frequency over an initial 3–4 days, and follow-up if symptoms remained troublesome. It did **not** specify an exercise cessation date. The public source must not claim otherwise. Original patient PDF remains private and has **not** been committed to GitHub.
- Fixed `programmes.js`: removed `expiresOn: "2026-10-26"` and distinguished follow-up guidance from an exercise stop date. The original instructions, repetition counts, hold durations and symptom precautions were not changed.
- Updated mobile `auto-mode.e2e.mjs`: at 27 October Sydney time, both automatic and manual sessions start without an invented expiry modal. Updated the live GitHub Pages browser test to check the published programme content against the source SHA and verify direct Auto Mode. Updated the real-time audio test to stop expecting an expiry acknowledgement.
- Changed `sw.js` to shell cache v17 to replace older installed copies.
- Added `domain.test.mjs` regression and lightweight free GitHub Actions workflow `clinical-plan-regression.yml`. Workflow [#40409867621](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40409867621) **PASSED**.
- Browser acceptance workflow [#40409251682](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40409251682) passed syntax/core, mobile auto/manual, and **actual published GitHub Pages direct-start** tests. Remaining extended audio steps were still running at this checkpoint.
- GitHub Pages is published and usable at `https://parris-tech-services.github.io/GentleMovement/`. The old Vercel alias had QUEUED Git deployments and must not be described as serving this fix until verified.
- Outstanding: verify the remainder of the audio workflow; the original unrelated voice/device acceptance tasks remain distinct.



## 29 October 2026 — GM-031.01 voice engine tracing and runtime branch acceptance

- Objective: in source `app.js`, inspect `say()`, `cancelSpeech()`, selected provider, approved-track paths, exact Naomy VoiceBank adapter, premium manifest and every failure path. No clinical dosing or original MP3 changes.
- Branch: `audit/gm031-voice-routing-20261029`. Added `tests/voice-routing-gm031.test.mjs` at `6026ea563dc65f2ed3ca3b8f0f46cb111fed3e3b` and `.github/workflows/gm-voice-routing.yml` at `7a3984d5c440dfbaf86fb1ba03078c9431d2f4bc`.
- **PASS:** [GitHub Actions run 40826496521](https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/40826496521), job `recorded-routing` success, source HEAD `7a3984d5`. Ten simulated runtime-dispatch branches plus existing clinical audio acceptance tests in Node 22. Tests invoke the actual extracted `say()` / `cancelSpeech()` source under browser API doubles, without paying for audio. Verified local assets used in recorded mode, device TTS only if explicitly selected, missing/error/reject cases fail closed and preserve Auto Mode safety, and old media canceled.
- **GM-031.01 VERIFIED COMPLETE for source routing and controlled branch tests**; updating its checklist and triage on this branch. It is NOT a real wall-clock, audible, physical Android or production source-interaction playback test. Those remain OPEN under GM-031.03, GM-030.02 and other original IDs. The original 148 MP3s and current clinical instructions were not touched.
- Next: open/merge reviewed PR after exact CI check, then update [VoiceBank central index](https://github.com/Parris-Tech-Services/ParrisVoiceBank/blob/main/docs/GENTLE_MOVEMENT_AUDIO_TASK_INDEX.md). Proceed to `GM-031.03` with simulated slow/stalled downloads, repeated exercises and timer transitions. Do not claim deployment UX tested merely due test-only code changes.


## 6 November 2026 — existing completion enforcement repairs

Owner ChatGPT Work; branch fix/completion-evidence-20261106. Scope limited to existing completion gate, runner, tests, ledger status and workflow. Clinical/audio tasks, recordings and IDs preserved. No correspondence or model generation.

Baseline: completion-gate accepted invented `test run #1`; runner ignored status-complete objectives and exited success after passing tests with open acceptance. Workflow commit 33036f57 on 24 October made PR-label/schedule checks unreachable to cap costs.

Repaired: exact baseline requirement retention; hash/check/commit-bound evidence plus actual test rerun or current-source/live-asset comparison; invented references rejected; report.json consumed by runner; stale-report removal; unresolved acceptance and repair proposals nonzero. Historical evidence remains recorded but GM-AUDIO-001 reopened pending real current verification. Do not fabricate new receipts to restore complete status.

Local tests: 11 Node gate regressions PASS and 6 Python runner tests PASS; Python syntax PASS. Includes original criterion drop, false complete with open live criterion, invented URL/prose, stale SHA, failed actual test hidden by pass claim, tampered digest, interrupted work and genuine positive execution. Python behavioural tests mock API/unit-test outcome, not whole production deployment. Live browser/audio and full project regressions not claimed.

Cost review: repo public; standard Ubuntu runner free under current GitHub documentation, three-minute cap, read-only, no artifacts/models. Re-enabled lightweight existing PR/main gate only; private-repo automatic execution stops. API repair remains manual. Strict label enforcement is configured; exact-head Actions execution/merge/main readback and branch-protection capability remain to verify. Broader original-request semantic coverage, unsupported clinical/device checks and protected Windows notary remain unproven.


Operational demonstration: exact repair head 3e54de2d passed automatic PR report/self-test run https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42120760036 . Deliberately applying ready-for-completion for a negative end-to-end test triggered run https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42120878900 : all 11 Node and 6 Python tests passed, baseline loaded successfully, then strict acceptance step failed because five original criteria remain unverified. This is the expected rejection, not a test failure to conceal. The test label will be removed because this PR repairs the gate and does not claim completion of the audio project. Independent reviewing agent reran 11+6 tests and inspected implementation; parent also reviewed its AgentCheck/LLMAccountability work. Merge/main readback still pending at this checkpoint. Known limits remain explicitly open.


Repair scope RELEASED: PR https://github.com/Parris-Tech-Services/GentleMovement/pull/8 merged as dd765cf4b654289462f9d96d58a7e159fe695118. All seven source/test/ledger/doc/workflow blob hashes match independently tested local bytes; checkpoint read back from canonical main. Automatic main completion run https://github.com/Parris-Tech-Services/GentleMovement/actions/runs/42121173915 SUCCESS; expected strict negative run42120878900 remains historical proof. Main Pages build/deploy run42121172636 also succeeded, but this is a gate-only repair and does not close original audio/browser/physical-device acceptance. Branch-protection read returned403 Resource not accessible by integration; rulesets list empty, so mandatory merge-blocking cannot be certified through this connection. Full cross-project mission PARTIALLY COMPLETE. Continue original unmet acceptance from ledger and audio task registry; do not relabel them complete from this repair.

## GM #4 PARTIALLY COMPLETE — wip/gm-recorded
1. Audit PR 17 and reconcile Naomy assets (in progress).
2. Cover routine prompts offline and prevent device speech.
3. Test, release and verify https://gentle-movement.vercel.app (pending).
App checkpoint https://github.com/Parris-Tech-Services/GentleMovement/blob/wip/gm-recorded/WORK_CHECKPOINT.md

1. PR #17 (8341466) incorporated. ParrisVoiceBank main 76c410b holds the Naomy Set master and aligned excerpts. Reused verified starter words, approved tracks and existing local recordings. No Cartesia generation required.
2. v1.1.2 removes native playback and precaches narration. Vercel runs npm test before release. Regenerate inventory only after review with node scripts/audio-inventory.mjs --print > audio/recordings.json.
3. npm test passed 83 tests. Mobile Chromium auto-mode.e2e.mjs and real-time-hold.e2e.mjs passed. recorded-session.e2e.mjs passed online/offline both default and TEST_SETS=1 with zero native starts. Fixed duplicate playing event instrumentation. Extended completion checks for production run.
Next run CHROMIUM_PATH=/usr/bin/chromium GENTLE_MOVEMENT_URL=https://gentle-movement.vercel.app node recorded-session.e2e.mjs with and without TEST_SETS=1, plus verify-pack.e2e.mjs. Synthetic import covers approved generic cues. Unseen private imports lack guaranteed recordings and must stay local. Production and listening review pending.

## GM #4 — v1.1.2 production verification on main

1. PR #17 merged in 6136653 including 9400583. ParrisVoiceBank master 76c410b.
2. VERIFIED COMPLETE for all bundled programmes and the synthetic set import on https://gentle-movement.vercel.app at deployment dpl_6ZBh5iB7hfNiAuyZepePmEwdaNZQ. Evidence in completion/recorded-1.1.2.json. production-audio.e2e.mjs, shared-voice.e2e.mjs and verify-pack.e2e.mjs passed. All 176 files matched, decoded and played. Mobile Chromium recorded-session.e2e.mjs plus an archive variant (now integrated via PROGRAMME=1,2,3) completed ten online and offline sessions, zero native starts. Includes interruption, missing audio safety and completion. npm test passed 83. Media and exercise clocks accelerated except separate local real-time-hold.e2e.mjs.
3. Scope remaining open for private imports outside the verified catalogue and subjective listening on physical devices. Do not upload medical wording. For new generic cues review the spoken result, reconcile the inventory, then repeat the README tests.
