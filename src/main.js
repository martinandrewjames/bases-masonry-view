"use strict";

const {
  BasesView,
  FileValue,
  ImageValue,
  Keymap,
  LinkValue,
  ListValue,
  Menu,
  Notice,
  Plugin,
  StringValue,
  TFile,
  getLinkpath,
  setIcon,
} = require("obsidian");
const { calculateColumnMetrics, placeItems } = require("./layout");

const VIEW_TYPE = "masonry";
const IMAGE_EXTENSIONS = new Set([
  "avif",
  "bmp",
  "gif",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "webp",
]);

function numberSetting(config, key, fallback) {
  const value = config?.get(key);
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function firstValue(value) {
  let current = value;

  while (current instanceof ListValue) {
    if (current.length() === 0) return null;
    current = current.get(0);
  }

  return current;
}

function imageFileFromText(app, entry, rawText) {
  if (typeof rawText !== "string") return null;

  let text = rawText.trim();
  if (!text) return null;
  if (/^(?:https?:|data:|blob:|file:)/i.test(text)) return null;

  if (text.startsWith("![[")) text = text.slice(1);

  const linkValue = LinkValue.parseFromString(app, text, entry.file.path);
  if (linkValue) return linkValue.resolve();

  const markdownImage = text.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
  if (markdownImage) text = markdownImage[1].trim();

  const linkpath = getLinkpath(text);
  if (!linkpath) return null;
  return app.metadataCache.getFirstLinkpathDest(linkpath, entry.file.path);
}

function resolveLocalImage(app, entry, property) {
  let value = null;

  try {
    value = firstValue(entry.getValue(property));
  } catch (error) {
    console.warn("Bases Masonry View: could not read image property", error);
  }

  let file = null;

  if (value instanceof FileValue) {
    file = value.file;
  } else if (value instanceof LinkValue) {
    file = value.resolve();
  } else if (value instanceof ImageValue || value instanceof StringValue) {
    file = imageFileFromText(app, entry, value.data);
  }

  if (!file) {
    const raw = entry.getRawProperty(property);
    const firstRaw = Array.isArray(raw) ? raw[0] : raw;
    file = imageFileFromText(app, entry, firstRaw);
  }

  if (!(file instanceof TFile)) return null;
  if (!IMAGE_EXTENSIONS.has(file.extension.toLowerCase())) return null;

  return file;
}

class MasonryBasesView extends BasesView {
  constructor(queryController, containerEl) {
    super(queryController);
    this.type = VIEW_TYPE;
    this.groups = [];
    this.frameRequest = null;
    this.containerEl = containerEl;
    this.rootEl = containerEl.createDiv({ cls: "bases-masonry-view" });
    this.rootEl.tabIndex = 0;
  }

  static getViewOptions() {
    return [
      {
        displayName: "Image property",
        type: "property",
        key: "image",
        placeholder: "Property containing a local image",
        filter: (property) =>
          property === "file.file" || !property.startsWith("file."),
      },
      {
        displayName: "Minimum card width",
        type: "slider",
        key: "minCardWidth",
        min: 140,
        max: 600,
        step: 10,
        default: 400,
      },
      {
        displayName: "Gap",
        type: "slider",
        key: "gap",
        min: 0,
        max: 40,
        step: 1,
        default: 12,
      },
      {
        displayName: "Show note title",
        type: "toggle",
        key: "showTitle",
        default: true,
      },
    ];
  }

  onload() {
    const viewWindow = this.rootEl.ownerDocument.defaultView;
    const ResizeObserverClass = viewWindow?.ResizeObserver;

    if (ResizeObserverClass) {
      this.resizeObserver = new ResizeObserverClass(() => this.scheduleLayout());
      this.resizeObserver.observe(this.rootEl);
      this.register(() => this.resizeObserver?.disconnect());
    }
  }

  onunload() {
    const viewWindow = this.rootEl.ownerDocument.defaultView;
    if (this.frameRequest !== null) {
      viewWindow?.cancelAnimationFrame(this.frameRequest);
      this.frameRequest = null;
    }
    this.rootEl.empty();
  }

  onResize() {
    this.scheduleLayout();
  }

  focus() {
    this.rootEl.focus({ preventScroll: true });
  }

  onDataUpdated() {
    this.render();
  }

  render() {
    this.rootEl.empty();
    this.groups = [];

    if (!this.data || this.data.data.length === 0) {
      this.rootEl.createDiv({
        cls: "bases-masonry-empty",
        text: "No notes match this view.",
      });
      return;
    }

    const imageProperty = this.config.get("image") || "image";
    const showTitle = this.config.get("showTitle") !== false;

    for (const group of this.data.groupedData) {
      const sectionEl = this.rootEl.createDiv({ cls: "bases-masonry-group" });
      const headingEl = this.createGroupHeadingEl(group);
      if (headingEl) sectionEl.appendChild(headingEl);

      const gridEl = sectionEl.createDiv({ cls: "bases-masonry-grid" });
      const cards = group.entries.map((entry) =>
        this.renderCard(gridEl, entry, imageProperty, showTitle),
      );
      this.groups.push({ gridEl, cards });
    }

    this.scheduleLayout();
  }

  renderCard(gridEl, entry, imageProperty, showTitle) {
    const cardEl = gridEl.createDiv({ cls: "bases-masonry-card" });
    cardEl.tabIndex = 0;
    cardEl.setAttribute("role", "link");
    cardEl.setAttribute("aria-label", `Open ${entry.file.basename}`);
    cardEl.setAttribute("title", entry.file.basename);

    const imageFile = resolveLocalImage(this.app, entry, imageProperty);
    if (imageFile) {
      const imageEl = cardEl.createEl("img", {
        cls: "bases-masonry-image is-loading",
        attr: {
          alt: entry.file.basename,
          decoding: "async",
          loading: "lazy",
          src: this.app.vault.getResourcePath(imageFile),
        },
      });

      const imageReady = () => {
        imageEl.removeClass("is-loading");
        this.scheduleLayout();
      };
      imageEl.addEventListener("load", imageReady);
      imageEl.addEventListener("error", imageReady);
      if (imageEl.complete) imageReady();
    } else {
      const placeholderEl = cardEl.createDiv({
        cls: "bases-masonry-placeholder",
      });
      setIcon(placeholderEl.createDiv(), "lucide-image-off");
      placeholderEl.createDiv({ text: "Local image not found" });
    }

    if (showTitle) {
      cardEl.createDiv({
        cls: "bases-masonry-title",
        text: entry.file.basename,
      });
    }

    cardEl.addEventListener("click", (event) => {
      if (event.button !== 0 || event.defaultPrevented) return;
      this.openEntry(entry, event);
    });
    cardEl.addEventListener("auxclick", (event) => {
      if (event.button !== 1 || event.defaultPrevented) return;
      this.openEntry(entry, event, true);
    });
    cardEl.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      this.openEntry(entry, event);
    });
    cardEl.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      const menu = Menu.forEvent(event);
      menu.addSections([
        "title",
        "open",
        "action-primary",
        "action",
        "info",
        "view",
        "system",
        "",
        "danger",
      ]);
      this.app.workspace.handleLinkContextMenu(menu, entry.file.path, "");
    });
    cardEl.addEventListener("mouseenter", (event) => {
      this.app.workspace.trigger("hover-link", {
        event,
        source: "bases-masonry-view",
        hoverParent: this,
        targetEl: cardEl,
        linktext: entry.file.path,
      });
    });

    return cardEl;
  }

  openEntry(entry, event, forceNewLeaf = false) {
    event.preventDefault();
    const newLeaf = forceNewLeaf || Keymap.isModEvent(event);
    this.app.workspace.openLinkText(entry.file.path, "", newLeaf);
  }

  scheduleLayout() {
    const viewWindow = this.rootEl.ownerDocument.defaultView;
    if (!viewWindow || this.frameRequest !== null) return;

    this.frameRequest = viewWindow.requestAnimationFrame(() => {
      this.frameRequest = null;
      this.layoutGroups();
    });
  }

  layoutGroups() {
    if (!this.config) return;

    const minCardWidth = numberSetting(this.config, "minCardWidth", 400);
    const gap = numberSetting(this.config, "gap", 12);

    for (const { gridEl, cards } of this.groups) {
      const width = gridEl.clientWidth;
      if (width <= 0) continue;

      const { columnCount, columnWidth } = calculateColumnMetrics(
        width,
        minCardWidth,
        gap,
      );

      for (const cardEl of cards) {
        cardEl.style.setProperty(
          "--bases-masonry-card-width",
          `${columnWidth}px`,
        );
      }

      const itemHeights = cards.map((cardEl) =>
        Math.ceil(cardEl.getBoundingClientRect().height),
      );
      const { positions, containerHeight } = placeItems(
        columnCount,
        gap,
        itemHeights,
      );

      cards.forEach((cardEl, index) => {
        const position = positions[index];
        const left = position.column * (columnWidth + gap);
        cardEl.style.setProperty("--bases-masonry-card-start", `${left}px`);
        cardEl.style.setProperty(
          "--bases-masonry-card-top",
          `${position.top}px`,
        );
      });

      gridEl.style.setProperty(
        "--bases-masonry-grid-height",
        `${containerHeight}px`,
      );
    }
  }
}

module.exports = class BasesMasonryViewPlugin extends Plugin {
  onload() {
    const registered = this.registerBasesView(VIEW_TYPE, {
      name: "Masonry",
      icon: "lucide-layout-grid",
      factory: (queryController, containerEl) =>
        new MasonryBasesView(queryController, containerEl),
      options: MasonryBasesView.getViewOptions,
    });

    if (!registered) {
      new Notice("Bases Masonry View requires the Bases core plugin.");
    }
  }
};
