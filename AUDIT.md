# Inventory and audit • 1.8.0

All 28 manifest permission sets, optional permissions, content-script registrations and web-accessible resource declarations were compared against the supplied archive. The table gives source-inspected behavior. Browser and screen-reader exercises in the last column are pending. Product-specific use and permission purpose appear in each PRODUCT.md.

| Product | Version | Required permissions | Data behavior | Remaining exercise |
|---|---|---|---|---|
| Bookmarks | 1.7.0 → 1.8.0 | bookmarks, activeTab | Reads and changes the browser bookmark tree. An exported JSON contains bookmark titles, folders and URLs. | Check browser sync and rename/delete from two windows. |
| Calc | 1.7.0 → 1.8.0 | storage | Up to 40 expressions and results are stored locally. Clear history removes them after confirmation. | Check exponent entry and history restore in installed Chrome. |
| Clean | 1.7.0 → 1.8.0 | browsingData | Operates on profile-wide cache, browsing history and/or download history. Downloaded files remain on disk. | Verify actual removal on an isolated seeded profile. |
| Colors | 1.7.0 → 1.8.0 | storage | Saves selected color values locally. The screen picker requires a user gesture and browser support. | Check screen-picker denial and forced-colors mode. |
| Dark | 1.7.0 → 1.8.0 | activeTab, scripting, storage | A temporary filter changes the active page. Brightness and warmth are stored locally. | Test embedded video, dark sites and repeated restores. |
| Focus | 1.7.0 → 1.8.0 | activeTab, scripting, storage | Reads the presence of article content, adjusts its style and stores appearance settings locally. | Check nested article layouts and unsupported pages. |
| Hub | 1.7.0 → 1.8.0 | storage | Loads the bundled catalog within the extension. Favorite product names are stored locally. | Check favorites and localized searches in an installed profile. |
| Images | 1.7.0 → 1.8.0 | activeTab, scripting | Keeps image URLs, alternate text and dimensions in popup memory. Exports are user initiated. | Check lazy-loaded images and the 5,000-record cap. |
| Links | 1.7.0 → 1.8.0 | activeTab, scripting | Reads page link labels and HTTP(S) addresses into popup memory. Opening a result navigates to its site. | Test very large link lists and restricted pages. |
| Media | 1.7.0 → 1.8.0 | activeTab, scripting | Controls media elements on the active page. Selection and controls are transient. | Check multi-player and cross-origin embedded playback. |
| Notes | 1.7.0 → 1.8.0 | storage | Local notes and draft text remain in this extension profile. Exported backups contain the note bodies. | Test concurrent normal edits and profile quota behavior. |
| Outline | 1.7.0 → 1.8.0 | activeTab, scripting | Reads heading text from the active document and holds it for the popup session. | Check dynamic headings and motion settings on a live site. |
| PageInfo | 1.7.0 → 1.8.0 | activeTab, scripting | The report contains page URL, metadata, headings and counts. It stays in popup memory until explicitly exported or copied. | Test stale results after a failed repeat scan. |
| Password | 1.7.0 → 1.8.0 | — | Generation uses Web Crypto. The popup does not store generated values. Copy sends the value to the operating system clipboard. | Check clipboard denial and screen-reader status announcements. |
| Paste | 1.7.0 → 1.8.0 | storage, tabs | Regular expressions and paused state are stored locally. A content listener runs on web pages and frames; it changes event handling for matches. | Test many rules and slow user-supplied expressions. |
| QR | 1.7.0 → 1.8.0 | activeTab | Input and QR pixels are held in memory. Selecting current URL reads the active tab address. | Test PNG export and clipboard image permissions on actual browsers. |
| RTL | 2.0.4 → 2.0.5 | storage, scripting, activeTab | Stores settings, annotations, workspace data and imported fonts locally. The most recent capture may persist in IndexedDB. See PRIVACY_FA.md. | Test optional host access, installation upgrade, keyboard panels and font library. |
| Read | 1.7.0 → 1.8.0 | activeTab, scripting, storage | Reads article or selected text on the page and stores the speed preference locally. | Test CJK, Persian half-spaces and repeat measurements. |
| Sessions | 1.7.0 → 1.8.0 | storage, tabs | Stores session names, web addresses and dates locally. Opening tabs navigates to the selected destinations. Backups include full URLs. | Check bulk restore with discarded tabs and simultaneous edits. |
| Shot | 1.7.0 → 1.8.0 | activeTab | Captured pixels stay in popup memory until saved. The exported PNG can contain information visible on screen. | Check high-DPI crop coordinates and popup dismissal. |
| Tables | 1.7.0 → 1.8.0 | activeTab, scripting | Table contents appear in popup memory and optional exports. Selected leading formula characters are escaped on export. | Test large tables and merged-cell handling. |
| Tabs | 1.7.0 → 1.8.0 | tabs, tabGroups | Uses tab titles, addresses and tab-group operations in the current window. An export includes titles and URLs. | Test navigation and pin changes while confirmation is open. |
| Tasks | 1.7.0 → 1.8.0 | storage | Task text, priority, completion state and dates are stored locally and included in requested exports. | Check simultaneous ordinary edits and bulk-complete behavior. |
| Text | 1.7.0 → 1.8.0 | activeTab, scripting | Text and computed metrics stay in popup memory. Copy explicitly writes the result to the clipboard. | Check multilingual boundaries and large-text responsiveness. |
| Timer | 1.7.0 → 1.8.0 | storage, alarms, notifications | Stores timer state locally and uses browser alarms and notifications. | Check browser restart, sleep/wake and notification denial. |
| Toolbox | 1.7.0 → 1.8.0 | — | Transforms input locally. Clipboard writes and text downloads occur on request. | Check clipboard and large Unicode inputs in Chrome. |
| URL | 1.7.0 → 1.8.0 | activeTab | Processes full URLs in memory. Recognized signature keys preserve the original bytes. Opening a link navigates to its destination. | Test permanent links with provider-specific signature names. |
| Units | 1.7.0 → 1.8.0 | — | Conversions use local arithmetic and do not require browser permissions. | Check localized number entry and formatting on Persian Windows. |
