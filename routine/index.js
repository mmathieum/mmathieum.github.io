async function loadRoutines() {
  const main = document.querySelector("main");
  try {
    const response = await fetch("routines.json");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const routines = await response.json();
    Object.entries(routines).forEach(([name, routine]) => {
      const link = document.createElement("a");
      link.href = "view.html?" + new URLSearchParams({ routine: name });
      link.setAttribute("aria-label", routine.label);
      link.textContent = routine.icon + routine.successIcon;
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

  if (document.fullscreenElement) {
    document.exitFullscreen();
  } else {
    document.documentElement.requestFullscreen();
  }
});
