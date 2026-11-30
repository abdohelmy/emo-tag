# EMO-TAG project page

Static project website for **"Finding Emotions Where They Belong: Rethinking Audio Emotion Recognition
through Masked Temporal Affective Grounding"** (arXiv:2609.32804). Plain HTML/CSS/JS — no build step, no
dependencies, and no requests to any external service at runtime.

## Structure

    index.html                    Overview: header, abstract, contributions, span explorer, BibTeX, links
    method.html                   Method & Data
    results.html                  Results: tables, figures, takeaways, limitations
    experiments.html              Experiments: interactive charts from the W&B report snapshot
    assets/css/style.css          styles (light/dark theme, responsive)
    assets/js/main.js             shared interactions (nav, span explorer, result tabs, lightbox, copy)
    assets/js/experiments.js      Experiments page: SVG charts, hover readouts, section browser, CSV export
    assets/js/data.js             tables and qualitative examples transcribed from the latest paper revision
    assets/data/wandb-report.js   static snapshot of the W&B report (only loaded by experiments.html)
    assets/js/audio-examples.js   hero player and the "Listen" section on the overview page
    assets/data/audio-examples.js the three listening examples: benchmark label, verbatim model outputs, waveform envelope
    assets/audio/*.mp3            the three MELD test clips (mono MP3, converted from the supplied WAV files)
    assets/js/config.js           <-- EDIT THIS: code URL, optional W&B link, run display names
    assets/figures/fig1-7.png     Figures 1-7 cropped from the latest paper PDF (November 2026 revision)
    .nojekyll                     tells GitHub Pages to serve files as-is

The four pages are plain static HTML. The top navigation and footer are repeated in each file, so a change
to the navigation has to be made in all four. Old single-page links (index.html#results, index.html#exp=...)
are redirected to the right page by main.js.

## Paper content

Figures, tables and numbers follow the latest revision of the paper (the PDF dated November 2026), which is
newer than arXiv v1. The "Paper" and "arXiv" buttons still point to arXiv, which currently serves v1; update
them (or just wait) once the new version is on arXiv.

## Experiments section (W&B snapshot)

The Experiments section is a recreation of the authors' W&B report, built from data stored in
assets/data/wandb-report.js. The site never contacts W&B.

- Snapshot contents: the full logged history of the 4 runs for 71 line plots from the report's 11 panel grids.
  The *_avg_emotion_token_confidence and *_emotion_accuracy_fear_frustration_merged panels are
  intentionally left out.
- Hovering a chart shows every run's value at that training step in a tooltip, and the readout under every
  chart in the section updates to the same step. Without hovering, the readouts show the last logged values.
- Run display names and line colours are set in config.js. The pages themselves carry no provenance text;
  the source of the snapshot is documented only here and in the header of assets/data/wandb-report.js.
- Values are the logged values rounded to 6 significant digits; time is W&B's _runtime in hours.
- Charts open on training steps (switchable to time) with the smoothing set in the report. Smoothing is W&B's time-weighted EMA,
  recomputed in the browser from the raw values. Y-axes span the full data range (W&B may clip outliers).
- Section titles are derived from the metric prefixes (the report itself has a single heading, "Section 1").
- The share link that was used to read the report contains an access token and is deliberately NOT stored
  anywhere in the site.

To relabel runs or add links, edit assets/js/config.js:

    window.CODE_URL = 'https://github.com/<org>/<repo>';
    window.WANDB_SOURCE_URL = '';                       // optional PUBLIC report link (never one with ?accessToken=)
    window.WB_RUN_LABELS = { '8u8tabu6': 'SFT omni-7b', ... };
    window.WB_RUN_STYLE  = { '8u8tabu6': { color: '#8aa6c8' }, ... };   // line colour per run

Each report section is deep-linkable as experiments.html#exp=<section-id>, e.g. #exp=meld-test-multiple.

## Preview locally

    cd site
    python3 -m http.server 8000
    # open http://localhost:8000

Opening index.html directly from disk also works.

## Deploy to GitHub Pages

1. Push the contents of this folder to a repository (at the root, or in /docs).
2. Repository Settings -> Pages -> Source: "Deploy from a branch", pick the branch and / (root) or /docs.
3. The site is served at https://<user>.github.io/<repo>/.

All paths are relative, so the site works from any sub-path and on any static host (Netlify, Cloudflare Pages, S3...).
