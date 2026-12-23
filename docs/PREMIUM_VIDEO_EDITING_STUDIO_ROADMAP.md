# ADEVERSE Premium Video Editing Studio — Product Roadmap

## Product goal
Build a serious, mobile-friendly, browser-based editing suite inside ADEVERSE. The capability target is a broad, original feature set comparable in workflow depth to modern mobile editors such as CapCut, VN and InShot, while keeping ADEVERSE's own design, implementation and identity. This is a staged engineering target, not a claim that every feature is already implemented.

## Editing foundation (current PR #18)
- Private projects with aspect ratio and frame-rate settings.
- Private media bin for video, audio and image assets, signed previews and controlled uploads.
- Persisted video, audio and overlay timeline clips with source in/out and timeline position.
- Owner-only database access and same-owner relationship validation.

## Phase 1 — Core editor and reliable export
- Real multi-track timeline with drag/drop placement, snapping, zoom, playhead, track reorder/lock/mute/visibility, ripple insert/delete, split, trim, slip, duplicate, undo/redo and autosave.
- Non-destructive clip editing; project version history and recovery.
- Preview composition with transform, crop, scale, position, rotation, opacity, blend modes and aspect-ratio guides.
- Render/export pipeline with progress, cancel/retry, presets, resolution, frame rate, bitrate, codecs where browser/runtime support permits, and export to MP4/WebM where supported.
- Project backup/import and downloadable project package.

## Phase 2 — Transitions, effects and colour
- Transition library: cut, dissolve, fade, wipe, slide, zoom, blur, spin, glitch and configurable transition duration/easing.
- Video effects: blur, sharpen, glow, grain, vignette, chromatic aberration, distortion, glitch, pixelate, light leaks and stylised looks.
- Colour tools: exposure, contrast, highlights, shadows, saturation, temperature, tint, curves/LUT support and preset filters.
- Keyframe animation for position, scale, rotation, opacity, crop, volume, effects and colour parameters.
- Speed controls: slow motion, fast motion, reverse, freeze frame and speed ramp curves.
- Masks, chroma key/green screen, picture-in-picture, overlays, stickers and compositing.

## Phase 3 — Audio and voice
- Multi-track audio editing, waveform display, trim, fades, volume envelopes, pan, ducking and keyframes.
- Audio library, sound effects, music beds and voice-over recording.
- Noise reduction, voice enhancement, equaliser, compressor, limiter, reverb and pitch controls.
- Beat markers, beat detection and optional beat-synchronised cuts.
- Audio/video sync and separate audio extraction.

## Phase 4 — Titles, captions and motion graphics
- Text/title editor with fonts, styles, outlines, shadows, backgrounds, animation and motion presets.
- Auto captions with editable transcript, word-level timing, subtitle styling and SRT/VTT import/export.
- Animated stickers, shapes, lower thirds, intro/outro packs, logo/watermark and reusable brand kits.
- Templates for social posts, reels, shorts, adverts, explainers, event videos and presentations.

## Phase 5 — AI editing assistant
- Prompt-based editing assistant that can propose an edit plan and apply user-approved timeline operations.
- Script, hook, storyboard, shot list and scene sequencing assistance.
- Speech transcription, captions, translation, subtitle cleanup and speaker labels.
- Scene/shot detection, silence removal, highlight selection, smart trim and suggested B-roll.
- Beat-aware edit suggestions, auto reframing for portrait/landscape/square, subject tracking and audio cleanup.
- Background/object removal and image enhancement only where a connected provider or local browser capability supports it.
- AI operations must be previewable, undoable and require user approval before destructive or billable actions.

## Phase 6 — AI media generation
- Optional provider-backed text-to-video and image-to-video generation, plus generated images, voice-over and sound effects.
- Prompt, aspect ratio, duration, style, model/provider and generation history controls.
- Generated outputs enter the private media bin and can be edited on the timeline.
- Provider abstraction so services can be changed without rebuilding the editor.
- Secure server-side API keys, usage metering, quotas, cost estimates, user consent, moderation and failure handling. Never expose provider secrets in the browser.
- AI video generation is dependent on a suitable external provider, its availability, pricing, usage limits and credentials. It cannot be promised as unlimited or free.

## Phase 7 — Finishing, sharing and workflow
- Export presets for YouTube, Shorts, Reels, TikTok-style vertical video, status/story formats and custom delivery.
- Thumbnail/cover designer, safe-area guides, project notes and delivery checklist.
- Cloud project storage, asset relinking, archive/restore, shareable rendered outputs and access-controlled collaboration.
- Optional comments/review markers and client approval workflow.
- Accessibility, keyboard shortcuts, touch-first mobile controls, performance profiling and large-project handling.

## Engineering principles and release gates
1. Build the timeline and rendering engine around a documented project/clip/effect schema; avoid one-off UI-only effects.
2. Keep editing non-destructive and persist all meaningful operations.
3. Use capability detection and graceful fallbacks for browser codecs, hardware acceleration and device memory.
4. Process large media safely; avoid loading entire source files into memory when streaming/chunked processing is possible.
5. Keep private media private. Validate file types, size, ownership and signed URL expiry.
6. Put all paid AI provider calls behind authenticated server-side functions with rate limits, quotas, logging and cost visibility.
7. Test on Android phones as well as desktop browsers; the interface must adapt to touch and smaller screens.
8. Release in verified phases. A feature is not complete until it works end-to-end, survives reload, handles errors and passes build/runtime checks.

## Current status
The current implementation is the foundation only. The render engine, full effects/transitions, advanced timeline operations, AI assistant and AI generation are future phases and must not be represented as already available.
