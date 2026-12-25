# Model Fit

[![Checks](https://github.com/sammi1223/model-fit/actions/workflows/checks.yml/badge.svg)](https://github.com/sammi1223/model-fit/actions/workflows/checks.yml)

**How much GPU memory is left after loading a language model?** Compare four synthetic models in a React dashboard. Edit the memory budget, precision, context length and concurrent sessions. A Next.js API validates the request and recalculates each estimate.

[React UI](pages/index.js) · [API](pages/api/estimate.js) · [Estimator](fit.mjs) · [Unit tests](fit.test.mjs) · [Browser checks](smoke.mjs)

## Try it

Use Node.js 22 or newer and npm.

```sh
git clone https://github.com/sammi1223/model-fit.git
cd model-fit
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The default 12 GiB budget fits three profiles. Drop it to 4 GiB and click **Compare models**. Only Finch fits. Open **Memory breakdown** to inspect the three components.

## What the estimate includes

| Component | Assumption |
| --- | --- |
| Weights | Parameter count × bits per weight ÷ 8 |
| KV cache | Two tensors × layers × KV heads × head width × 2 bytes × tokens × sessions |
| Overhead | 1 GiB plus 10% of weight memory |

All calculations use unrounded quantities, with 2³⁰ bytes per GiB. The fictional Heron profile uses 32 layers, 8 KV heads and a head width of 128. Its cache for one 8,192-token session takes 1 GiB. Increasing weight precision has no effect on that cache.

These are planning estimates for dense decoder inference. The overhead is a heuristic. Real memory use varies with the runtime, allocation strategy, activation sizes, and quantization metadata. No model weights are downloaded.

## API and tests

`POST /api/estimate` accepts JSON such as `{"memory":12,"bits":4,"tokens":8192,"sessions":1}`. A successful response returns four rows under `results`. The endpoint rejects invalid values with HTTP 400 and other methods with HTTP 405.

Run `npm test` for the estimator tests. For the production browser checks, run `npm run build` and `npm start`, then `npm run smoke` in a second terminal with Chrome installed. CI checks the API, recalculation and layout at 390 and 1280 pixels.

Standalone, AI-assisted portfolio adaptation of a memory calculator concept. The model profiles are synthetic. No private application code, accounts, data or credentials are required.
