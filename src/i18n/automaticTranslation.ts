import { apiUrl } from "@/lib/apiBase";

export type SiteLanguage = "en" | "ny" | "ngl";
type TranslatedLanguage = Exclude<SiteLanguage, "en">;
export type TranslationFailure = "configuration" | "credits" | "unavailable" | null;

type TranslationEntry = {
  source: string;
  translated?: string;
  locale?: TranslatedLanguage;
  failedLocale?: TranslatedLanguage;
};

type TranslationTarget = {
  entry: TranslationEntry;
  read: () => string;
  write: (value: string) => void;
};

type TranslationResponse = { translations: string[] };

const ignoredSelector = "script,style,noscript,textarea,input,[contenteditable='true'],[data-translation-ignore]";
const translatedAttributes = ["aria-label", "placeholder", "title", "alt"] as const;
const maxBatchItems = 25;
const maxBatchCharacters = 6000;

export function startAutomaticTranslation(
  locale: SiteLanguage,
  onError: (error: TranslationFailure) => void,
): () => void {
  const originalDocumentLanguage = document.documentElement.lang;
  const textTargets = new Map<Text, TranslationTarget>();
  const attributeTargets = new Map<Element, Map<string, TranslationTarget>>();
  const queuedTargets = new Set<TranslationTarget>();
  let active = true;
  let timer: number | undefined;
  let inFlight = false;

  document.documentElement.lang = locale;
  onError(null);

  const observe = () => observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...translatedAttributes],
  });

  const makeTarget = (
    source: string,
    read: () => string,
    write: (value: string) => void,
  ): TranslationTarget => ({ entry: { source }, read, write });

  const queueTarget = (target: TranslationTarget) => {
    if (locale === "en" || !target.entry.source.trim() || target.entry.source.trim().length < 2) return;
    if (target.entry.locale === locale || target.entry.failedLocale === locale) return;
    queuedTargets.add(target);
    if (timer === undefined && !inFlight) timer = window.setTimeout(() => void flush(), 80);
  };

  const trackText = (node: Text) => {
    const parent = node.parentElement;
    if (!parent || parent.closest(ignoredSelector)) return;
    let target = textTargets.get(node);
    if (!target) {
      target = makeTarget(node.data, () => node.data, (value) => { node.data = value; });
      textTargets.set(node, target);
    }
    queueTarget(target);
  };

  const trackAttribute = (element: Element, name: string) => {
    if (element.closest(ignoredSelector)) return;
    const value = element.getAttribute(name);
    if (!value || value.trim().length < 3 || value.length > 1000) return;
    let attributes = attributeTargets.get(element);
    if (!attributes) {
      attributes = new Map();
      attributeTargets.set(element, attributes);
    }
    let target = attributes.get(name);
    if (!target) {
      target = makeTarget(value, () => element.getAttribute(name) ?? "", (translated) => element.setAttribute(name, translated));
      attributes.set(name, target);
    }
    queueTarget(target);
  };

  const scan = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) {
      trackText(root as Text);
      return;
    }
    if (root instanceof Element) {
      for (const name of translatedAttributes) trackAttribute(root, name);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current = walker.nextNode();
    while (current) {
      trackText(current as Text);
      current = walker.nextNode();
    }
    if (root instanceof Element) {
      for (const element of root.querySelectorAll("*")) {
        for (const name of translatedAttributes) trackAttribute(element, name);
      }
    }
  };

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "characterData" && mutation.target instanceof Text) {
        const target = textTargets.get(mutation.target);
        if (target && mutation.target.data !== target.entry.translated) {
          target.entry.source = mutation.target.data;
          target.entry.translated = undefined;
          target.entry.locale = undefined;
          target.entry.failedLocale = undefined;
          queueTarget(target);
        } else if (!target) {
          trackText(mutation.target);
        }
      } else if (mutation.type === "attributes" && mutation.target instanceof Element && mutation.attributeName) {
        const target = attributeTargets.get(mutation.target)?.get(mutation.attributeName);
        const current = mutation.target.getAttribute(mutation.attributeName) ?? "";
        if (target && current !== target.entry.translated) {
          target.entry.source = current;
          target.entry.translated = undefined;
          target.entry.locale = undefined;
          target.entry.failedLocale = undefined;
          queueTarget(target);
        } else {
          trackAttribute(mutation.target, mutation.attributeName);
        }
      } else if (mutation.type === "childList") {
        mutation.addedNodes.forEach(scan);
      }
    }
  });

  const flush = async () => {
    if (!active || inFlight || locale === "en") return;
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timer = undefined;
    }
    const batch: TranslationTarget[] = [];
    let characters = 0;
    for (const target of queuedTargets) {
      const source = target.entry.source.trim();
      if (target.entry.locale === locale || target.entry.failedLocale === locale || !source) {
        queuedTargets.delete(target);
        continue;
      }
      if (batch.length && (batch.length >= maxBatchItems || characters + source.length > maxBatchCharacters)) break;
      queuedTargets.delete(target);
      batch.push(target);
      characters += source.length;
    }
    if (batch.length === 0) return;

    inFlight = true;
    const sources = batch.map((target) => target.entry.source.trim());
    let failure: Exclude<TranslationFailure, null> = "unavailable";
    try {
      const response = await fetch(apiUrl("/api/public/translate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, texts: sources }),
      });
      if (!response.ok) {
        if (response.status === 503) failure = "configuration";
        if (response.status === 402) failure = "credits";
        throw new Error(`Translation request failed (${response.status})`);
      }
      const result = await response.json() as TranslationResponse;
      if (!Array.isArray(result.translations) || result.translations.length !== batch.length || result.translations.some((text) => typeof text !== "string" || !text.trim())) {
        throw new Error("Translation response did not match the requested text");
      }
      if (active) {
        observer.disconnect();
        batch.forEach((target, index) => {
          const entry = target.entry;
          if (entry.source.trim() !== sources[index] || target.read().trim() !== sources[index]) {
            queueTarget(target);
            return;
          }
          const source = entry.source;
          const leading = source.match(/^\s*/)?.[0] ?? "";
          const trailing = source.match(/\s*$/)?.[0] ?? "";
          const translated = result.translations[index].trim();
          target.write(`${leading}${translated}${trailing}`);
          entry.translated = target.read();
          entry.locale = locale;
          entry.failedLocale = undefined;
        });
        observe();
      }
      onError(null);
    } catch (error) {
      console.error("Automatic page translation failed.", error);
      if (active) {
        batch.forEach((target) => { target.entry.failedLocale = locale; });
        queuedTargets.forEach((target) => { target.entry.failedLocale = locale; });
        queuedTargets.clear();
        onError(failure);
      }
    } finally {
      inFlight = false;
      if (active && queuedTargets.size && timer === undefined) timer = window.setTimeout(() => void flush(), 0);
    }
  };

  observe();
  scan(document.documentElement);
  return () => {
    active = false;
    observer.disconnect();
    if (timer !== undefined) window.clearTimeout(timer);
    for (const target of [...textTargets.values(), ...[...attributeTargets.values()].flatMap((attributes) => [...attributes.values()])]) {
      if (target.entry.translated !== undefined && target.read() === target.entry.translated) {
        target.write(target.entry.source);
      }
    }
    if (document.documentElement.lang === locale) document.documentElement.lang = originalDocumentLanguage;
  };
}
