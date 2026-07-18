# LaughLoop Day 3 Results

> Status: **Study not started**
> Study version: `laughloop-day3-v1`
> Generated: 2026-07-18T03:01:04.504Z

## Feature freeze

- Day 2 baseline verified on July 16, 2026 with lint, 46 unit tests, and a production build.
- Primary model remains `gemma-4-26b-a4b-it`.
- Writer, evaluator, and rewriter prompt versions remain recorded in `lib/pipeline-config.ts`.
- The Day 3 scope is limited to study, analysis, evidence, and demo-critical reliability work.

## Actual collected sample

- Participants: **0**
- Valid responses across all trial kinds: **0**
- Primary baseline comparisons: **0**
- Predictor-validation comparisons: **0**

No real participant exports have been imported. No study-effect claim is made.

## Primary result

- LaughLoop wins: **0**
- Generic-baseline wins: **0**
- Ties: **0**
- LaughLoop win rate excluding ties: **Not available**

The primary rate excludes ties from the denominator while reporting them separately.

## Secondary results

- Mean paired audience-fit rating difference (LaughLoop − baseline): **Not available**
- Median paired rating difference: **Not available**
- Positive / zero / negative paired differences: **0 / 0 / 0**
- Originality choices — LaughLoop / baseline / tie: **0 / 0 / 0**
- Human agreement with panel ordering, excluding ties: **Not available** (0 agreements, 0 disagreements, 0 ties)

## By audience

| Audience | Comparisons | LaughLoop wins | Baseline wins | Ties |
|---|---:|---:|---:|---:|
| No real responses imported | 0 | 0 | 0 | 0 |

Small per-audience groups are exploratory.

## Evaluator order stability

- Evaluated candidate sets: **0**
- Matching top choices: **0**
- Top-choice agreement: **Not available**
- Pairwise-order agreement: **Not available**

## Calibration decision

**insufficient_data** — Not enough comparable human outcomes with model scores for held-out calibration (requires 60 scored ratings, three audiences, and four premises).

No calibration layer is loaded into the product.

## Exclusions

- None recorded.

## Limitations

- This is a small convenience sample and cannot establish universal humor preference.
- Participants judge predicted fit for described rooms; the study does not measure live laughter.
- Gemma participates in generation and evaluation; human judgments are the external comparison, not proof of objective funniness.
- Repeated responses from one participant are not treated as fully independent evidence.
- Optional comments remain private raw data and are absent from this document.

## Reproduce

From `laughloop/`:

```bash
npm run study:validate
npm run study:analyze
npm run study:graphic
```

The final graphic command refuses to generate `public/results.svg` until at least 60 valid real primary comparisons exist. Use `npm run study:graphic -- --preview` only for a visibly watermarked layout preview.
