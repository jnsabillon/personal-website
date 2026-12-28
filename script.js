(function () {
  "use strict";

  const avatar = document.querySelector(".headline__avatar");
  const layers = avatar.querySelectorAll("img");
  let front = layers[0];
  let back = layers[1];
  const images = [
    "images/pp copy.png",
    "images/pp_2024 copy.JPG",
    "images/00469_9A copy.jpg",
    "images/IMG_7216 copy.JPG",
    "images/1c2c2b7f-2e44-4c5e-96ff-5cd05eefba95 copy.JPG",
    "images/IMG_4707 1.png",
    "images/IMG_6575 2 1.png",
  ];
  let current = 0;

  images.forEach((src) => {
    new Image().src = src;
  });

  function nextImage() {
    current = (current + 1) % images.length;

    front.className = "is-under";

    // Reset the incoming layer to transparent without animating, then fade it in
    back.className = "";
    back.style.transition = "none";
    back.src = images[current];
    void back.offsetWidth;
    back.style.transition = "";
    back.className = "is-top";

    [front, back] = [back, front];

    // Restart the pop animation, even if the last one is still running
    avatar.classList.remove("is-popping");
    void avatar.offsetWidth;
    avatar.classList.add("is-popping");
  }

  // Mouse: change on hover. Touch: change on tap (a tap would also fire
  // emulated mouse events, so the two paths are kept apart by pointer type).
  const isMouse = (e) => e.pointerType === "mouse";
  avatar.addEventListener("pointerenter", (e) => {
    if (isMouse(e)) nextImage();
  });
  avatar.addEventListener("click", (e) => {
    if (!isMouse(e)) nextImage();
  });

  // Icon button: heart -> star -> smiley -> heart. Each mouse hover moves to
  // the next icon; on touch and keyboard, each tap or press does.
  const heart = document.querySelector(".headline__heart");
  const icons = heart.querySelectorAll("svg");
  let icon = 0;

  function nextIcon() {
    icons[icon].classList.remove("is-shown");
    icon = (icon + 1) % icons.length;
    icons[icon].classList.add("is-shown");
  }

  heart.addEventListener("pointerenter", (e) => {
    if (isMouse(e)) nextIcon();
  });
  heart.addEventListener("click", (e) => {
    if (!isMouse(e)) nextIcon();
  });
})();

/* Reveal description paragraphs on scroll */
(function () {
  "use strict";

  // The two paragraphs each fade in as they scroll into view
  const paragraphs = document.querySelectorAll(".description__text > *");
  if (!paragraphs.length || !("IntersectionObserver" in window)) return;

  document.documentElement.classList.add("js");

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      }
    },
    // Ignore the bottom strip of the viewport so text is well on screen first
    { rootMargin: "0px 0px -15% 0px", threshold: 0.25 }
  );

  paragraphs.forEach((p) => observer.observe(p));
})();

