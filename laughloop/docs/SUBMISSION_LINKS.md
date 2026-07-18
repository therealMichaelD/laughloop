# LaughLoop submission links

This file is the single machine-findable handoff for publication URLs and final media. Pending values are explicit state markers, not links and not claims that an artifact is public.

```text
REPOSITORY_URL=https://github.com/therealMichaelD/laughloop
LIVE_DEMO_URL=https://laughloop-psi.vercel.app
LIVE_STUDY_URL=PENDING_SERVER_SECRET_APPROVAL
PUBLIC_VIDEO_URL=https://laughloop-psi.vercel.app/laughloop-demo.webm
KAGGLE_WRITEUP_URL=PENDING_AFTER_SUBMISSION
README_PRODUCT_MEDIA_PATH=laughloop/public/product-screenshot.png
```

## Publication rule

Do not paste a `PENDING_…` value into a README, Kaggle attachment, invitation, video description, or social post.

After each artifact is public:

1. Replace its pending value with the final public URL or repository-relative media path.
2. Open it in a signed-out browser.
3. Set `NEXT_PUBLIC_SITE_URL` to the verified `LIVE_DEMO_URL` origin when the host does not provide `VERCEL_PROJECT_PRODUCTION_URL`.
4. Add the verified live demo and video links to the root `README.md`.
5. Use `LIVE_STUDY_URL` as the link target in the recruitment email.
6. Replace `README_PRODUCT_MEDIA_PATH` with a final screenshot or short GIF captured after the interface freeze.
7. Attach the same verified URLs to the Kaggle writeup and submit the writeup rather than leaving it as a draft.

Every public URL must work without authentication. The video must be no more than two minutes.
