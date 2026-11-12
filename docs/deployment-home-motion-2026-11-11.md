# Deployment homepage motion — 11 November 2026

- User explicitly requested push and deploy.
- Commit `a5eb20d` pushed to `origin/main`: restored landmark orbit/pan with upright framing and reset, removed green canvas focus outline, reduced desktop header logo, restored homepage weather loops with a gentle reduced-motion variant.
- Only the relevant changes were staged; existing unrelated working-tree edits and source assets remain local. Partial staging preserved unrelated homepage, mobile sizing and configuration edits. The local staging helper is `.local/stage-home-motion.py`.
- Vercel Git integration completed successfully according to the commit's GitHub Vercel status.
- Deployment: https://vercel.com/losta-mastas-projects/pantaujombang/AmXwXowU3kLU1e5CS4zmp2QgeH9z
- Production https://pantaujombang.web.id/ returned HTTP 200. Its served CSS includes normal/gentle weather animations, landmark reset tools, canvas outline removal and the 128px desktop logo.
- Earlier targeted local interaction and animation checks and TypeScript exit 0 are recorded in `docs/homepage-design.md`. Deployment verification used status and HTTP/CSS reads; no extra local build, full suite, screenshots or production interaction run.
- No deployment work remains. This checkpoint is local and was written after the release commit.
