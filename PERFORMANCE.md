# Performance observations • 1.8.0

| Metric | Baseline 1.7.0 | Current | Method |
|---|---:|---:|---|
| Generate 1,000 passwords of 24 characters, all four groups | 58.59 ms | 4.54 ms | Median of seven interleaved rounds per version in Node v24.22.3 after warm-up; actual Web Crypto, no output printed |
| Idle timer popup scheduling | 250 ms repeating interval | No idle tick scheduled | Old controller source vs timed API simulation of new controller; real CPU usage not measured |
| Total uncompressed bytes inside all 28 extension directories | 1,128,876 | 3,482,927 | Sum of all distributable files including documentation, locale catalogs and icon sizes |

Buffering cryptographically random integers reduces calls into Web Crypto while preserving rejection sampling. Raw times are in qa/benchmark-result.json. Run node qa/benchmark.mjs /path/to/old/logic.js to repeat. Values depend on hardware/runtime and do not predict popup-open latency.

The larger installed footprint buys high-resolution assets and bilingual catalogs. Large icon variants are distribution assets; the manifest still selects its toolbar sizes. Four service workers are declared in both versions. Popup latency, browser CPU/RAM, network requests, loaded script timing and actual large-page performance must still be measured on installed versions.
