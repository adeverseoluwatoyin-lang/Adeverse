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


## ADEVERSE signature features — original differentiators
These are product-design goals, not claims that no other editor has ever attempted similar ideas. They should make ADEVERSE feel distinctive while relying on local processing and ordinary editing primitives wherever possible. No paid AI-generation service is required.

### 1. Story Atlas — navigate a film as a visual map
- Build a navigable visual storyboard from the edit: scene cards, shot thumbnails, duration, source, dialogue/caption snippets when available, and linked timeline ranges.
- Group shots into sequences and let the editor jump from a storyboard card to its exact frame on the timeline.
- Provide a continuity lane that flags likely duplicate shots, abrupt aspect-ratio changes, missing audio, unusually long gaps and clips that may be out of sequence. Flags are explainable and manually dismissible; do not pretend heuristic checks are infallible.

### 2. Edit DNA — portable, editable creative identity
- Save a project's complete non-destructive look as an “Edit DNA” package: colour adjustments, LUT references, typography, title motion, transitions, audio mix targets, aspect ratio and export profile.
- Apply it to another project with a comparison preview and per-category toggles. Never overwrite the source project.
- Include built-in cinematic, documentary, clean commercial, event-film and social-story starting recipes that users can customise.

### 3. Rhythm Forge — music-led editing without a paid model
- Analyse an imported audio track locally for onset/energy peaks and create editable beat markers.
- Offer beat-grid snapping, optional cut suggestions and transition alignment; all suggestions remain normal timeline edits that can be changed or undone.
- Provide waveform, loudness and silence visualisation; avoid claiming perfect musical beat detection.

### 4. FramePilot — one edit, many formats
- Create linked delivery compositions for landscape, portrait, square and 4:5 from one master sequence.
- Use per-format framing keyframes and safe-area overlays so the editor can reposition subjects and titles independently for each output.
- Compare formats side by side and export each version from the same source edit without duplicating the original media.

### 5. Time Machine — safe creative experimentation
- Named snapshots, branching edit experiments, side-by-side version comparison and one-click restore.
- A/B preview for a selected range, effect stack, grade or transition.
- A visual change history showing what changed, when, and which branch contains the change. Branches must not silently overwrite each other.

### 6. Soundstage — spatial and dialogue-aware mixing
- Track roles (Dialogue, Music, Ambience, Effects), track groups, buses, meters, pan, fades and keyframe automation.
- Optional rule-based ducking that lowers music under dialogue, with user-adjustable attack/release and amount.
- Local loudness analysis and export checks; present measurements as estimates unless validated against a standards-compliant meter.

### 7. Motion Lab — build motion graphics from primitives
- A layer-based title and graphics composer with text, shapes, paths, masks, gradients, blend modes, keyframes and easing curves.
- Reusable animated lower thirds, kinetic typography, logo reveals, end cards and title systems.
- “Surprise Me” variation generator that rearranges local presets and parameters deterministically; no external generation credits.

### 8. Export Doctor — catch delivery problems before rendering
- Preflight checks for missing media, offline assets, unsupported codecs, clipped titles, unsafe margins, muted tracks, audio clipping, frame-rate mismatch and output-size estimates.
- Explain each warning, show the affected timeline location and offer a safe fix that the user approves.
- Export queue with pause/cancel/retry, resumable chunk handling where supported, and a verifiable completion record.

### 9. Creator Control Deck — make complex editing approachable
- Customisable workspaces: Quick Cut, Story, Motion, Colour, Audio and Pro Timeline.
- Contextual tooltips, touch-first gesture controls, keyboard shortcuts, command palette and an optional “teach me this edit” walkthrough.
- Accessibility controls: scalable interface, high-contrast timeline, keyboard navigation and caption-first workflows.

### 10. Privacy-first local processing
- Prefer browser-native WebCodecs/WebAudio/WebGL/WebGPU capabilities when supported, with capability detection and graceful fallbacks.
- Offer local-only media processing where practical; clearly disclose when a feature needs cloud storage or a server.
- Do not upload footage for analysis by default. Any future remote analysis must be opt-in and explain exactly what leaves the device.

## Revised AI policy
- Keep a practical AI editing helper only if it can run through an already-available, free/local capability or a user-configured provider with clear limits.
- Do not build paid AI video generation into the core product. No subscription or credit-based generation dependency.
- Prioritise deterministic, offline-capable tools—scene/shot indexing, audio beat markers, framing guides, rule-based checks and editable suggestions—over expensive model calls.


## Phase 6 — Optional AI media generation (deferred / not part of core release)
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

## Newly implemented prototype tools (still require verification)
The editor branch now includes initial working UI and persistence paths for:
- Story Atlas: derives scene cards from saved timeline clips and jumps the playhead to a selected scene.
- Rhythm Forge: downloads a selected audio asset through a short-lived signed URL, performs browser-local energy-peak analysis, and stores candidate beat markers. Detection is heuristic, not guaranteed beat transcription.
- Time Machine: saves timeline snapshots and can restore their clip state after explicit confirmation.
- Edit DNA: stores a reusable project-format/track-layout recipe and applies supported project settings without changing existing clips.
- FramePilot: creates persistent alternate aspect-ratio delivery-variant records. Per-variant crop/keyframe editing and rendering are not implemented yet.
- Export Doctor: persists a basic timeline preflight report for missing media references, invalid trims, large gaps and absent audio/video tracks. It is not yet a codec, loudness, safe-area or final-render validator.

The editor now also includes first-pass core timeline operations:
- Split a clip at the playhead into two independently editable source ranges. The operation validates that the playhead is inside the clip and attempts to restore the original range if the second segment cannot be saved.
- Duplicate a clip immediately after the original while preserving its source in/out range and track.

These are early editing primitives, not a complete timeline engine. The timeline now also has a playhead scrubber and trim-to-playhead In/Out controls. These update the source range without moving the clip's timeline position. Full transactional history, undo/redo, drag-and-drop, snapping, ripple editing, transitions, effects and final rendering remain outstanding.

These tools require migrations 024 and 025. They have been committed to the feature branch but are not yet production released. The latest signature-tool commit passed the GitHub Actions build check; a new CI run is queued for the split/duplicate timeline changes. Runtime checks and database migration execution are still outstanding before merge.

## Current status
The current implementation is the foundation only. The render engine, full effects/transitions, advanced timeline operations, AI assistant and AI generation are future phases and must not be represented as already available.
