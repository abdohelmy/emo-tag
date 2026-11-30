/*
 * data.js — every number in this file is transcribed from the paper
 * (latest revision, November 2026; newer than arXiv:2609.32804v1). Nothing here is estimated or invented.
 * Cell syntax: "main|sub" renders "sub" (e.g. a standard deviation) beneath "main".
 */
window.PAPER = {

  emotions: {
    neutral:     '#94a3b8',
    happiness:   '#f59e0b',
    sadness:     '#3b82f6',
    anger:       '#ef4444',
    surprise:    '#a855f7',
    fear:        '#14b8a6',
    disgust:     '#22c55e',
    frustration: '#f97316'
  },

  /* Appendix E — qualitative examples. Spans are [emotion, start_s, end_s]. */
  examples: [
    {
      id: 'E.1', outcome: 'success', title: 'Recognition + localization',
      sample: 'MELD_test_concat_000240_k2_1ea2e4937f',
      desc: 'EMO-TAG identifies both emotions and their boundaries. Audio-Reasoner also recognizes the emotions but misplaces the boundaries.',
      rows: [
        ['Reference',      [['anger', 0.00, 2.00], ['sadness', 2.75, 4.25]]],
        ['EMO-TAG',        [['anger', 0.00, 2.00], ['sadness', 2.75, 4.25]]],
        ['FlamingoNext',   [['frustration', 0.38, 2.79], ['sadness', 5.13, 6.00]]],
        ['Audio-Reasoner', [['anger', 0.00, 3.47], ['sadness', 3.47, 5.08]]]
      ]
    },
    {
      id: 'E.2', outcome: 'success', title: 'Transcription differences',
      sample: 'MELD_test_concat_000477_k2_948feb96e7',
      desc: 'FlamingoNext mishears the first utterance and labels it happiness; the reference is disgust. EMO-TAG gets both emotions and boundaries right despite errors in its own transcript.',
      rows: [
        ['Reference',      [['disgust', 0.00, 1.25], ['neutral', 2.00, 3.50]]],
        ['EMO-TAG',        [['disgust', 0.00, 1.25], ['neutral', 2.00, 3.50]]],
        ['FlamingoNext',   [['happiness', 0.00, 1.00], ['neutral', 3.00, 5.00]]],
        ['Audio-Reasoner', [['neutral', 0.00, 2.08], ['neutral', 2.08, 4.08]]]
      ]
    },
    {
      id: 'E.3', outcome: 'success', title: 'Three emotion spans',
      sample: 'MELD_test_concat_000285_k3_6033afb40c',
      desc: 'EMO-TAG recovers all three spans (while adding words to the final transcript). FlamingoNext splits the first utterance; Audio-Reasoner misclassifies the first and last emotions.',
      rows: [
        ['Reference',      [['disgust', 0.00, 3.25], ['neutral', 3.75, 7.75], ['neutral', 8.25, 10.50]]],
        ['EMO-TAG',        [['disgust', 0.00, 3.25], ['neutral', 3.75, 7.75], ['neutral', 8.25, 10.50]]],
        ['FlamingoNext',   [['disgust', 0.50, 2.40], ['disgust', 3.60, 7.80], ['neutral', 9.00, 12.00], ['fear', 12.50, 15.00]]],
        ['Audio-Reasoner', [['frustration', 0.00, 2.98], ['neutral', 2.98, 8.08], ['fear', 8.08, 10.56]]]
      ]
    },
    {
      id: 'E.4', outcome: 'failure', title: 'Right boundaries, wrong emotions',
      sample: 'MELD_test_concat_000026_k2_f016dc1781',
      desc: 'All three models label both utterances neutral, missing surprise and sadness. EMO-TAG still places both boundaries correctly.',
      rows: [
        ['Reference',      [['surprise', 0.00, 1.75], ['sadness', 2.75, 4.00]]],
        ['EMO-TAG',        [['neutral', 0.00, 1.75], ['neutral', 2.75, 4.00]]],
        ['FlamingoNext',   [['neutral', 0.24, 3.56], ['neutral', 4.78, 5.94], ['neutral', 6.54, 7.34]]],
        ['Audio-Reasoner', [['neutral', 0.00, 2.98], ['neutral', 3.06, 4.08]]]
      ]
    },
    {
      id: 'E.6', outcome: 'failure', title: 'Incomplete temporal coverage',
      sample: 'MELD_test_concat_000089_k3_045055ccdc',
      desc: 'EMO-TAG gets the emotion sequence right but ends the second span 2.25 s early. Both baselines miss the initial anger and add spans beyond the final reference utterance.',
      rows: [
        ['Reference',      [['anger', 0.00, 4.75], ['neutral', 5.50, 10.25], ['neutral', 10.75, 11.25]]],
        ['EMO-TAG',        [['anger', 0.00, 4.75], ['neutral', 5.50, 8.00], ['neutral', 10.75, 11.25]]],
        ['FlamingoNext',   [['neutral', 0.00, 2.00], ['neutral', 3.00, 4.00], ['neutral', 6.00, 7.00], ['surprise', 8.00, 19.00]]],
        ['Audio-Reasoner', [['neutral', 0.00, 2.00], ['neutral', 2.00, 8.00], ['neutral', 8.00, 10.00], ['neutral', 10.00, 14.00], ['neutral', 14.00, 18.00], ['neutral', 18.00, 20.00], ['neutral', 20.00, 21.00], ['neutral', 21.00, 22.00], ['neutral', 22.00, 23.00]]]
      ]
    },
    {
      id: 'E.7', outcome: 'success', title: 'Emotion + temporal accuracy',
      sample: 'IEMOCAP_train_concat_000198_k2_674c73dbf8',
      desc: 'EMO-TAG matches both emotions and their boundaries. Audio-Reasoner shifts the boundary between them; FlamingoNext splits the first utterance.',
      rows: [
        ['Reference',      [['anger', 0.00, 4.25], ['neutral', 5.00, 6.75]]],
        ['EMO-TAG',        [['anger', 0.00, 4.25], ['neutral', 5.00, 6.75]]],
        ['FlamingoNext',   [['anger', 1.00, 5.00], ['anger', 6.00, 9.00], ['neutral', 9.00, 11.00]]],
        ['Audio-Reasoner', [['anger', 0.00, 4.75], ['neutral', 4.75, 6.75]]]
      ]
    },
    {
      id: 'E.8', outcome: 'success', title: 'Short emotional utterances',
      sample: 'IEMOCAP_train_concat_000230_k2_9a9af06851',
      desc: 'EMO-TAG correctly identifies frustration followed by sadness and matches both spans. The baselines predict sadness followed by neutral.',
      rows: [
        ['Reference',      [['frustration', 0.00, 1.75], ['sadness', 2.00, 2.75]]],
        ['EMO-TAG',        [['frustration', 0.00, 1.75], ['sadness', 2.00, 2.75]]],
        ['FlamingoNext',   [['sadness', 0.00, 1.00], ['neutral', 2.00, 3.00]]],
        ['Audio-Reasoner', [['sadness', 0.00, 2.00], ['neutral', 2.00, 3.00]]]
      ]
    }
  ],

  /* "At a glance" bars — values from Table 2. null = not reported in the paper. */
  glance: [
    {
      id: 'meld', label: 'MELD Multi-Span · Emo-Duration F1 (%)',
      note: 'AffectGPT does not predict temporal spans and is not evaluated on this benchmark.',
      values: [['Audio-Reasoner', 31.43], ['FlamingoNext', 28.33], ['Qwen2-Audio-Instruct', 20.00], ['AffectGPT', null], ['EMO-TAG (ours)', 54.55]]
    },
    {
      id: 'iemocap', label: 'IEMOCAP Multi-Span · Emo-Duration F1 (%)',
      note: 'AffectGPT does not predict temporal spans and is not evaluated on this benchmark.',
      values: [['Audio-Reasoner', 28.55], ['FlamingoNext', 24.33], ['Qwen2-Audio-Instruct', 22.00], ['AffectGPT', null], ['EMO-TAG (ours)', 63.72]]
    },
    {
      id: 'mme', label: 'MME-Emotion · avg. Emo-Segment Acc. (%)',
      note: 'Unweighted average over the Noise, Wild, and Lab subsets.',
      values: [['Audio-Reasoner', 36.20], ['FlamingoNext', 40.30], ['Qwen2-Audio-Instruct', 27.17], ['AffectGPT', 14.37], ['EMO-TAG (ours)', 45.68]]
    }
  ],

  tables: [
    {
      id: 't1', tab: 'Emotion recognition', ref: 'Table 1',
      caption: 'Emotion recognition on the original, refined, and noisy MELD and IEMOCAP evaluation sets. Scores are Emotion Segment Accuracy / Emo-Hit Accuracy (%). EMO-TAG is averaged over three runs.',
      head: [
        [{ t: 'Model', rowspan: 2 }, { t: 'IEMOCAP', colspan: 3 }, { t: 'MELD', colspan: 3 }],
        ['Original', 'Refined', 'Noisy', 'Original', 'Refined', 'Noisy']
      ],
      rows: [
        ['Audio-Reasoner',       '40.76 / 44.65', '38.71 / 42.24', '35.26 / 36.41', '40.15 / 44.14', '40.36 / 43.02', '39.71 / 49.37'],
        ['AffectGPT',            '44.36 / 44.36', '47.10 / 47.10', '40.98 / 40.98', '37.33 / 37.33', '40.44 / 40.44', '35.82 / 35.82'],
        ['FlamingoNext',         '37.58 / 49.22', '36.49 / 43.55', '39.37 / 47.45', '44.52 / 53.45', '48.91 / 54.91', '33.82 / 45.21'],
        ['Qwen2-Audio-Instruct', '43.52 / 43.52', '41.94 / 41.94', '43.66 / 43.66', '38.88 / 39.08', '36.68 / 36.68', '30.15 / 30.15'],
        { ours: true, cells: ['EMO-TAG (ours)', '65.62 / 66.39|±1.53 / ±1.52', '65.32 / 65.78|±0.99 / ±1.06', '63.51 / 63.67|±1.70 / ±1.56', '54.65 / 55.73|±0.37 / ±0.33', '57.91 / 58.12|±0.98 / ±0.91', '44.12 / 51.47|±2.16 / ±1.08'] }
      ]
    },
    {
      id: 't2', tab: 'Grounding & MME-Emotion', ref: 'Table 2',
      caption: 'MME-Emotion benchmark and the MELD / IEMOCAP multi-span evaluation sets. Avg. is the unweighted average across Noise, Wild, and Lab. ‡ taken from the MME-Emotion benchmark paper (Zhang et al., 2026). EMO-TAG is averaged over three runs. — = not reported.',
      head: [
        [{ t: 'Model', rowspan: 2 }, { t: 'MME-Emotion · Emo-Segment Acc. (%)', colspan: 4 }, { t: 'MELD Multi-Span', colspan: 2 }, { t: 'IEMOCAP Multi-Span', colspan: 2 }],
        ['Noise', 'Wild', 'Lab', 'Avg.', 'Emo-Dur. F1 (%)', 'Emo-Hit Acc. (%)', 'Emo-Dur. F1 (%)', 'Emo-Hit Acc. (%)']
      ],
      rows: [
        ['Audio-Reasoner',       '47.60‡', '28.80‡', '32.20‡', '36.20', '31.43', '46.03', '28.55', '34.68'],
        ['AffectGPT',            '16.80‡', '8.30‡',  '18.00‡', '14.37', '—', '—', '—', '—'],
        ['FlamingoNext',         '50.77',  '32.50',  '37.63',  '40.30', '28.33', '42.53', '24.33', '42.53'],
        ['Qwen2-Audio-Instruct', '38.80‡', '22.30‡', '20.40‡', '27.17', '20.00', '15.00', '22.00', '12.30'],
        { ours: true, cells: ['EMO-TAG (ours)', '58.20|±1.95', '33.56|±0.58', '45.27|±2.69', '45.68|±1.74', '54.55|±1.38', '57.09|±1.19', '63.72|±2.42', '61.22|±1.95'] }
      ]
    },
    {
      id: 't3', tab: 'Context & loss ablation', ref: 'Table 3',
      caption: 'Effect of training context and loss components. Single-span results are Emo-Hit Accuracy on the raw test sets. Temporal metrics are Span F1 at a 0.25 s tolerance and mean timestamp IoU (mIoU). — = not reported.',
      head: [
        [{ t: 'Setting', rowspan: 2 }, { t: 'MELD', colspan: 1 }, { t: 'IEMOCAP', colspan: 1 }, { t: 'MELD Multi-Span', colspan: 4 }, { t: 'IEMOCAP Multi-Span', colspan: 4 }],
        ['Emo-Hit Acc.', 'Emo-Hit Acc.', 'Emo-Dur. F1', 'Emotion F1', 'Span F1 @0.25s', 'mIoU', 'Emo-Dur. F1', 'Emotion F1', 'Span F1 @0.25s', 'mIoU']
      ],
      rows: [
        { section: 'Partial-context SFT' },
        ['Emotion only',           '54.44', '66.36', '52.23', '54.40', '—', '—', '62.85', '60.11', '—', '—'],
        ['Speech + Emotion',       '52.98', '66.00', '49.09', '49.50', '—', '—', '63.25', '60.20', '—', '—'],
        ['Tone + Emotion',         '51.87', '56.30', '49.91', '52.15', '—', '—', '52.75', '51.23', '—', '—'],
        ['Refined Tone + Emotion', '53.60', '60.12', '49.98', '53.44', '—', '—', '56.21', '53.86', '—', '—'],
        { section: 'Full context' },
        ['SFT',                    '53.91', '61.09', '50.78', '53.58', '94.49', '95.11', '57.76', '55.39', '74.65', '86.71'],
        ['SFT + TAG',              '53.72', '61.09', '52.01', '54.35', '96.08', '96.41', '59.83', '55.33', '83.00', '89.54'],
        { ours: true, cells: ['SFT + M-TAG (EMO-TAG)', '56.13', '66.97', '56.60', '58.79', '98.45', '98.32', '65.65', '62.26', '85.23', '91.96'] },
        ['  w/o emotion loss',     '54.02', '61.39', '51.47', '54.90', '98.01', '97.68', '56.01', '53.34', '83.69', '90.11'],
        ['  w/o temporal loss',    '55.21', '65.88', '52.83', '56.57', '95.38', '95.89', '61.64', '59.83', '73.08', '87.22']
      ]
    },
    {
      id: 't4', tab: 'Trainable components', ref: 'Table 4',
      caption: 'Ablation of trainable components, added cumulatively. All configurations use the full objective with p = 1. MME, MELD, and IEMOCAP report average emotion hit accuracy; Multi-span reports average Emotion-Duration F1.',
      head: [['Configuration', 'MELD · Hit', 'IEMOCAP · Hit', 'MME · Hit', 'Multi-span · Dur. F1']],
      rows: [
        ['LLM-only LoRA',          '54.03', '63.40', '42.35', '54.11'],
        ['+ Audio-encoder LoRA',   '54.64', '63.24', '44.75', '58.26'],
        { ours: true, cells: ['+ Projection layer (EMO-TAG)', '55.86', '65.84', '47.40', '61.13'] }
      ]
    },
    {
      id: 't5', tab: 'vs. EmotionThinker', ref: 'Table 5', bestAxis: 'rowparts',
      caption: 'Comparison of EMO-TAG with EmotionThinker on MELD, IEMOCAP, and MME-Emotion. Scores are First-Emotion Accuracy / Emotion Hit Accuracy / UAR (%). The best result for each metric in a row is highlighted. EMO-TAG (Qwen2.5-Omni) uses the same backbone as EmotionThinker. On IEMOCAP, EmotionThinker does not treat frustration as a separate emotion (it maps it to sadness), which makes a direct comparison difficult; Figure 5 gives the comparison on the five shared emotions.',
      head: [['Dataset', 'EmotionThinker (Qwen2.5-Omni-7B)', 'EMO-TAG (Qwen2-Audio-Instruct-7B)', 'EMO-TAG (Qwen2.5-Omni-7B)']],
      rows: [
        ['MELD-Original',     '58.81 / 58.81 / 32.19', '54.71 / 55.59 / 36.07', '54.18 / 57.85 / 40.75'],
        ['MELD-Refined',      '60.46 / 60.46 / 33.92', '57.95 / 58.10 / 37.36', '57.90 / 61.38 / 42.71'],
        ['MELD-Noisy',        '48.53 / 48.53 / 27.25', '41.91 / 50.37 / 33.55', '45.22 / 53.31 / 37.01'],
        ['IEMOCAP-Original',  '50.15 / 50.22 / 40.17', '67.33 / 68.12 / 57.61', '66.67 / 68.79 / 55.87'],
        ['IEMOCAP-Refined',   '55.24 / 55.24 / 43.98', '65.83 / 66.03 / 55.22', '67.14 / 68.75 / 61.16'],
        ['IEMOCAP-Noisy',     '57.99 / 57.99 / 42.69', '65.73 / 65.73 / 50.53', '58.98 / 64.91 / 49.93'],
        ['MME-Emotion Noise', '72.42 / 72.42 / 72.96', '62.56 / 63.00 / 61.86', '63.00 / 68.83 / 68.64'],
        ['MME-Emotion Wild',  '37.19 / 37.19 / 29.24', '35.78 / 37.87 / 31.09', '36.76 / 42.28 / 35.76'],
        ['MME-Emotion Lab',   '46.28 / 46.28 / 37.14', '55.33 / 56.34 / 50.36', '55.53 / 56.94 / 47.84']
      ]
    },
    {
      id: 't6', tab: 'Additional data', ref: 'Table 6', bestAxis: 'row',
      caption: 'Effect of adding DFEW and MAFW training data. The SFT and EMO-TAG models are trained on the mixture of MELD, IEMOCAP, and EmoV-DB. Single-span scores are mean Emo-Hit Accuracy over raw, clean, and noisy test sets; multi-span scores are Emotion-Duration F1. “Emotion only” applies only the masked emotion loss to the additional data; “Full” uses the full objective. Best value per row highlighted.',
      head: [
        [{ t: 'Evaluation set', rowspan: 2 }, { t: 'SFT', rowspan: 2 }, { t: 'EMO-TAG', rowspan: 2 }, { t: 'EMO-TAG + DFEW + MAFW', colspan: 4 }],
        ['Emotion only (multi-span)', 'Full (multi-span)', 'Emotion only (single)', 'Full (single)']
      ],
      rows: [
        { section: 'MME-Emotion' },
        ['Lab',     '42.05', '47.69', '44.06', '44.47', '45.27', '42.05'],
        ['Wild',    '31.83', '33.72', '35.33', '37.00', '35.44', '36.44'],
        ['Noise',   '53.20', '60.80', '61.20', '59.40', '61.60', '56.60'],
        { section: 'Single-span' },
        ['MELD',    '51.91', '55.86', '54.56', '53.61', '55.23', '52.96'],
        ['IEMOCAP', '60.18', '65.84', '64.53', '64.97', '64.65', '64.40'],
        ['DFEW',    '41.76', '46.37', '52.70', '53.62', '51.78', '53.36'],
        ['MAFW',    '33.56', '34.79', '38.17', '36.56', '35.48', '38.10'],
        { section: 'Multi-span' },
        ['MELD',    '50.78', '56.60', '53.82', '52.66', '54.17', '53.90'],
        ['IEMOCAP', '57.76', '65.65', '63.86', '63.58', '63.57', '62.68']
      ]
    },
    {
      id: 't7', tab: 'SFT vs. GRPO', ref: 'Table 7',
      caption: 'Comparison of SFT, GRPO, and EMO-TAG. Single-span scores are mean Emo-Hit Accuracy over the Original, Refined, and Noisy sets; multi-span scores are Emotion-Duration F1. MME scores are mean Emo-Segment Accuracy over Noise, Wild, and Lab.',
      head: [
        [{ t: 'Method', rowspan: 2 }, { t: 'IEMOCAP', colspan: 2 }, { t: 'MELD', colspan: 2 }, { t: 'MME', colspan: 1 }],
        ['Single-span', 'Multi-span', 'Single-span', 'Multi-span', 'Average']
      ],
      rows: [
        ['SFT',        '60.18', '57.76', '51.91', '50.78', '42.36'],
        ['SFT + GRPO', '61.15', '58.21', '52.33', '51.01', '43.16'],
        { ours: true, cells: ['EMO-TAG', '65.84', '65.65', '55.86', '56.60', '47.40'] }
      ]
    }
  ],

  /* Table 8 — dataset composition and filtering statistics. */
  dataTables: [
    {
      caption: 'Table 8a — Temporal dataset composition (number of samples by span count). MAFW and DFEW are used only in the additional emotion-only mixture experiment. * additional samples with overlapping speech spans.',
      noBest: true,
      head: [['Spans', 'MELD', 'EmoV-DB', 'IEMOCAP', 'DFEW', 'MAFW']],
      rows: [
        ['1', '6,818', '2,565', '3,484', '1,911', '1,311'],
        ['2', '2,233 + 703*', '1,066 + 502*', '1,331 + 555*', '241', '163'],
        ['3', '1,606 + 520*', '822 + 411*', '967 + 411*', '188', '132'],
        ['4', '186 + 61*', '105 + 54*', '108 + 42*', '20', '10'],
        { total: true, cells: ['Total', '10,843 + 1,284*', '4,558 + 967*', '5,890 + 1,008*', '2,360', '1,616'] }
      ]
    },
    {
      caption: 'Table 8b — Filtering statistics for the original datasets.',
      noBest: true,
      head: [['Dataset', 'Split', 'Original', 'Removed', 'Retained (%)']],
      rows: [
        ['EmoV-DB', 'Train', '6,887', '4,322', '37.24%'],
        ['MELD',    'Train', '9,989', '3,171', '68.26%'],
        ['',        'Test',  '2,610', '541',   '79.27%'],
        ['IEMOCAP', 'Train', '7,869', '4,385', '44.28%'],
        ['',        'Test',  '1,623', '631',   '61.12%'],
        ['DFEW',    'Train', '9,356', '7,445', '20.43%'],
        ['',        'Test',  '2,341', '1,582', '32.42%'],
        ['MAFW',    'Train', '7,333', '6,022', '17.88%'],
        ['',        'Test',  '1,839', '797',   '56.66%']
      ]
    }
  ]
};
