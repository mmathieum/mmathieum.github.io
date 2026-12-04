# mmathieum.github.io
Personal website pages for personal use. Nothing to see.

<!--

The image-only routine chooser is at `/routine/`. It offers weekday mornings
(7:30), weekend mornings (9:00), and evenings (20:00). Progress is saved
separately for each routine and day. The weekday morning routine is also
available at `/routine/morning/` and keeps existing morning progress.

Routine pages also accept the optional `time=HH:MM` and `minutes` query
parameters to override the target time and the full countdown duration (default
60 minutes), for example `/routine/view.html?routine=evening&time=20:30&minutes=90`.

The chooser and viewer load their configuration from `routine/routines.json`. For local
development, serve the repository over HTTP (for example, run
`python3 -m http.server` from the repository root) rather than opening it via
`file://`.

-->