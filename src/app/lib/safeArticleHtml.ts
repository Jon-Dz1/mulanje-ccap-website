const articleTags = new Set(["P", "DIV", "H2", "H3", "H4", "STRONG", "B", "EM", "I", "U", "UL", "OL", "LI", "A", "IMG", "BR", "BLOCKQUOTE"]);

export function safeArticleHtml(value: string): string {
  const parsed = new DOMParser().parseFromString(value, "text/html");
  const copyNode = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent ?? "");
    if (!(node instanceof HTMLElement)) return null;
    if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "SVG"].includes(node.tagName)) return null;
    if (!articleTags.has(node.tagName)) {
      const fragment = document.createDocumentFragment();
      node.childNodes.forEach((child) => {
        const copied = copyNode(child);
        if (copied) fragment.append(copied);
      });
      return fragment;
    }
    const element = document.createElement(node.tagName.toLowerCase());
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (/^(https?:|mailto:)/i.test(href)) element.setAttribute("href", href);
    }
    if (node.tagName === "IMG") {
      const src = node.getAttribute("src") ?? "";
      if (/^(https?:|\/)/i.test(src)) element.setAttribute("src", src);
      element.setAttribute("alt", node.getAttribute("alt") ?? "");
    }
    node.childNodes.forEach((child) => {
      const copied = copyNode(child);
      if (copied) element.append(copied);
    });
    return element;
  };
  const output = document.createElement("div");
  parsed.body.childNodes.forEach((node) => {
    const copied = copyNode(node);
    if (copied) output.append(copied);
  });
  if (!/<(?:p|div|h[2-4]|strong|b|em|i|u|ul|ol|li|a|img|br|blockquote)\b/i.test(value)) {
    const text = output.textContent ?? "";
    output.replaceChildren();
    text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean).forEach((paragraph) => {
      const element = document.createElement("p");
      paragraph.split("\n").forEach((line, index) => {
        if (index) element.append(document.createElement("br"));
        element.append(document.createTextNode(line));
      });
      output.append(element);
    });
  }
  return output.innerHTML;
}
