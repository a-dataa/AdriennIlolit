---
name: Mobile TextInput placeholder-only labels can vanish
description: React Native forms using placeholder text as the only field label become invisible/confusing once a default non-empty value is set.
---

If a `TextInput` (or web `<input>`) relies solely on `placeholder` to communicate what a field is for, and the field is later given a non-empty default value (e.g. duration defaulting to "60"), the placeholder never renders and the user sees an unlabeled bare number/string with no indication of its meaning.

**Why:** Found in the Beauty provider dashboard's service-duration field on mobile — it defaulted to "60" so the "Időtartam (perc)" placeholder never showed, and users had no idea what the number meant.

**How to apply:** Any input that can have a pre-filled/default value must have a persistent, always-visible label (not just a placeholder). When adding quick-select value chips (e.g. duration presets), still keep the explicit label above/beside the input.
