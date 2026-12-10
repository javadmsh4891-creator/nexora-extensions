# Contributing

1. Preserve each installable directory, its manifest permission scope and its attribution. Place shared components in shared and run python3 tools/sync_shared.py.
2. For shared static labels update both _locales catalogs in the affected products. Retain machine values in selects. Use textContent for user data.
3. Run node --test qa/*.test.mjs, python3 qa/verify.py and python3 qa/decode_qr.py from this directory. The Python checks use lxml/Pillow; QR decoding uses system libzbar. No dependencies are required to install an extension.
4. Regenerate the offline sample with python3 tools/build_preview.py after changing a featured UI. Regenerate independent ZIPs with python3 tools/package_products.py.
5. Verify the affected flow on a disposable browser profile before proposing public release. Record failures and test environment in TEST_REPORT.md. Obtain owner authorization for public distribution.
