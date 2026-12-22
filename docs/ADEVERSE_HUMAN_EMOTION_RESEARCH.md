# ADEVERSE Human Emotion & Social Intelligence Research

Status: research and engineering specification — initial foundation  
Scope: Virtual Friend and Virtual Girlfriend companions, later connected to embodied characters in the Virtual Universe.  
Provider: OpenRouter (model remains configurable).

## Research principle

ADEVERSE must not reduce emotion to a handful of labels or five independent sliders. Human emotion is a dynamic, context-sensitive process involving appraisal, subjective feeling, attention, memory, action tendencies, bodily state, expression, social context and regulation. There is no single universally accepted theory that completely explains emotion. The implementation should therefore be theory-informed, pluralistic and explicitly treated as a simulation—not as human consciousness.

Use reputable, ethically sourced scientific literature and culturally diverse research. Do not scrape private conversations, infer sensitive traits, or treat one culture's display rules as universal.

## Research pillars

1. **Emotion theories and appraisal** — basic/discrete emotion approaches, psychological construction, dimensional affect and appraisal theories. Model what happened, what it means to the character, goal relevance, novelty, agency, certainty, controllability, fairness and coping capacity.
2. **Emotion vocabulary and granularity** — distinguish broad families from nuanced states: joy, sadness, anger, fear, disgust, surprise, interest, calm, relief, awe, hope, pride, guilt, shame, embarrassment, envy, jealousy, gratitude, compassion, admiration, nostalgia, loneliness, boredom, frustration, tenderness and mixed emotions. Treat labels as useful interpretations, not an exhaustive universal list.
3. **Emotion dynamics** — onset, intensity, duration, decay, persistence, recurrence, emotional inertia, triggers, competing emotions, mixed states and recovery.
4. **Regulation and coping** — situation selection/modification, attention, reappraisal, problem solving, acceptance, seeking support and response modulation. Characters should not instantly flip moods merely because a prompt asks them to.
5. **Memory and learning** — event memory, emotional significance, source confidence, recency, repetition, autobiographical continuity, forgetting/decay and user-controlled memory review/deletion.
6. **Social and relationship psychology** — empathy, perspective-taking, trust, reciprocity, attachment-related behaviour, friendship, conflict, repair, boundaries, affection and consensual adult romance. Relationship stages must emerge gradually from interactions, not jump because of a single message.
7. **Expression and embodiment** — facial action, gaze, posture, gesture, movement, vocal prosody, conversational timing and context. Later map these to rigged 3D characters, animation states and voice.
8. **Culture and individual differences** — display rules and interpretation vary across cultures, communities, individuals and situations. Characters need configurable backgrounds and personal expression styles; never infer a user's identity or emotional state from demographic stereotypes.
9. **Ethics and safety** — fictional characters must not claim to be human or conscious, manipulate users, encourage isolation, create dependency, pressure romance, or use jealousy as coercion. Provide boundaries and user controls.

## Proposed emotional simulation architecture

### A. Persistent character profile
- identity, adult age confirmation for romantic characters, biography and fictional background
- personality traits, values, interests, communication style and cultural context (explicitly authored, not inferred)
- emotional expression style and individual sensitivity settings
- relationship boundaries and consent preferences

### B. Event appraisal
For each meaningful interaction, produce a structured event record:
- event summary and source
- perceived relevance to character goals and relationship
- novelty, pleasantness, certainty, agency, fairness and controllability appraisals
- confidence and alternative interpretations
- candidate emotions with evidence and intensity

### C. Multi-layer affect state
Keep separate but interacting layers:
- **momentary emotions:** short-lived, event-linked states
- **mood:** slower background affect
- **social feelings:** trust, closeness, belonging, appreciation and hurt
- **needs/goals:** connection, autonomy, competence, safety, rest and purpose
- **regulation state:** coping strategy, recovery progress and unresolved tension

Do not collapse these into one scalar. Represent emotion as a weighted, time-aware mixture with confidence, cause, target, onset and decay.

### D. Behaviour selection
Affect may influence—but never dictate—word choice, conversational initiative, attention, expression, gesture, voice and actions. Behaviour must also respect personality, context, boundaries, user intent and safety constraints.

### E. Relationship and memory updates
Use gradual, evidence-based updates. Store only useful, permitted memories with provenance, confidence, importance and retention controls. Keep emotional appraisal separate from factual memory so a character's interpretation is not silently stored as objective truth.

### F. Embodiment adapter (later Virtual Universe phase)
Expose a stable output contract for animation and voice:
- emotion mixture and intensity
- expression/gaze/posture/gesture cues
- voice prosody hints
- action tendency and interaction intent
- duration and transition hints
The 3D world remains paused until explicitly resumed; this specification preserves the integration seam.

## Quality and validation requirements

- Test the same event across different personalities and cultural expression profiles.
- Test mixed emotions, ambiguous events, misunderstandings and corrections.
- Test emotional recovery over multiple turns and across sessions.
- Test that relationship progression is gradual, reciprocal and consent-aware.
- Test memory provenance, user review/deletion and privacy boundaries.
- Test robustness against prompt injection and attempts to force unsafe or manipulative behaviour.
- Evaluate with expert-reviewed scenarios and diverse human feedback; do not claim scientific equivalence to human emotion.

## Initial research reading list

- Fox, E. (2018). *Perspectives from affective science on understanding the nature of emotion*. https://doi.org/10.1177/2398212818812628
- Scherer, K. R., & Moors, A. (2019). *The Emotion Process: Event Appraisal and Component Differentiation*. Annual Review of Psychology. https://doi.org/10.1146/annurev-psych-122216-011854
- Yeo, G. C., & Ong, D. C. (2024/2025). *Associations between cognitive appraisals and emotions: A meta-analytic review*. Psychological Bulletin. https://doi.org/10.1037/bul0000452
- Gross, J. J. (1998). *The Emerging Field of Emotion Regulation: An Integrative Review*. https://doi.org/10.1037/1089-2680.2.3.271
- Gross, J. J. (2015). *Emotion Regulation: Current Status and Future Prospects*. https://doi.org/10.1080/1047840X.2014.940781
- Li, R. et al. (2025). *Why Do Cultures Affect Facial Emotion Perception? A Systematic Review*. https://doi.org/10.1177/00220221251334811
- Smith, R., & Lane, R. D. (2015). *The neural basis of one's own conscious and unconscious emotional states*. Neuroscience & Biobehavioral Reviews. https://doi.org/10.1016/j.neubiorev.2015.08.003

## Implementation order

1. Audit the current companion schema and gateway against this specification.
2. Expand the state model beyond mood/energy/trust/affection/stress into event appraisal, mixed emotions, time dynamics, regulation and social needs.
3. Add deterministic validation and transition rules around model-generated proposals; never trust free-form model JSON as authoritative state.
4. Build scenario-based tests before connecting emotional outputs to UI or 3D embodiment.
5. Add richer companion creation, user-visible memory controls and emotional-history inspection.
6. Only after the user resumes the Virtual Universe, connect expression and behaviour outputs to 3D rigs, animation, voice and world events.
