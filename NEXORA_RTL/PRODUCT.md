# NEXORA RTL 2.0.5

NEXORA RTL — Persian RTL, local fonts, annotation, reader, screenshots and browser workspace.

راست‌چین فارسی، فونت‌های محلی، یادداشت‌گذاری، مطالعه، عکس از صفحه و مدیریت فضای کار مرورگر

## Use

Open a site, grant access as needed and enable Persian layout. Use the section tabs for tools, appearance and fonts.

## Local data and permissions

Stores settings, annotations, workspace data and imported fonts locally. The most recent capture may persist in IndexedDB. See PRIVACY_FA.md.

- `storage` — Save the local data or preferences described above.
- `scripting` — Run the stated inspection or page adjustment on permitted tabs.
- `activeTab` — Access the page selected through the toolbar action for the workflow above.

Optional HTTP(S) site access enables site-specific RTL processing. Optional tabs and tabGroups enable Workspace functions. The local font and capture behavior is described in PRIVACY_FA.md.

## Distribution notes

English/Persian manifest text. Settings, workspace and popup contain mixed-language text. Browser-generated error messages follow the browser. The full catalog is under review for Persian coverage. Install by selecting the extracted extension directory with **Load unpacked**. Keep the existing directory and extension ID when upgrading. Feedback should include the browser version, product version and a reproducible sequence using sample content.

## Next verification

Test optional host access, installation upgrade, keyboard panels and font library.
