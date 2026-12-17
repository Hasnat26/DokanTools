# GitHub Visual Upload Guide

This guide is for the DokanTools design package. The package is not yet a GitHub commit; first keep the ZIP in Downloads and use the separate Codex handoff prompt to add the reviewed package to the repository branch.

## One cover image: Social Preview

Use this file for the repository's Social Preview setting:

`assets/social-preview-1280x640.png`

It is a 1280 × 640 PNG. Upload it from the GitHub repository's **Settings → General → Social preview → Edit → Upload an image** section. GitHub's upload field expects a local file selection; do not paste a `sandbox:` or Library link into it.

The currency marks in this cover are decorative brand imagery for the international design direction. They do not mean the current application already supports multi-currency. If the image will be used as a factual feature claim, wait for the currency feature to be implemented or replace those marks first.

The Social Preview is one cover image shown when people share or view the repository link. It is not the full product tour.

## Screen gallery and interactive tour

- `assets/screenshots/01-overview.png` through `08-shop-profile.png` are individual concept screens. They are referenced from this package README. They are not live application screenshots.
- `DokanTools_UI_Preview.html` is a self-contained local prototype. It has navigation and sample interactions but does not read or write the DokanTools app, IndexedDB, Supabase, maps, or cloud data.
- The currency selector in the prototype changes sample formatting only. It does not convert currency and is not proof that the app currently supports multi-currency.

## Visibility on the repository page

The Social Preview is a repository setting and can be uploaded without merging the development branch. The README and package files pushed to a non-default branch are visible on that branch, but they do not replace the repository's default-branch README until an authorized merge updates the default branch.
