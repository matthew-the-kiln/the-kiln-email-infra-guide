// Copy buttons on code blocks (the buttons are in the built HTML).
const COPY_ICON =
  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M13 4.5 C 13 3.7 12.3 3 11.5 3 H 5 C 3.9 3 3 3.9 3 5 V 11.5 C 3 12.3 3.7 13 4.5 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const DONE_ICON =
  '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M4 10.5 L 8.2 14.5 L 16 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or pages not served over https: fall back to a hidden textarea.
    const area = Object.assign(document.createElement("textarea"), { value: text });
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    document.body.append(area);
    area.select();
    const ok = document.execCommand?.("copy") ?? false;
    area.remove();
    return ok;
  }
}

function selectText(node) {
  const range = document.createRange();
  range.selectNodeContents(node);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}

export function wireCopyButtons(root = document) {
  for (const wrap of root.querySelectorAll(".code-block")) {
    const pre = wrap.querySelector("pre");
    const button = wrap.querySelector(".copy-btn");
    const status = wrap.querySelector(".visually-hidden");
    if (!pre || !button || button.dataset.wired) continue;
    button.dataset.wired = "1";
    let timer;
    button.addEventListener("click", async () => {
      const ok = await copyText(pre.textContent.replace(/\n$/, ""));
      if (ok) button.innerHTML = DONE_ICON;
      button.classList.toggle("is-done", ok);
      button.title = ok ? "Copied" : "Press Cmd+C to copy";
      if (status) status.textContent = ok ? "Copied to clipboard" : "Selected. Press Cmd+C to copy.";
      if (!ok) selectText(pre);
      clearTimeout(timer);
      timer = setTimeout(() => {
        button.innerHTML = COPY_ICON;
        button.title = "Copy";
        button.classList.remove("is-done");
        if (status) status.textContent = "";
      }, 1800);
    });
  }
}
