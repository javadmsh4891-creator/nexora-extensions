# Test report • 1.8.0

| Executed check | Result | Evidence boundary |
|---|---|---|
| node --test qa/*.test.mjs | 38/38 passed | Runs production logic; popup tests use simulated DOM, storage, locks, timers and browser APIs. |
| python3 qa/decode_qr.py | 27/27 raster round trips passed | JavaScript production encoder and paintQR pixel coordinates decoded using the independent native libzbar. All four levels, all three sizes, Persian/emoji and larger payloads covered. Browser clipboard and PNG download were outside this test. |
| python3 qa/verify.py | 28 manifests/popup inventories, 224 PNGs, 56 locale catalogs, 108 application JS syntax checks passed | Checks dimensions, declared resources, import paths, fixed sizing declarations and matching locale keys. It does not measure rendered layout. |
| Permission diff | 28/28 match original declarations | Required, optional, host, optional host, static content scripts and web-accessible resources compared to the supplied archive. |
| Independent packages | 28 ZIPs with manifest at root | Every independent package is CRC-tested and compared byte-for-byte to its product directory during packaging. |
| Toolbar assets | 16 and 32 pixel contact sheet inspected | URL glyph was revised to differentiate it from Links. The original toolbar size variants of other products are retained. |
| Performance | Raw samples and measurement boundaries in PERFORMANCE.md | Node microbenchmark; no browser CPU/RAM or popup latency data. |

The tests cover parser precedence, right-associative powers, percent, Persian numerals, invalid domains, all pairs within each conversion category, password minima, ambiguity exclusion, signed-link byte preservation, selective restore order, duplicate revalidation, failed/import retry, duplicate import suppression, clock scheduling, confirmation reset and late conversion invalidation.

Native Chrome/Edge/Brave/Firefox execution, screen reader, OS clipboard/export permissions, end-to-end migration, and real screenshots remain outstanding. The isolated workspace had a Chromium launcher without its executable; the cloud browser's URL policy denied a local preview file. No destructive browser test used user data. PREVIEW.html is an offline interactive preview of four products and is not an installed-browser screenshot.

Runtime: Node v24.22.3. Commands are listed in CONTRIBUTING.md.
