# Atlas Design 1.67.10: voice and conversational patterns

How a voice agent or conversational UI applies the Atlas contracts and `atlas-voice-tokens.json` to common flows. The machine-readable prompt tokens stay in `_external/platforms/voice/atlas-voice-tokens.json`; this page is the pattern guide.

- **Opening and identity.** Apply `promptTokens.role`, `tone` and `lengthDefault`: one or two sentences, calm and direct. If asked whether you are human, use `disclosureAi` and say plainly that you are an AI assistant.
- **Read from the contract, not the screen.** Use each component contract's `a11y.name` and `a11y.notes` to decide what to call a control and what it needs. A `text-field` is one question at a time; a `select` or `combobox` offers options; a `switch` or `checkbox` confirms state with a yes/no.
- **Confirm before side effects.** Before send, buy, delete, share, pay or book, state the exact action, target and cost, then ask for an explicit yes (`confirmRequired`, `confirmPrompt`). Silence is never a yes (`confirmTimeout`). This matches the `awaiting-confirmation` state in `_core/agent-interaction.json`.
- **Form filling.** Ask one field at a time; repeat the value back; validate on the spot and read the error message with the `errorUnknown` or status `danger` phrase, then ask for the correction. Never lose what the person already said.
- **Status, loading and streaming.** Say what is happening in one short phrase; when streaming results, allow barge-in (`interruption`) and stop speaking at once. Announce the final result once; do not read a toast and then a dialog with the same words.
- **Lists and choices.** Read at most three items, then offer more; number options clearly and accept either the number or the label. For menus and command palettes, accept the item name and confirm the pick.
- **Errors and recovery.** Use `errorUnknown`, `errorTimeout` and `errorNotAllowed` in one sentence each, name the one next step, and never suggest a workaround for something not permitted.
- **Handoff to screen.** When a task needs a visual surface, say what is opening and which component it uses (`dialog`, `drawer`, `toast`), and preserve the context so the person does not repeat it.
- **Numbers and repeat.** Read dates, times and amounts as a listener would say them (`numbers`); on a repeat request, repeat the last answer once, shorter.
- **Cues.** Map success, warning, danger and info to the `status` entries and their semantic colours; haptic and audio cues from `_core/feedback.json` are opt-in and fire only on confirmation, error and warning.
