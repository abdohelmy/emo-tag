/*
 * config.js — the only file you need to edit to wire up external links and labels.
 *
 * CODE_URL          Public repository URL once the code is released ('' keeps the "coming soon" placeholder).
 * WANDB_SOURCE_URL  Optional public link to the original W&B report. If set, an "Open original report" link is
 *                   shown on the Experiments page. Leave '' to show no W&B link at all.
 *                   Do NOT paste a share link that contains "?accessToken=..." — that would publish the token.
 * WB_RUN_LABELS     Display names for the W&B runs, keyed by run ID. The name logged to W&B stays visible
 *                   under "Run details" on the Experiments page.
 * WB_RUN_STYLE      Line colour (and optional dashed: true) per run on the Experiments page.
 */
window.CODE_URL = '';
window.WANDB_SOURCE_URL = '';
window.WB_RUN_LABELS = {
  '8u8tabu6': 'SFT omni-7b',       // W&B name: Emo-Chrono-proj-omni-7b-default-org
  '0ywhi7q8': 'SFT omni-3b',       // W&B name: Emo-Chrono-proj-omni-3b-default
  'zdarrmxb': 'Emo-TAG omni-3b',   // W&B name: Emo-Chrono-proj-omni-3b
  'svvpdrq1': 'Emo-TAG omni-7b'    // W&B name: Emo-Chrono-proj-1-omni
};

window.WB_RUN_STYLE = {
  // colour = backbone (blue: omni-7b, orange: omni-3b); pale = SFT, strong = Emo-TAG. Set dashed: true for a dashed line.
  '8u8tabu6': { color: '#8aa6c8' },   // SFT omni-7b
  'svvpdrq1': { color: '#1d5fd1' },   // Emo-TAG omni-7b
  '0ywhi7q8': { color: '#dba27c' },   // SFT omni-3b
  'zdarrmxb': { color: '#c2410c' }    // Emo-TAG omni-3b
};
