# IYCON Template Headquarters

Independent public companion application in the ADEVERSE repository.

## Vercel deployment
Create a separate Vercel project from this same GitHub repository and set **Root Directory** to `apps/iycon-template-headquarters`. Framework: Vite. Build command: `npm run build`; output directory: `dist`. Do not change ADEVERSE's root project settings.

## Android APK
The workflow at `.github/workflows/iycon-template-headquarters-android.yml` builds a debug APK and publishes it as a GitHub Actions artifact when this app folder changes or the workflow is manually run. A signed release APK requires an Android signing key and secure GitHub Actions secrets; do not distribute a debug APK as a verified production release.

## Current data behaviour
This first release is offline-first and stores created documents, logo images and directory entries in the device's local browser/app storage. No sign-in is required. Data entered on one device is not automatically shared with other devices. Only publish information and photographs that are approved for public distribution. No private member contact details should be entered.

## Branding
Documents support exactly two logo positions: primary and secondary. Uploaded logos are processed on-device and reused from local storage.
