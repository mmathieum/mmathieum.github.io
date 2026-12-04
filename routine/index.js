async function loadRoutines() {
  const main = document.querySelector("main");
  if (window.frameElement?.hasAttribute("data-routine-shell")) {
    window.parent.document.title = document.title;
    window.parent.document.querySelector('meta[name="theme-color"]').content = "#fff8e7";
  }
  try {
    const response = await fetch("routines.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const routines = await response.json();
    Object.entries(routines).forEach(([name, routine]) => {
      const link = document.createElement("a");
      link.href = "view.html?" + new URLSearchParams({ routine: name });
      link.setAttribute("aria-label", routine.label);
      link.textContent = routine.icon + routine.successIcon;
      if (window.frameElement?.hasAttribute("data-routine-shell")) {
        link.addEventListener("click", (event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          window.location.href = "viewer.html?" + new URLSearchParams({ routine: name });
        });
      }
      main.appendChild(link);
    });
  } catch (error) {
    console.error("Unable to load routine configuration:", error);
    main.setAttribute("role", "alert");
    main.textContent = "Unable to load routines. Please try again.";
  }
}

loadRoutines();

document.addEventListener("click", (event) => {
  if (event.target.closest("a")) return;

  const fullscreenDocument = window.frameElement?.hasAttribute("data-routine-shell")
    ? window.parent.document : document;
  const element = fullscreenDocument.documentElement;
  const isFullscreen = fullscreenDocument.fullscreenElement || fullscreenDocument.webkitFullscreenElement;
  const action = isFullscreen
    ? fullscreenDocument.exitFullscreen || fullscreenDocument.webkitExitFullscreen
    : element.requestFullscreen || element.webkitRequestFullscreen;
  if (!action) {
    console.warn("Fullscreen is not supported by this browser.");
    return;
  }
  try {
    const result = action.call(isFullscreen ? fullscreenDocument : element);
    if (result && result.catch) result.catch((error) => console.warn("Unable to toggle fullscreen:", error));
  } catch (error) {
    console.warn("Unable to toggle fullscreen:", error);
  }
});
