# GitHub Visual Upload Guide

This guide describes the cover and gallery assets in this design package. The cover and screens are presentation artwork, not screenshots of the current application.

## One cover image: Social Preview

Use this file for the repository's Social Preview setting:

`assets/social-preview-1280x640.png`

It is a 1280 × 640 PNG. Upload it from the GitHub repository's **Settings → General → Social preview → Edit → Upload an image** section. GitHub's upload field expects a local file selection; do not paste a `sandbox:` or Library link into it.

The currency marks in this cover are decorative. The current `main` application displays amounts in Bangladeshi taka and does not provide multi-currency accounting or conversion. The preview's currency selector only changes synthetic sample formatting.

The Social Preview is one cover image shown when people share or view the repository link. It is not the full product tour.

## Screen gallery and interactive tour

- `assets/screenshots/01-overview.png` through `08-shop-profile.png` are individual concept screens. They are referenced from this package README. They are not live application screenshots.
- `DokanTools_UI_Preview.html` is a self-contained local prototype. It has navigation and sample interactions but does not read or write the DokanTools app, IndexedDB, Supabase, maps, or cloud data.
- The currency selector in the prototype changes sample formatting only. It does not convert currency and is not proof that the app currently supports multi-currency.

## Visibility on the repository page

Uploading the Social Preview changes a repository setting; committing this image does not upload it automatically. The README and package files appear on the repository landing page when they are present on the default branch. Changes on another branch remain visible on that branch until the default branch is updated.
