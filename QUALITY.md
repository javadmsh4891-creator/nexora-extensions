# Product quality evidence • provisional floor out of 100

This is a release-evidence score. Zero means no points substantiated for that category by this cycle. It cannot measure product-market fit. The internal target is 95. No product has met it. See AUDIT.md and TEST_REPORT.md for evidence and outstanding acceptance checks.

| Dimension | Total | Points supported this cycle | Evidence to earn the balance |
|---|---:|---|---|
| Function | 20 | 6 when a changed core behavior or its shared import routine has a passing behavioral test | Installed normal and edge flows |
| UI / UX | 20 | 3 for checked fixed-width layout declaration, complete icon family and inspected 16/32 px contact sheet | Measured layout, interaction and usability |
| Security / privacy | 15 | 4 for permission diff against baseline and per-product data mapping | Runtime grant/denial and independent review |
| Reliability | 15 | 4 for targeted regression or negative test | Integration, concurrency, restart and upgrade evidence |
| Performance | 10 | 4 for measured generation benchmark or observed idle scheduling change | Production-equivalent measurements |
| Competitive value | 10 | 2 for a cited public product comparison relevant to this release | User task comparison and retention |
| Accessibility | 5 | 1 for focus and reduced-motion styling in the package | Screen reader, keyboard, contrast and zoom runs |
| Internationalization | 5 | 1 for localized manifest, 1 for the common marked popup labels | Complete dynamic strings and native review |

| Product | Function /20 | UI /20 | Privacy /15 | Reliability /15 | Performance /10 | Competition /10 | A11y /5 | i18n /5 | Evidence /100 | Next check |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Bookmarks | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check browser sync and rename/delete from two windows. |
| Calc | 6 | 3 | 4 | 4 | 0 | 2 | 1 | 2 | **22** | Check exponent entry and history restore in installed Chrome. |
| Clean | 6 | 3 | 4 | 4 | 0 | 2 | 1 | 2 | **22** | Verify actual removal on an isolated seeded profile. |
| Colors | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check screen-picker denial and forced-colors mode. |
| Dark | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test embedded video, dark sites and repeated restores. |
| Focus | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check nested article layouts and unsupported pages. |
| Hub | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check favorites and localized searches in an installed profile. |
| Images | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check lazy-loaded images and the 5,000-record cap. |
| Links | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test very large link lists and restricted pages. |
| Media | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check multi-player and cross-origin embedded playback. |
| Notes | 6 | 3 | 4 | 4 | 0 | 0 | 1 | 2 | **20** | Test concurrent normal edits and profile quota behavior. |
| Outline | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check dynamic headings and motion settings on a live site. |
| PageInfo | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test stale results after a failed repeat scan. |
| Password | 6 | 3 | 4 | 4 | 4 | 2 | 1 | 2 | **26** | Check clipboard denial and screen-reader status announcements. |
| Paste | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test many rules and slow user-supplied expressions. |
| QR | 6 | 3 | 4 | 4 | 0 | 2 | 1 | 2 | **22** | Test PNG export and clipboard image permissions on actual browsers. |
| RTL | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 1 | **9** | Test optional host access, installation upgrade, keyboard panels and font library. |
| Read | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test CJK, Persian half-spaces and repeat measurements. |
| Sessions | 6 | 3 | 4 | 4 | 0 | 2 | 1 | 2 | **22** | Check bulk restore with discarded tabs and simultaneous edits. |
| Shot | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check high-DPI crop coordinates and popup dismissal. |
| Tables | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Test large tables and merged-cell handling. |
| Tabs | 6 | 3 | 4 | 4 | 0 | 0 | 1 | 2 | **20** | Test navigation and pin changes while confirmation is open. |
| Tasks | 6 | 3 | 4 | 4 | 0 | 0 | 1 | 2 | **20** | Check simultaneous ordinary edits and bulk-complete behavior. |
| Text | 0 | 3 | 4 | 0 | 0 | 0 | 1 | 2 | **10** | Check multilingual boundaries and large-text responsiveness. |
| Timer | 6 | 3 | 4 | 4 | 4 | 0 | 1 | 2 | **24** | Check browser restart, sleep/wake and notification denial. |
| Toolbox | 6 | 3 | 4 | 4 | 0 | 0 | 1 | 2 | **20** | Check clipboard and large Unicode inputs in Chrome. |
| URL | 6 | 3 | 4 | 4 | 0 | 0 | 1 | 2 | **20** | Test permanent links with provider-specific signature names. |
| Units | 6 | 3 | 4 | 4 | 0 | 2 | 1 | 2 | **22** | Check localized number entry and formatting on Persian Windows. |
