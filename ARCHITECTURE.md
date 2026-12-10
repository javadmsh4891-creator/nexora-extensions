# Architecture

Each NEXORA_* folder is a standalone MV3 application with a local manifest, action popup and local assets. Packages have no runtime imports outside their own folder. Paste, Focus, RTL and Timer declare service workers for their existing background responsibilities.

The common shell runs localize.js before nexora-ui.js and the product controller. Stable _locales keys target data-msg attributes. Translating labels does not change option values or imported records. RTL retains its independent popup, theme, options and workspace. Chrome supplies manifest description localization there.

shared/ contains the common controller, localization binder, CSS template, product-specific CSS inserts, accessibility styles and backup merge routine. tools/sync_shared.py vendors these into each installable directory. Run it after editing canonical files. Product scripts remain local. The QR encoder/renderer, calculator parser, converter, password generator, tab duplicate planner and session restore component are independently testable.

Backup imports retain the existing array and field formats. They validate incoming rows, obtain a lock, load the current stored array, compute additions, write once and then publish the result to the popup. Unchanged imports skip the write. Each origin has an independent lock and storage namespace.
