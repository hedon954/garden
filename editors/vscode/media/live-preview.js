// Side panel preview. Same GardenUI runtime as Markdown preview, so Play and
// <sandbox> stay interactive instead of falling back to the static snapshot.
(() => {
  const host = document.getElementById("garden-live-preview");
  if (!host || !window.GardenUI) return;

  const decode = (value) => {
    if (!value) return "";
    const bytes = Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };

  const parseMap = (value) => {
    if (!value) return {};
    try {
      const parsed = JSON.parse(decode(value));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  };

  let handle;
  let assets = {};

  const rewriteImages = () => {
    for (const img of host.querySelectorAll("img[src]")) {
      const src = img.getAttribute("src") || "";
      if (assets[src]) img.setAttribute("src", assets[src]);
    }
  };

  const render = (payload) => {
    const source = decode(payload.source || "");
    const files = parseMap(payload.files);
    assets = parseMap(payload.assets);
    const theme = payload.theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    document.body.style.background = theme === "dark" ? "#1b1a18" : "#faf9f5";
    document.body.style.color = theme === "dark" ? "#f3f1ea" : "#1b1a18";
    const options = {
      theme,
      fenceLine: Number(payload.fenceLine) || 1,
      readFile: (src) => files[src],
      resolveAsset: (src) => assets[src] || src,
    };
    if (handle) handle.update(source, options);
    else handle = window.GardenUI.render(host, source, options);
    rewriteImages();
  };

  new MutationObserver(rewriteImages).observe(host, { childList: true, subtree: true });
  window.addEventListener("message", (event) => {
    if (event.data?.type === "garden-preview") render(event.data);
  });
  render({
    source: host.getAttribute("data-garden-source") || "",
    files: host.getAttribute("data-garden-files") || "",
    assets: host.getAttribute("data-garden-assets") || "",
    theme: host.getAttribute("data-theme") || "light",
    fenceLine: host.getAttribute("data-garden-fence-line") || "1",
  });
})();
