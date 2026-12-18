const root = document.documentElement;
const theme = document.querySelector(".theme");
const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
let preference;
try {
  preference = localStorage.getItem("theme");
} catch { /* Storage may be disabled. */ }

function updateTheme() {
  const dark = preference ? preference === "dark" : systemTheme.matches;
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", dark);
}

updateTheme();
systemTheme.addEventListener("change", updateTheme);
theme.addEventListener("click", () => {
  preference = root.dataset.theme === "dark" ? "light" : "dark";
  updateTheme();
  try {
    localStorage.setItem("theme", preference);
  } catch { /* Keep the theme for this visit. */ }
});

const menu = document.querySelector(".menu");
const nav = document.querySelector("nav");
const bar = document.querySelector(".topbar");
const sections = Array.from(nav.querySelectorAll("a"), link => ({
  link,
  section: document.querySelector(link.hash)
}));

function toggleMenu(open) {
  nav.classList.toggle("is-open", open);
  menu.setAttribute("aria-expanded", open);
}

menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("is-open")));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("focusin", event => {
  if (!bar.contains(event.target)) toggleMenu(false);
});

function markSection() {
  const top = bar.offsetHeight + 44;
  let current = sections[0];
  for (const item of sections) {
    if (item.section.getBoundingClientRect().top > top) break;
    current = item;
  }
  // Several short sections may share the last possible scroll position.
  if (scrollY + innerHeight >= root.scrollHeight - 2) {
    current = sections.find(({ link, section }) =>
      link.hash === location.hash && section.getBoundingClientRect().top >= top - 22
    ) || sections.at(-1);
  }
  const selected = nav.querySelector("[aria-current]");
  if (selected === current.link) return;
  selected?.removeAttribute("aria-current");
  current.link.setAttribute("aria-current", "location");
}

for (const event of ["scroll", "resize", "hashchange", "load"]) {
  window.addEventListener(event, markSection, { passive: true });
}
markSection();

// Keep the enlarged image out of hit testing so it never interrupts a hover.
const preview = document.getElementById("preview");
const viewer = document.getElementById("viewer");
const pan = viewer.querySelector(".pan");
const zoom = pan.querySelector("button");
let active;

function closePreview() {
  if (!active) return;
  active.setAttribute("aria-expanded", "false");
  preview.hidden = true;
  active = null;
}

function showPreview(button) {
  closePreview();
  active = button;
  button.setAttribute("aria-expanded", "true");
  preview.src = button.querySelector("img").src;
  preview.style.setProperty("--left", (button.getBoundingClientRect().right + 12) + "px");
  preview.hidden = false;
}

// On touch screens a tap opens a full-width figure. Tap a detail to zoom in.
function showViewer(button) {
  closePreview();
  const figure = button.querySelector("img");
  viewer.querySelector("strong").textContent = figure.alt;
  viewer.querySelector("img").src = figure.src;
  zoom.setAttribute("aria-pressed", "false");
  viewer.showModal();
}

zoom.addEventListener("click", event => {
  const box = zoom.getBoundingClientRect();
  const enlarge = zoom.getAttribute("aria-pressed") !== "true";
  zoom.setAttribute("aria-pressed", enlarge);
  if (enlarge) {
    const x = event.detail ? (event.clientX - box.left) / box.width : 0.5;
    const y = event.detail ? (event.clientY - box.top) / box.height : 0.5;
    pan.scrollLeft = x * zoom.offsetWidth - pan.clientWidth / 2;
    pan.scrollTop = y * zoom.offsetHeight - pan.clientHeight / 2;
  }
});
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});

for (const button of document.querySelectorAll(".thumbnail")) {
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showPreview(button);
  });
  button.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && active === button) closePreview();
  });
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) showPreview(button);
  });
  button.addEventListener("blur", () => {
    if (active === button) closePreview();
  });
  button.addEventListener("click", event => {
    if (event.pointerType === "touch" || matchMedia("(hover: none)").matches) showViewer(button);
    else if (active === button) closePreview();
    else showPreview(button);
  });
}

document.addEventListener("pointerdown", event => {
  if (active && !active.contains(event.target)) closePreview();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  closePreview();
  if (nav.classList.contains("is-open")) {
    toggleMenu(false);
    menu.focus();
  }
});
