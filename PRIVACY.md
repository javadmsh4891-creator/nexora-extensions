# Local data and privacy

No analytics library, telemetry endpoint or paid API was added. Direct network-call review of the extension scripts found a packaged catalog read in Hub and a local screenshot data-URL conversion in RTL. Opening a saved URL or browser page is a user-triggered navigation. Live network activity on host web pages has not been measured.

See AUDIT.md and the PRODUCT.md inside each extension for the input, persistence and permission map. Appearance preferences belong to the extension profile. Bookmarks acts on the browser bookmark database, which can follow the browser's own sync settings. Local exports can contain full URLs, note content and other private material.

Notes keeps a local draft. Tasks, sessions, timer state, palettes, favorites and calculator history persist where their products require it. Password never writes a generated password to its storage. Shot keeps its capture in popup memory. RTL has a separate capture workflow and stores the latest capture and custom fonts in IndexedDB. Its detailed disclosure is NEXORA_RTL/PRIVACY_FA.md.

The catalog and preview include no analytics. The offline preview uses temporary calculator history and does not request extension permissions. Data retention after uninstall, privacy disclosures for a public listing and a support contact require release-owner review before store submission.
