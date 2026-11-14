# Accessibility implementation and verification

Target: WCAG 2.1 Level AA. Last source review: 2026-11-14.

Status: frontend remediation implemented; full conformance has **not** been established.
The source/component checks do not run a browser, axe, NVDA, VoiceOver, or Orca.
Do not describe this project as "100% compliant" until the complete-page and
complete-process evaluation below is performed and its results are recorded.

## Implemented behavior

- Every routed page has a focusable `main-content` target, including loading and
  error states. Main content follows the repeated navigation.
- Route changes update the document title and focus the new main content after
  lazy loading. Fragment navigation focuses the destination section. Initial
  loading does not steal focus from the skip link.
- Native buttons, inputs, checkboxes, selects, range inputs, and category radio
  groups provide their standard keyboard interaction. Styled links remain links.
- Game answer shortcuts work only while focus is inside the answer group;
  ordinary page typing and speech-generated character keys cannot submit answers.
- Dialogs are named, trap focus, support Escape when dismissible, restore focus,
  and make the background inert. A stack handles overlapping dialog lifecycles.
- Inputs associate labels, helper text, and validation messages. Account/password
  failures and verification errors remain available. Submitting an invalid form
  focuses its first `aria-invalid` control. Authentication fields use appropriate
  autocomplete purposes; verification fields support numeric input and paste.
- Loading buttons retain their action name and expose `aria-busy`.
- Notifications do not expire or evict unread messages. The scrollable history
  can be collapsed without losing messages. Dismissal preserves keyboard focus.
  A separate polite live region announces new messages, not history removals.
- Questions, results, failures, and search results have status/alert announcements.
  The countdown is not announced on every tick; it has a five-second warning.
- Text palettes and common tinted surfaces have calculated contrast regression
  checks. Danger buttons use dark text on solid light red. Interactive field
  boundaries have stronger contrast; focus remains visible.
- Reduced-motion preferences are respected. The global "Pause animations"
  control can pause continuing animation without changing OS settings.
- The leaderboard exposes table/row/header/cell relationships. Its horizontal
  scroll region is keyboard reachable; narrow screens retain all columns.
- Score history has a native table alternative to its chart. Locked achievements
  retain readable text and expose their locked/unlocked status as text.
- Native high-contrast mode, long verification keys, narrow layouts, and text
  wrapping receive explicit support. Browser verification is still necessary.

## Automated checks

From `frontend/`:

```sh
npm run check:a11y
npm run build
node scripts/check-game.mjs
node scripts/check-results.mjs
node scripts/check-loading.mjs
node scripts/check-profile-settings.mjs
node scripts/check-progress.mjs
```

The accessibility command tests generated markup, source structure, color math,
and real component/event logic with deterministic DOM stand-ins. It covers modal
Tab wrapping/restoration/isolation/cleanup, native radio markup, scoped answer
shortcuts, busy-button names, form associations, and route titles. It does **not**
measure rendered layout or prove compatibility with a particular screen reader.

## Required acceptance audit

Record browser/OS, assistive technology/version, commit, date, route/state, result,
and defect reference for each check. Use actual backend integration for the final
login, multiplayer, account-update, and result flows. Demo fixtures are not proof
of real backend timing or authentication behavior.

