# Security review • 1.8.0

Reviewed all manifest permission sets against 1.7.0, runtime URL access, the shared popup DOM paths, and changed data handlers. The permission comparison covered required and optional permissions, host patterns, manifest content scripts and web-accessible resources. These fields match the baseline in all 28 products.

| Path | Change or observed boundary | Residual risk |
|---|---|---|
| Clean | Only three fixed data types and five supported time ranges can reach the remove call. A review, acknowledgement and a still-current selection are required. | Actual profile deletion needs verification on a disposable installed profile. |
| Password | Calls Web Crypto with rejection sampling. Minima cannot exceed length. Codes and generated passwords are transient. | The system clipboard is outside the extension's storage boundary. |
| Notes, Tasks, Sessions | Imported files retain 5 MiB and per-record validation. An origin lock serializes imports. Storage failure leaves the persisted list and import view unmodified. | Normal editing in two windows uses the existing whole-list save paths and can still overwrite another edit. |
| URL / Sessions | HTTP(S) validation remains at the relevant interfaces. Known signed URL keys preserve source bytes. Restore checkboxes carry exact URLs and use textContent. | Provider-specific signatures can use different names. Opening a destination causes ordinary browser navigation. |
| Shared popup | Static localized strings target explicitly marked elements and text attributes. The appearance SVG uses fixed project constants. No additional runtime dependency or web endpoint was added. | Full dependency and dynamic vulnerability certification remains open. |
| Paste / RTL | Paste registers on HTTP(S) pages and frames, toggled by user rules. RTL uses optional host grants. | Audit expensive imported regular expressions, frame behavior, hostile page content and host denial in a real browser. |
| Tabs | Recomputes duplicates and compares both ID and URL before removal. | Browser tab APIs do not offer an atomic compare-and-remove across navigation. |

For a private issue report, supply the version, browser build, expected behavior and a minimal synthetic example. Redact clipboard contents, access-bearing URLs, saved sessions and passwords. The owner has not designated a public security mailbox.