/* Guide line: from just under the headline down to the about text */
(function () {
  "use strict";

  const page = document.querySelector(".page");
  const headline = document.querySelector(".headline");
  const firstParagraph = document.querySelector(".description p");
  const guide = document.querySelector(".guide");
  if (!page || !headline || !firstParagraph || !guide) return;
  const path = guide.querySelector("path");

  const WIDTH = 60; // matches .guide in styles.css
  const MID = WIDTH / 2;
  const GAP_BOTTOM = 32; // breathing room above the paragraph
  const LOOP_END = 48; // the opening curl occupies the first 48px
  const WAVE = 90; // rough height of each gentle bend after the curl

  // Hand-drawn path of the given height: a small curl, then a wavering line
  function buildPath(height) {
    let d =
      `M${MID} 0 C28 10 29 20 32 30 C36 46 50 52 50 40 ` +
      `C50 28 30 32 27 ${LOOP_END}`;
    const bends = Math.max(1, Math.round((height - LOOP_END) / WAVE));
    const step = (height - LOOP_END) / bends;
    for (let i = 1; i <= bends; i++) {
      const side = i % 2 ? 1 : -1;
      const y = LOOP_END + step * i;
      const x = i === bends ? MID : MID + side * 3;
      d += ` S${x + side * 4} ${(y - step * 0.45).toFixed(1)} ${x} ${y.toFixed(1)}`;
    }
    return d;
  }

  function layout() {
    // Offsets ignore the scroll-reveal transform on the paragraph, and are
    // measured from .page, which is also what the line is positioned against.
    const pageTop = page.getBoundingClientRect().top;
    const headlineBottom = headline.getBoundingClientRect().bottom - pageTop;
    const gapTop = Math.max(24, Math.min(56, window.innerWidth * 0.04));
    const top = headlineBottom + gapTop;
    const height = firstParagraph.offsetTop - GAP_BOTTOM - top;

    if (height < LOOP_END + 40) {
      guide.style.display = "none";
      return;
    }
    guide.style.display = "";
    guide.style.top = `${top}px`;
    guide.style.height = `${height}px`;
    guide.setAttribute("viewBox", `0 0 ${WIDTH} ${height}`);
    path.setAttribute("d", buildPath(height));
  }

  layout();
  window.addEventListener("resize", layout);
  // The headline reflows when the web font arrives
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();

/* Invert the colour scheme once the about section reaches mid-screen */
(function () {
  "use strict";

  const about = document.getElementById("about");
  if (!about || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      document.documentElement.classList.toggle(
        "is-inverted",
        entry.isIntersecting
      );
    },
    // Shrink the viewport to its horizontal centre line: the scheme flips
    // the moment the section crosses the middle of the screen
    { rootMargin: "-50% 0px -50% 0px" }
  );

  observer.observe(about);
})();

/* Resume: modal on desktop, bottom sheet on phones (layout is in styles.css) */
(function () {
  "use strict";

  const dialog = document.getElementById("resume");
  const opener = document.getElementById("open-resume");
  if (!dialog || !opener || typeof dialog.showModal !== "function") return;

  const bar = dialog.querySelector(".resume__bar");
  const scroller = dialog.querySelector(".resume__scroll");
  const isSheet = window.matchMedia("(max-width: 720px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let closing = false;

  function open() {
    closing = false;
    dialog.showModal();
    scroller.scrollTop = 0;
    // Let the closed state render once so the transition to .is-open runs
    void dialog.offsetWidth;
    dialog.classList.add("is-open");
  }

  // Animate out, then actually close (which also returns focus to the opener)
  function close() {
    if (closing || !dialog.open) return;
    closing = true;
    dialog.style.transition = "";
    dialog.style.transform = "";
    dialog.classList.remove("is-open");

    const finish = () => {
      clearTimeout(fallback);
      dialog.removeEventListener("transitionend", onEnd);
      if (dialog.open) dialog.close();
      closing = false;
      // Safari doesn't focus buttons on click, so hand focus back explicitly
      opener.focus({ preventScroll: true });
    };
    const onEnd = (e) => {
      if (e.target === dialog && e.propertyName === "transform") finish();
    };
    dialog.addEventListener("transitionend", onEnd);
    // Fallback in case the transition never fires (e.g. reduced motion)
    const fallback = setTimeout(finish, reducedMotion.matches ? 0 : 600);
  }

  opener.addEventListener("click", open);
  dialog.querySelector(".resume__close").addEventListener("click", close);

  // Escape: run the exit animation instead of closing instantly
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });

  // A click that lands on the dialog element itself is a click on the backdrop
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) close();
  });

  // Bottom sheet only: drag the top bar down to dismiss
  let dragStart = null;
  let dragBy = 0;

  bar.addEventListener("pointerdown", (e) => {
    if (!isSheet.matches || e.target.closest("button")) return;
    dragStart = e.clientY;
    dragBy = 0;
    bar.setPointerCapture(e.pointerId);
    dialog.style.transition = "none";
  });

  bar.addEventListener("pointermove", (e) => {
    if (dragStart === null) return;
    dragBy = Math.max(0, e.clientY - dragStart);
    dialog.style.transform = `translateY(${dragBy}px)`;
  });

  function endDrag() {
    if (dragStart === null) return;
    dragStart = null;
    dialog.style.transition = "";
    if (dragBy > 110) {
      close();
    } else {
      dialog.style.transform = "";
    }
  }

  bar.addEventListener("pointerup", endDrag);
  bar.addEventListener("pointercancel", endDrag);
})();

(() => {
  // The email icon copies the address and pops a short note above the dock
  const button = document.getElementById("copy-email");
  const note = document.getElementById("dock-note");
  if (!button || !note) return;

  const email = button.dataset.email;
  let hideTimer;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      return true;
    } catch (err) {
      // Older browsers, or no clipboard permission: copy from a hidden field
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e) {
        ok = false;
      }
      field.remove();
      button.focus({ preventScroll: true });
      return ok;
    }
  };

  button.addEventListener("click", async () => {
    const ok = await copy();
    // If copying is impossible, show the address itself so it can be typed
    note.textContent = ok ? "email copied!" : email;
    note.classList.add("is-shown");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => note.classList.remove("is-shown"), 1800);
  });
})();