| Area / WCAG 2.1 criteria | Evidence and remaining verification |
| --- | --- |
| 1.1.1 Non-text content | Check every meaningful image/graph and avatar name; decorative images must be ignored. Score-history table is available. |
| 1.2.1–1.2.5 Media | No prerecorded/live audio or video player currently identified. Reassess if media is introduced. |
| 1.3.1 Relationships | Labels, native groups, headings, leaderboard table roles, and chart alternative implemented; inspect the browser accessibility tree. |
| 1.3.2 Meaningful sequence | Check DOM reading order against mobile/desktop visual order, including podiums and auth cards. |
| 1.3.3 Sensory characteristics | Verify instructions do not rely on color, location, or shape alone. |
| 1.3.4 Orientation | Test portrait and landscape with no orientation restriction or missing controls. |
| 1.3.5 Input purpose | Verify login, registration, reset, and account autofill purposes in browser/AT. |
| 1.4.1 Color | Verify correct/incorrect, selected, ready/left, rank movement, and locked states have non-color equivalents. |
| 1.4.2 Audio control | No autoplay audio currently identified; reassess if added. |
| 1.4.3 Text contrast | Token math is checked; measure actual composited text over every image/gradient in default, hover, selected, and error states. |
| 1.4.4 Resize text | Test 200% text enlargement without loss of content or functions. |
| 1.4.5 Images of text | Brand logos are the identified exception; check new assets for meaningful text. |
| 1.4.10 Reflow | Test 320 CSS-pixel width / 400% zoom. The data table may scroll in two dimensions, but the page and ordinary controls must reflow. |
| 1.4.11 Non-text contrast | Measure focus, fields, selected controls, and essential chart graphics; test forced colors. |
| 1.4.12 Text spacing | Apply 1.5 line height, 2em paragraph spacing, .12em letter spacing, .16em word spacing; verify nothing is clipped. |
| 1.4.13 Hover/focus content | Check charts, menus, tooltips, and disclosures for dismissibility, hoverability, and persistence. |
| 2.1.1 Keyboard / 2.1.2 No trap | Complete every flow using Tab, Shift+Tab, Enter, Space, arrows, and Escape. Verify closing dialogs and menus returns focus appropriately. |
| 2.1.4 Character shortcuts | Source/event regression verifies answer-group focus requirement; test with speech input and screen-reader browse mode. |
| 2.2.1 Timing | **Assessment required:** synchronized multiplayer and speed scoring may qualify for the real-time/essential exception. Verify that rationale against actual game behavior; it is not automatic. Notifications have no expiry. See below. |
| 2.2.2 Pause/stop/hide | Test pause-animation control, OS reduced motion, continuing brand/background movement, and nonessential live updates. |
| 2.3.1 Flashes | Inspect animations and server-driven state transitions for excessive flashing. |
| 2.4.1 Bypass | Activate skip link on every route and each loading/error state; next Tab must not re-enter preceding navigation. |
| 2.4.2 Titles | Route-specific titles implemented; verify browser back/forward and authentication redirects. |
| 2.4.3 Focus order | Verify routes, validation, modal transitions, notifications, and mobile menus preserve a logical focus order. |
| 2.4.4 Link purpose | Verify contextual names, repeated room links/buttons, policy links, and icon controls. |
| 2.4.5 Multiple ways | Navigation and contextual links exist; verify all applicable non-process pages can be located in more than one way. |
| 2.4.6 Headings/labels | Inspect heading lists and form labels for each page/state. |
| 2.4.7 Focus visible | Inspect each interactive element at desktop/mobile widths and under zoom/forced colors. |
| 2.5.1 Gestures / 2.5.2 Cancellation | No custom multipoint/path-only gesture identified; verify actions occur on click/release and keyboard alternatives work. |
| 2.5.3 Label in name | Verify visible text occurs in accessible names, including voice-control commands and loading buttons. |
| 2.5.4 Motion actuation | No device-motion-only interaction identified; reassess if added. |
| 3.1.1 Page language / 3.1.2 Parts | HTML declares English. Audit AI-generated questions and other-language text; annotate language where appropriate. |
| 3.2.1 Focus / 3.2.2 Input | Focusing controls must not submit/change context; verify selects, radios, authentication steps, and toggles. |
| 3.2.3 Navigation / 3.2.4 Identification | Shared navigation and controls implemented; verify consistency across routes and responsive layouts. |
| 3.3.1 Errors / 3.3.2 Instructions / 3.3.3 Suggestions | Verify client/server errors are specific, persistent, associated with fields, and actionable; check every auth and 2FA step. |
| 3.3.4 Error prevention | Verify deletion confirmation, editable account data, and signup agreement flows before irreversible changes. |
| 4.1.1 Parsing / 4.1.2 Name-role-value | Source scan rejects nested interactive elements. Run rendered-DOM checks for duplicate IDs, invalid relationships, and missing/incorrect names, roles, or states. |
| 4.1.3 Status messages | Test announcements with NVDA/Firefox or Chrome, VoiceOver/Safari, and Orca/Firefox as available. Confirm messages are useful, not missing, duplicated, or excessively chatty. |

### Timing decision

The frontend must not pretend to extend the server's deadline. The product owner
and evaluator need to establish whether synchronized rounds and speed scoring
make timing essential, with no possible timing-independent alternative. Rules
are available in the lobby before starting. If that exception does not apply,
full conformance requires a server-supported way to turn off, substantially
adjust, or extend the time limit (or a conforming equivalent flow). That is a
separate backend/product decision and has not been implemented here.

### Manual scenarios

1. Public landing/policies → registration/verification → login/2FA/reset.
2. Home → create room (all radio/slider choices) → invite/join → ready/start.
3. Game → keyboard answer → submission/rejection/timeout → reconnect → reveal.
4. Browser Back → Stay/Leave; failed leave → retry; finish → results → rank dialog.
5. Profile → score table/match dialogs → avatar save success/failure.
6. Settings → invalid/valid account and password edits → 2FA success/failure → deletion confirmation/cancellation.
7. Leaderboard → search/filter/sort/paginate, horizontal scrolling, empty/error/retry.
8. Open/close every menu and dialog; hide/show/dismiss notifications; pause motion.

Run these with keyboard only, representative screen readers, browser zoom, user
text spacing, forced colors, and a speech-input workflow. Run axe-core or an
equivalent automated browser scan on representative states as an additional
check, not as the only acceptance test.

References: [WCAG 2.1](https://www.w3.org/TR/WCAG21/),
[W3C evaluation guidance](https://www.w3.org/WAI/test-evaluate/),
[timing adjustable](https://www.w3.org/WAI/WCAG21/Understanding/timing-adjustable.html).
