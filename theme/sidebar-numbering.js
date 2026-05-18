(function () {
  function applyPageClasses() {
    const path = window.location.pathname || "";
    const body = document.body;
    if (!body) {
      return;
    }

    if (path.endsWith("/blog/cr-dr-issue-test-v2.html")) {
      body.classList.add("pcg-issue-test-page", "pcg-crdr-table-page");
    }

    if (path.endsWith("/blog/cr-dr-resolution-compare-v3.html")) {
      body.classList.add("pcg-resolution-compare-page", "pcg-crdr-table-page");
    }
  }

  function findSidebarLink(root, suffix) {
    const links = Array.from(root.querySelectorAll("a"));
    return (
      links.find((link) => {
        const attrHref = link.getAttribute("href") || "";
        const propHref = link.href || "";
        return attrHref.endsWith(suffix) || propHref.endsWith(suffix);
      }) || null
    );
  }

  function setSidebarLabel(root, hrefSuffix, text, options) {
    const link = findSidebarLink(root, hrefSuffix);
    const number = link?.querySelector("strong[aria-hidden='true']");
    if (!number) {
      return;
    }

    if (options?.hide) {
      setNumberText(number, "");
      number.style.display = "none";
      return;
    }

    number.style.display = "";
    setNumberText(number, text);
  }

  function setNumberText(number, text) {
    if (number.textContent !== text) {
      number.textContent = text;
    }
  }

  const fallbackPageDates = {
    "blog/stock-tech-analysis.html": "2026-05-18",
    "blog/ai-studio.html": "2026-04-13",
    "blog/cr-dr-segmentation-log.html": "2026-02-01",
    "blog/ppocrv5-ncnn-mobile-test.html": "2025-12-01",
    "projects/deamnet-ncnn-windows.html": "2025-11-01",
    "projects/raw-image-process.html": "2025-07-01",
    "projects/drunet-ncnn-windows.html": "2025-07-01",
    "projects/low-light-image-enhancement.html": "2025-07-01",
  };

  const pageDateCache = new Map();
  let searchIndexPromise = null;
  let guideDatesApplied = false;
  let guideDatesApplying = false;
  let isPatchingSidebar = false;
  let scheduledPatch = false;

  function normalizeHref(value) {
    return (value || "")
      .split("#")[0]
      .split("?")[0]
      .replace(/\\/g, "/")
      .replace(/^.*\/book\//, "")
      .replace(/^(\.\.\/)+/, "")
      .replace(/^\.?\//, "")
      .replace(/^\//, "");
  }

  function linkKey(link) {
    return normalizeHref(link?.getAttribute("href") || link?.href || "");
  }

  function parsePageDate(text) {
    const match = text.match(/\b(?:Published|Date|Updated):\s*(\d{4})[-./](\d{1,2})(?:[-./](\d{1,2}))?/i);
    if (!match) {
      return null;
    }

    const year = match[1];
    const month = match[2].padStart(2, "0");
    const day = (match[3] || "01").padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function loadSearchIndex() {
    if (window.search?.index?.documentStore?.docs && window.search?.doc_urls) {
      return Promise.resolve(window.search);
    }

    if (!searchIndexPromise) {
      searchIndexPromise = new Promise((resolve) => {
        const scriptId = "mdbook-search-index";
        const existing = document.getElementById(scriptId);
        const finish = () => resolve(window.search || null);

        if (existing) {
          existing.addEventListener("load", finish, { once: true });
          existing.addEventListener("error", () => resolve(null), { once: true });
          setTimeout(finish, 1000);
          return;
        }

        if (!window.path_to_searchindex_js) {
          resolve(null);
          return;
        }

        const script = document.createElement("script");
        script.id = scriptId;
        script.async = true;
        script.src = (window.path_to_root || "") + window.path_to_searchindex_js;
        script.onload = finish;
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      });
    }

    return searchIndexPromise;
  }

  async function loadPageDateFromSearchIndex(key) {
    const search = await loadSearchIndex();
    const docs = search?.index?.documentStore?.docs;
    if (!docs || !Array.isArray(search.doc_urls)) {
      return null;
    }

    const docIndex = search.doc_urls.findIndex((url) =>
      normalizeHref(url).startsWith(key + "#")
    );
    if (docIndex < 0) {
      return null;
    }

    const doc = docs[String(docIndex)] || docs[docIndex];
    return parsePageDate([doc?.body, doc?.title, doc?.breadcrumbs].filter(Boolean).join(" "));
  }

  function dateToMonthLabel(dateText) {
    const match = String(dateText || "").match(/^(\d{4})-(\d{2})/);
    if (!match) {
      return null;
    }
    return match[1] + "." + Number(match[2]);
  }

  function dateSortValue(dateText) {
    const match = String(dateText || "").match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if (!match) {
      return 0;
    }
    return Number(match[1] + match[2] + (match[3] || "01"));
  }

  async function loadPageDate(link) {
    const key = linkKey(link);
    if (fallbackPageDates[key]) {
      return fallbackPageDates[key];
    }

    if (!key || key === "blog/index.html") {
      return null;
    }

    if (!pageDateCache.has(key)) {
      const pageUrl = link.href;
      pageDateCache.set(
        key,
        loadPageDateFromSearchIndex(key).then((dateText) => {
          if (dateText || window.location.protocol === "file:") {
            return dateText;
          }

          return fetch(pageUrl, { cache: "force-cache" })
            .then((response) => (response.ok ? response.text() : ""))
            .then(parsePageDate)
            .catch(() => null);
        })
      );
    }

    return pageDateCache.get(key);
  }

  function getGuideSection(root) {
    const guideLink = findSidebarLink(root, "blog/index.html");
    return guideLink?.closest("li.chapter-item")?.querySelector(":scope > ol.section") || null;
  }

  async function applyGuideDates(root) {
    if (guideDatesApplied || guideDatesApplying) {
      return;
    }

    const guideSection = getGuideSection(root);
    if (!guideSection) {
      return;
    }

    guideDatesApplying = true;
    const items = Array.from(guideSection.children).filter((item) =>
      item.matches("li.chapter-item")
    );

    try {
      await Promise.all(
        items.map(async (item, index) => {
          if (!item.dataset.pcgOriginalIndex) {
            item.dataset.pcgOriginalIndex = String(index);
          }

          const link = item.querySelector(":scope > .chapter-link-wrapper > a");
          const dateText = await loadPageDate(link);
          if (dateText) {
            item.dataset.pcgDate = dateText;
          }
        })
      );

      const sortedItems = items.slice().sort((a, b) => {
        const dateDelta =
          dateSortValue(b.dataset.pcgDate) - dateSortValue(a.dataset.pcgDate);
        return dateDelta || Number(a.dataset.pcgOriginalIndex) - Number(b.dataset.pcgOriginalIndex);
      });
      const changed = sortedItems.some((item, index) => item !== items[index]);

      if (changed) {
        sortedItems.forEach((item) => guideSection.appendChild(item));
      }

      guideDatesApplied = true;
      patchSidebar(root);
    } finally {
      guideDatesApplying = false;
    }
  }

  function patchSidebar(root) {
    if (isPatchingSidebar) {
      return;
    }

    isPatchingSidebar = true;
    try {
      renumberSidebar(root);
      patchSidebarLabels(root);
      applySidebarSectionLayout(root);
    } finally {
      isPatchingSidebar = false;
    }
  }

  function scheduleSidebarPatch(root) {
    if (isPatchingSidebar || scheduledPatch) {
      return;
    }

    scheduledPatch = true;
    requestAnimationFrame(() => {
      scheduledPatch = false;
      patchSidebar(root);
      applyGuideDates(root);
    });
  }

  function patchSidebarLabels(root) {
    setSidebarLabel(root, "blog/image-demo-playground.html", "1.1");
    setSidebarLabel(root, "blog/ai-studio-architecture.html", "1.2");
    setSidebarLabel(root, "blog/cr-dr-issue-test-v2.html", "1.1");
    setSidebarLabel(root, "blog/cr-dr-resolution-compare-v3.html", "1.2");
  }

  function applySidebarSectionLayout(root) {
    const chapter = root.querySelector("ol.chapter");
    if (!chapter) {
      return;
    }

    Array.from(chapter.querySelectorAll("li.chapter-item")).forEach((item) => {
      item.style.position = "";
      item.style.top = "";
      item.style.marginTop = "";
    });

    Array.from(chapter.querySelectorAll(".part-title")).forEach((partTitle) => {
      partTitle.style.display = "block";
      partTitle.style.marginTop = "2.2rem";
      partTitle.style.marginBottom = "0";
      partTitle.style.paddingBottom = "1.1rem";
      partTitle.style.lineHeight = "1.35";
      partTitle.style.fontWeight = "700";
      partTitle.style.borderBottom = "2px solid #7fd3d8";

      let cursor = partTitle.closest("li.chapter-item") || partTitle;
      let nextChapterItem = null;

      while (cursor && cursor.nextElementSibling) {
        cursor = cursor.nextElementSibling;
        if (
          cursor.matches("li.chapter-item") &&
          cursor.querySelector(":scope > .chapter-link-wrapper > a")
        ) {
          nextChapterItem = cursor;
          break;
        }
      }

      if (nextChapterItem) {
        nextChapterItem.style.marginTop = "0.6rem";
      }
    });
  }

  function renumberSidebar(root) {
    const chapter = root.querySelector("ol.chapter");
    if (!chapter) {
      return;
    }

    let inPart = false;
    let topLevelIndex = 0;
    let markNextChapterItem = false;

    Array.from(chapter.children).forEach((item) => {
      item.classList.remove("pcg-after-part-title");

      const partTitle = item.querySelector(":scope > .part-title");
      if (partTitle) {
        inPart = true;
        topLevelIndex = 0;
        markNextChapterItem = true;
        return;
      }

      const topLink = item.querySelector(":scope > .chapter-link-wrapper > a");
      if (!topLink) {
        return;
      }

      if (markNextChapterItem) {
        item.classList.add("pcg-after-part-title");
        markNextChapterItem = false;
      }

      const topNumber = topLink.querySelector("strong[aria-hidden='true']");
      if (inPart) {
        topLevelIndex += 1;
        if (topNumber) {
          setNumberText(topNumber, topLevelIndex + ".");
        }
      }

      const section = item.querySelector(":scope > ol.section");
      if (!section) {
        return;
      }

      let childIndex = 0;
      Array.from(section.children).forEach((child) => {
        const childLink = child.querySelector(":scope > .chapter-link-wrapper > a");
        const childNumber = childLink?.querySelector("strong[aria-hidden='true']");
        if (!childLink || !childNumber) {
          return;
        }

        childIndex += 1;
        childNumber.style.display = "";

        const parentHref = linkKey(topLink);
        const childHref = linkKey(childLink);

        if (parentHref === "blog/index.html") {
          const monthLabel = dateToMonthLabel(child.dataset.pcgDate || fallbackPageDates[childHref]);
          if (monthLabel) {
            setNumberText(childNumber, monthLabel + "-");
          } else {
            setNumberText(childNumber, String(childIndex));
          }

          if (childHref === "blog/ai-studio.html" || childHref === "blog/cr-dr-segmentation-log.html") {
            const nestedSection = child.querySelector(":scope > ol.section");
            if (!nestedSection) {
              return;
            }

            let grandChildIndex = 0;
            Array.from(nestedSection.children).forEach((grandChild) => {
              const grandChildLink = grandChild.querySelector(":scope > .chapter-link-wrapper > a");
              const grandChildNumber = grandChildLink?.querySelector("strong[aria-hidden='true']");
              if (!grandChildNumber) {
                return;
              }

              grandChildIndex += 1;
              grandChildNumber.style.display = "";
              setNumberText(grandChildNumber, "1." + grandChildIndex);
            });
            return;
          }
          return;
        }

        const prefix = inPart ? topLevelIndex : 1;
        setNumberText(childNumber, prefix + "." + childIndex);
      });
    });
  }

  function run() {
    applyPageClasses();

    const scrollbox = document.querySelector("#mdbook-sidebar .sidebar-scrollbox");
    if (!scrollbox) {
      return;
    }

    patchSidebar(scrollbox);
    applyGuideDates(scrollbox);

    const observer = new MutationObserver(function () {
      scheduleSidebarPatch(scrollbox);
    });

    observer.observe(scrollbox, {
      childList: true,
      subtree: true,
    });
  }

  document.addEventListener("DOMContentLoaded", run);
})();
