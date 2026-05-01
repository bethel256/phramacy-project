export function printHtmlDocument({
  html,
  title = "Document",
  waitTime = 400,
} = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Printing is only available in the browser"));
  }

  if (!html) {
    return Promise.reject(new Error("No printable content was provided"));
  }

  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("tabindex", "-1");
    frame.style.position = "fixed";
    frame.style.width = "0";
    frame.style.height = "0";
    frame.style.border = "0";
    frame.style.opacity = "0";
    frame.style.pointerEvents = "none";

    let cleanedUp = false;
    let startedPrinting = false;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      window.setTimeout(() => frame.remove(), 250);
    };

    const handlePrint = () => {
      if (startedPrinting) return;
      startedPrinting = true;

      const printWindow = frame.contentWindow;
      if (!printWindow) {
        cleanup();
        reject(new Error("Unable to open the print window"));
        return;
      }

      try {
        printWindow.focus();
        window.setTimeout(() => {
          try {
            printWindow.print();
            resolve();
          } catch (error) {
            reject(error);
          } finally {
            cleanup();
          }
        }, waitTime);
      } catch (error) {
        cleanup();
        reject(error);
      }
    };

    frame.onload = handlePrint;
    document.body.appendChild(frame);

    try {
      frame.srcdoc = html.includes("<title>")
        ? html
        : html.replace("<head>", `<head><title>${title}</title>`);
      window.setTimeout(handlePrint, waitTime + 150);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });
}
