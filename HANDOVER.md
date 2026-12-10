# Handover • 1.8.0

مبنای توسعه بستهٔ ارسالی ۱.۷.۰ با ۲۸ محصول مستقل است. شمارهٔ RTL از ۲.۰.۴ به ۲.۰.۵ رسیده است. سورس آمادهٔ ادامه در پوشه‌های هر افزونه و shared قرار دارد. فهرست تغییرات در CHANGELOG.md آمده است.

Start with README.md, AUDIT.md, TEST_REPORT.md and TODO.md. The first open release decision is a real installation/upgrade test on a disposable Chrome profile. The workspace lacked a local Chromium executable and the available cloud browser disallowed local-file previews. No native popup screenshot or real browser compatibility claim is attached. PREVIEW.html embeds four actual popup implementations with a temporary storage/locale adapter for offline inspection.

The current scorecard is a test-evidence floor. Do not infer user adoption from it. Check QUALITY.md for the missing evidence. User-created folders, third-party notices, previous change history, extension permissions and storage keys have been preserved. No public release or account change was performed.

Developer entry points: tools/sync_shared.py, tools/export_icons.py, tools/build_preview.py, tools/package_products.py and qa/. Do not update generated shell CSS in only one product. To reproduce the Password microbenchmark, pass the extracted original Password logic.js to qa/benchmark.mjs.
