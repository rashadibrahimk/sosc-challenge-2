(function () {
  "use strict";

  const AI_MAX_ENTRIES = 200;

  const ERROR_COPY = {
    INVALID_REPO_URL: {
      title: "That GitHub URL doesn’t look right",
      hint: "Use a URL like https://github.com/owner/repo.",
    },
    REPO_NOT_FOUND: {
      title: "Repository not found or private",
      hint: "Double-check the spelling and make sure the repository is public.",
    },
    GITHUB_RATE_LIMITED: {
      title: "GitHub rate limit reached",
      hint: "Wait a few minutes and try again.",
    },
    GITHUB_TIMEOUT: {
      title: "GitHub took too long to respond",
      hint: "Check your connection and try again in a moment.",
    },
    GITHUB_NETWORK_ERROR: {
      title: "Couldn’t reach GitHub",
      hint: "Check the server’s network connection and try again.",
    },
    GITHUB_FORBIDDEN: {
      title: "GitHub denied access",
      hint: "The repository may be private or restricted.",
    },
    GITHUB_API_ERROR: {
      title: "GitHub returned an error",
      hint: "Please try again in a moment.",
    },
    GITHUB_INVALID_RESPONSE: {
      title: "GitHub sent an unreadable response",
      hint: "Please try again in a moment.",
    },
  };

  const AI_ERROR_COPY = {
    AI_NOT_CONFIGURED:
      "The AI tour is not configured yet. Add AI_API_KEY to .env (see .env.example) and restart the app.",
    AI_RATE_LIMITED:
      "The AI service is rate-limiting requests. Please wait a moment and try again.",
    AI_TIMEOUT: "The AI service took too long to respond. Please try again.",
    AI_AUTH_ERROR:
      "The AI service rejected the configured API key. Check AI_API_KEY in .env.",
    AI_PAYMENT_REQUIRED:
      "The AI provider needs credits or payment for this request. Check your AI provider account.",
    AI_ACCESS_DENIED:
      "The AI service denied the request. Check your AI_API_KEY and AI_MODEL settings.",
    AI_NETWORK_ERROR:
      "Could not reach the AI service. Check AI_API_BASE_URL and try again.",
    AI_UPSTREAM_ERROR: "The AI service returned an error. Please try again later.",
    AI_INVALID_RESPONSE:
      "The AI service returned an incomplete or invalid tour. Please try again.",
  };

  const elements = {
    form: document.getElementById("repoForm"),
    input: document.getElementById("repoUrl"),
    exploreButton: document.getElementById("exploreButton"),
    sampleButtons: Array.from(document.querySelectorAll(".sample-button")),
    loadingIndicator: document.getElementById("loadingIndicator"),
    errorBanner: document.getElementById("errorBanner"),
    errorTitle: document.getElementById("errorTitle"),
    errorMessage: document.getElementById("errorMessage"),
    errorHint: document.getElementById("errorHint"),
    dismissError: document.getElementById("dismissError"),
    welcomePanel: document.getElementById("welcomePanel"),
    resultsSection: document.getElementById("resultsSection"),
    repoLink: document.getElementById("repoLink"),
    repoDescription: document.getElementById("repoDescription"),
    repoBranch: document.getElementById("repoBranch"),
    repoStars: document.getElementById("repoStars"),
    repoItemCount: document.getElementById("repoItemCount"),
    readmeFilename: document.getElementById("readmeFilename"),
    readmeEmpty: document.getElementById("readmeEmpty"),
    readmePreviewWrap: document.getElementById("readmePreviewWrap"),
    readmeText: document.getElementById("readmeText"),
    readmeToggle: document.getElementById("readmeToggle"),
    entriesGrid: document.getElementById("entriesGrid"),
    emptyEntries: document.getElementById("emptyEntries"),
    aiTourButton: document.getElementById("aiTourButton"),
    aiNote: document.getElementById("aiNote"),
    aiLoading: document.getElementById("aiLoading"),
    aiError: document.getElementById("aiError"),
    aiResult: document.getElementById("aiResult"),
    aiOverview: document.getElementById("aiOverview"),
    aiTourList: document.getElementById("aiTourList"),
    aiFirstAction: document.getElementById("aiFirstAction"),
  };

  let isLoading = false;
  let currentRepo = null;
  let currentEntries = [];
  let currentReadmeExcerpt = "";
  let aiEnabled = false;
  let aiConfigState = "loading";
  let isGeneratingTour = false;
  let aiAbortController = null;

  function nonEmptyString(value) {
    return typeof value === "string" && value.trim() ? value.trim() : "";
  }

  function getSafeHttpUrl(value) {
    const trimmed = nonEmptyString(value);
    if (!trimmed) {
      return null;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  function buildRepoFallbackUrl(repo) {
    const owner = nonEmptyString(repo.owner);
    const name = nonEmptyString(repo.name);
    if (!owner || !name) {
      return null;
    }
    return "https://github.com/" + encodeURIComponent(owner) + "/" + encodeURIComponent(name);
  }

  function buildEntryGitHubUrl(entry, repo) {
    const directUrl = getSafeHttpUrl(entry.html_url);
    if (directUrl) {
      return directUrl;
    }

    const repoBaseUrl = getSafeHttpUrl(repo.html_url) || buildRepoFallbackUrl(repo);
    if (!repoBaseUrl) {
      return null;
    }

    const branch = nonEmptyString(repo.default_branch);
    const itemPath = nonEmptyString(entry.path) || nonEmptyString(entry.name);
    if (!branch || !itemPath) {
      return repoBaseUrl;
    }

    const encodedPath = itemPath
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
    const view = entry.type === "dir" ? "tree" : "blob";
    return (
      repoBaseUrl.replace(/\/$/, "") +
      "/" +
      view +
      "/" +
      encodeURIComponent(branch) +
      "/" +
      encodedPath
    );
  }

  function setLoading(loading) {
    isLoading = loading;
    elements.loadingIndicator.hidden = !loading;
    elements.exploreButton.disabled = loading;
    elements.exploreButton.textContent = loading ? "Exploring…" : "Explore Repo";
    elements.sampleButtons.forEach(function (button) {
      button.disabled = loading;
    });
  }

  function hideError() {
    elements.errorBanner.hidden = true;
  }

  function showError(info) {
    elements.errorTitle.textContent = info.title;
    elements.errorMessage.textContent = info.message;

    if (info.hint) {
      elements.errorHint.textContent = info.hint;
      elements.errorHint.hidden = false;
    } else {
      elements.errorHint.textContent = "";
      elements.errorHint.hidden = true;
    }

    elements.errorBanner.hidden = false;
    elements.errorBanner.focus();
  }

  function buildErrorInfo(status, payload) {
    const backendError =
      payload && typeof payload === "object" && payload.error && typeof payload.error === "object"
        ? payload.error
        : null;
    const code = backendError && typeof backendError.code === "string" ? backendError.code : "";
    const copy = ERROR_COPY[code] || {
      title: status >= 500 ? "The server had trouble loading this repo" : "Something went wrong",
      hint: "Please try again in a moment.",
    };
    const message =
      backendError && typeof backendError.message === "string" && backendError.message.trim()
        ? backendError.message.trim()
        : "The server could not load this repository. Please try again.";

    return {
      title: copy.title,
      message: message,
      hint: copy.hint || "",
    };
  }

  function buildAiErrorInfo(status, payload) {
    const backendError =
      payload && typeof payload === "object" && payload.error && typeof payload.error === "object"
        ? payload.error
        : null;
    const code = backendError && typeof backendError.code === "string" ? backendError.code : "";
    const fallbackMessage =
      AI_ERROR_COPY[code] ||
      (status >= 500
        ? "The AI tour couldn’t be generated right now. Please try again."
        : "Something went wrong while generating the AI tour. Please try again.");
    const message =
      backendError && typeof backendError.message === "string" && backendError.message.trim()
        ? backendError.message.trim()
        : fallbackMessage;

    return {
      code: code,
      message: message,
    };
  }

  function clearAiOutput() {
    elements.aiError.hidden = true;
    elements.aiError.textContent = "";
    elements.aiResult.hidden = true;
    elements.aiOverview.textContent = "";
    elements.aiFirstAction.textContent = "";
    elements.aiTourList.replaceChildren();
  }

  function showAiError(message) {
    elements.aiError.textContent = message;
    elements.aiError.hidden = false;
  }

  function updateAiControls() {
    const hasRepo = Boolean(currentRepo);
    const hasEntries = currentEntries.length > 0;
    const canGenerate =
      aiConfigState === "ready" &&
      aiEnabled &&
      hasRepo &&
      hasEntries &&
      !isGeneratingTour;

    elements.aiTourButton.disabled = !canGenerate;
    elements.aiTourButton.setAttribute("aria-disabled", String(!canGenerate));
    elements.aiTourButton.textContent = isGeneratingTour
      ? "Generating…"
      : "Generate Beginner Tour (AI)";
    elements.aiLoading.hidden = !isGeneratingTour;

    if (isGeneratingTour) {
      elements.aiNote.textContent =
        "This usually takes a few seconds, but can take up to about 30 seconds.";
      return;
    }
    if (aiConfigState === "loading") {
      elements.aiNote.textContent = "Checking whether the AI tour is configured…";
      return;
    }
    if (aiConfigState === "error") {
      elements.aiNote.textContent =
        "Couldn’t check AI availability. Add AI_API_KEY to .env (see .env.example) to enable the tour.";
      return;
    }
    if (!aiEnabled) {
      elements.aiNote.textContent =
        "AI tour is disabled because AI_API_KEY is not configured. Add it to .env (see .env.example) and restart the app.";
      return;
    }
    if (!hasRepo) {
      elements.aiNote.textContent = "Explore a repository first, then generate a beginner tour.";
      return;
    }
    if (!hasEntries) {
      elements.aiNote.textContent =
        "This repository has no top-level items for the AI tour to choose from.";
      return;
    }
    if (currentEntries.length > AI_MAX_ENTRIES) {
      elements.aiNote.textContent =
        "Optional: uses the first " +
        AI_MAX_ENTRIES +
        " top-level items and a short README excerpt.";
      return;
    }
    elements.aiNote.textContent =
      "Optional: uses the top-level file list and short README excerpt.";
  }

  function cancelAiTourRequest() {
    if (aiAbortController) {
      const controller = aiAbortController;
      aiAbortController = null;
      controller.abort();
    }
    isGeneratingTour = false;
  }

  function resetAiStateForNewRepo() {
    cancelAiTourRequest();
    currentRepo = null;
    currentEntries = [];
    currentReadmeExcerpt = "";
    clearAiOutput();
    updateAiControls();
  }

  async function loadAiConfig() {
    try {
      const response = await fetch("/api/config", {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error("config request failed");
      }
      const payload = await response.json();
      aiEnabled = Boolean(payload && payload.ai_enabled === true);
      aiConfigState = "ready";
    } catch (error) {
      aiEnabled = false;
      aiConfigState = "error";
    }
    updateAiControls();
  }

  function isValidAiTourPayload(payload) {
    if (!payload || typeof payload !== "object") {
      return false;
    }
    if (typeof payload.overview !== "string" || !payload.overview.trim()) {
      return false;
    }
    if (typeof payload.first_action !== "string" || !payload.first_action.trim()) {
      return false;
    }
    if (!Array.isArray(payload.tour) || payload.tour.length === 0 || payload.tour.length > 3) {
      return false;
    }
    return payload.tour.every(function (item) {
      return (
        item &&
        typeof item === "object" &&
        typeof item.name === "string" &&
        item.name.trim() !== "" &&
        typeof item.reason === "string" &&
        item.reason.trim() !== ""
      );
    });
  }

  function renderAiTour(tour) {
    elements.aiOverview.textContent = tour.overview;
    elements.aiFirstAction.textContent = tour.first_action;
    elements.aiTourList.replaceChildren();

    const typeByName = {};
    currentEntries.forEach(function (entry) {
      const key = entry.name.toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(typeByName, key)) {
        typeByName[key] = entry.type;
      }
    });

    tour.tour.forEach(function (item, index) {
      const listItem = document.createElement("li");
      listItem.className = "ai-tour-item";

      const rank = document.createElement("span");
      rank.className = "ai-tour-rank";
      rank.setAttribute("aria-hidden", "true");
      rank.textContent = String(index + 1);
      listItem.appendChild(rank);

      const body = document.createElement("div");
      body.className = "ai-tour-body";

      const header = document.createElement("div");
      header.className = "ai-tour-header";

      const name = document.createElement("span");
      name.className = "ai-tour-name";
      name.textContent = item.name;
      header.appendChild(name);

      const entryType = typeByName[String(item.name).toLowerCase()];
      if (entryType) {
        const typeBadge = document.createElement("span");
        typeBadge.className = "badge kind-badge";
        typeBadge.textContent = getKindLabel(entryType);
        header.appendChild(typeBadge);
      }

      const reason = document.createElement("p");
      reason.className = "ai-tour-reason";
      reason.textContent = item.reason;

      body.appendChild(header);
      body.appendChild(reason);
      listItem.appendChild(body);
      elements.aiTourList.appendChild(listItem);
    });

    elements.aiError.hidden = true;
    elements.aiError.textContent = "";
    elements.aiResult.hidden = false;
  }

  async function generateAiTour() {
    if (
      isGeneratingTour ||
      !currentRepo ||
      currentEntries.length === 0 ||
      aiConfigState !== "ready" ||
      !aiEnabled
    ) {
      return;
    }

    clearAiOutput();
    isGeneratingTour = true;
    updateAiControls();

    const controller = new AbortController();
    aiAbortController = controller;

    const owner = nonEmptyString(currentRepo.owner);
    const name = nonEmptyString(currentRepo.name);
    const fullName =
      nonEmptyString(currentRepo.full_name) ||
      (owner && name ? owner + "/" + name : "");

    try {
      const response = await fetch("/api/tour", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          entries: currentEntries.slice(0, AI_MAX_ENTRIES).map(function (entry) {
            return { name: entry.name, type: entry.type };
          }),
          readme_excerpt: currentReadmeExcerpt,
        }),
        signal: controller.signal,
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (error) {
        payload = null;
      }

      if (aiAbortController !== controller) {
        return;
      }

      if (!response.ok) {
        const errorInfo = buildAiErrorInfo(response.status, payload);
        if (errorInfo.code === "AI_NOT_CONFIGURED") {
          aiEnabled = false;
          aiConfigState = "ready";
        }
        showAiError(errorInfo.message);
        return;
      }

      if (!isValidAiTourPayload(payload)) {
        showAiError(
          "The AI service returned an incomplete or invalid tour. Please try again."
        );
        return;
      }

      renderAiTour(payload);
    } catch (error) {
      if (error && error.name === "AbortError") {
        return;
      }
      if (aiAbortController === controller) {
        showAiError(
          "Couldn’t reach the app to generate the AI tour. Make sure the Flask app is running and try again."
        );
      }
    } finally {
      if (aiAbortController === controller) {
        aiAbortController = null;
        isGeneratingTour = false;
        updateAiControls();
      }
    }
  }

  function getKindLabel(type) {
    switch (type) {
      case "dir":
        return "Folder";
      case "file":
        return "File";
      case "symlink":
        return "Link";
      case "submodule":
        return "Submodule";
      default:
        return "Item";
    }
  }

  function getEntryIcon(type) {
    if (type === "dir") {
      return "📁";
    }
    if (type === "submodule") {
      return "📦";
    }
    if (type === "symlink") {
      return "🔗";
    }
    return "📄";
  }

  function lookupEntryInfo(entry) {
    const dictionary = window.RepoFileDictionary;
    if (dictionary && typeof dictionary.lookup === "function") {
      try {
        const result = dictionary.lookup(entry.name, entry.type);
        if (result && typeof result.explanation === "string") {
          return {
            explanation: result.explanation,
            startHere: Boolean(result.startHere),
          };
        }
      } catch (error) {
        // Fall through to the generic explanation below.
      }
    }
    return {
      explanation:
        "No explanation is available for this item yet. Open it on GitHub to take a look.",
      startHere: false,
    };
  }

  function renderRepoSummary(repo, entries) {
    const repoUrl = getSafeHttpUrl(repo.html_url) || buildRepoFallbackUrl(repo);
    const owner = nonEmptyString(repo.owner);
    const name = nonEmptyString(repo.name);
    const displayName =
      nonEmptyString(repo.full_name) ||
      (owner && name ? owner + "/" + name : name) ||
      "Unknown repository";

    elements.repoLink.textContent = displayName;
    elements.repoLink.setAttribute(
      "aria-label",
      "Open " + displayName + " on GitHub (opens in a new tab)"
    );
    elements.repoLink.title = "Open " + displayName + " on GitHub (opens in a new tab)";

    if (repoUrl) {
      elements.repoLink.href = repoUrl;
      elements.repoLink.removeAttribute("aria-disabled");
      elements.repoLink.removeAttribute("tabindex");
    } else {
      elements.repoLink.removeAttribute("href");
      elements.repoLink.setAttribute("aria-disabled", "true");
      elements.repoLink.tabIndex = -1;
    }

    const description = nonEmptyString(repo.description);
    elements.repoDescription.textContent = description || "No description provided.";
    elements.repoDescription.classList.toggle("is-muted", !description);

    elements.repoBranch.textContent = nonEmptyString(repo.default_branch) || "Unknown";

    const starCount = Number(repo.stars);
    const safeStars = Number.isFinite(starCount) ? Math.max(0, Math.trunc(starCount)) : 0;
    elements.repoStars.textContent = safeStars.toLocaleString();

    elements.repoItemCount.textContent = entries.length.toLocaleString();
  }

  function renderReadme(payload) {
    const excerpt = nonEmptyString(payload.readme_excerpt);
    const filename = nonEmptyString(payload.readme_filename);

    elements.readmeToggle.hidden = true;
    elements.readmeToggle.setAttribute("aria-expanded", "false");
    elements.readmeToggle.textContent = "Show full preview";
    elements.readmePreviewWrap.classList.remove("is-collapsed");

    if (!excerpt) {
      elements.readmeText.textContent = "";
      elements.readmePreviewWrap.hidden = true;
      elements.readmeEmpty.hidden = false;
      elements.readmeFilename.hidden = true;
      elements.readmeFilename.textContent = "";
      return;
    }

    elements.readmeEmpty.hidden = true;
    elements.readmeText.textContent = excerpt;

    if (filename) {
      elements.readmeFilename.textContent = filename;
      elements.readmeFilename.hidden = false;
    } else {
      elements.readmeFilename.hidden = true;
      elements.readmeFilename.textContent = "";
    }

    elements.readmePreviewWrap.hidden = false;

    const needsToggle = excerpt.length > 280 || excerpt.split(/\r?\n/).length > 5;
    if (needsToggle) {
      elements.readmePreviewWrap.classList.add("is-collapsed");
      elements.readmeToggle.hidden = false;
    }
  }

  function createEntryCard(entry, info, repo, index) {
    const isDirectory = entry.type === "dir";
    const card = document.createElement("article");
    card.className = "entry-card";
    if (info.startHere) {
      card.classList.add("is-start-here");
    }

    const top = document.createElement("div");
    top.className = "entry-top";

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "entry-toggle";
    toggle.setAttribute("aria-expanded", "false");
    const detailsId = "entry-details-" + index;
    toggle.setAttribute("aria-controls", detailsId);

    const icon = document.createElement("span");
    icon.className = "entry-icon " + (isDirectory ? "is-folder" : "is-file");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = getEntryIcon(entry.type);
    toggle.appendChild(icon);

    const titleWrap = document.createElement("span");
    titleWrap.className = "entry-title-wrap";

    const name = document.createElement("span");
    name.className = "entry-name";
    name.textContent = entry.name;
    titleWrap.appendChild(name);

    const badges = document.createElement("span");
    badges.className = "entry-badges";

    const kindBadge = document.createElement("span");
    kindBadge.className = "badge kind-badge";
    kindBadge.textContent = getKindLabel(entry.type);
    badges.appendChild(kindBadge);

    if (info.startHere) {
      const startBadge = document.createElement("span");
      startBadge.className = "badge start-badge";
      startBadge.textContent = "Start here";
      badges.appendChild(startBadge);
    }

    titleWrap.appendChild(badges);
    toggle.appendChild(titleWrap);

    const chevron = document.createElement("span");
    chevron.className = "entry-chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.textContent = "▾";
    toggle.appendChild(chevron);

    top.appendChild(toggle);

    const openUrl = buildEntryGitHubUrl(entry, repo);
    if (openUrl) {
      const link = document.createElement("a");
      link.className = "entry-open-link";
      link.href = openUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open ↗";
      link.title = "Open " + entry.name + " on GitHub (opens in a new tab)";
      link.setAttribute(
        "aria-label",
        "Open " + entry.name + " on GitHub (opens in a new tab)"
      );
      top.appendChild(link);
    }

    card.appendChild(top);

    const details = document.createElement("div");
    details.className = "entry-details";
    details.id = detailsId;
    details.hidden = true;

    const explanation = document.createElement("p");
    explanation.className = "entry-explanation";
    explanation.textContent = info.explanation;
    details.appendChild(explanation);
    card.appendChild(details);

    toggle.addEventListener("click", function () {
      const willExpand = details.hidden;
      details.hidden = !willExpand;
      toggle.setAttribute("aria-expanded", String(willExpand));
      card.classList.toggle("is-expanded", willExpand);
    });

    return card;
  }

  function renderEntries(entries, repo) {
    elements.entriesGrid.replaceChildren();

    if (entries.length === 0) {
      elements.emptyEntries.hidden = false;
      return;
    }
    elements.emptyEntries.hidden = true;

    const decorated = entries.map(function (entry) {
      return { entry: entry, info: lookupEntryInfo(entry) };
    });

    decorated.sort(function (a, b) {
      if (a.info.startHere !== b.info.startHere) {
        return a.info.startHere ? -1 : 1;
      }
      const aIsDir = a.entry.type === "dir";
      const bIsDir = b.entry.type === "dir";
      if (aIsDir !== bIsDir) {
        return aIsDir ? -1 : 1;
      }
      return String(a.entry.name).localeCompare(String(b.entry.name), undefined, {
        sensitivity: "base",
      });
    });

    decorated.forEach(function (item, index) {
      elements.entriesGrid.appendChild(
        createEntryCard(item.entry, item.info, repo, index)
      );
    });
  }

  function renderRepository(payload) {
    const repo = payload.repo && typeof payload.repo === "object" ? payload.repo : {};
    const entries = Array.isArray(payload.entries)
      ? payload.entries.filter(function (item) {
          return (
            item &&
            typeof item === "object" &&
            typeof item.name === "string" &&
            item.name.trim() !== ""
          );
        })
      : [];

    currentRepo = repo;
    currentEntries = entries;
    currentReadmeExcerpt = nonEmptyString(payload.readme_excerpt);

    renderRepoSummary(repo, entries);
    renderReadme(payload);
    renderEntries(entries, repo);
    clearAiOutput();
    updateAiControls();
  }

  async function loadRepository(rawUrl) {
    if (isLoading) {
      return;
    }

    hideError();
    resetAiStateForNewRepo();

    const url = nonEmptyString(rawUrl);
    if (!url) {
      elements.resultsSection.hidden = true;
      elements.welcomePanel.hidden = true;
      showError({
        title: "Enter a repository URL",
        message: "Paste a public GitHub repository URL to explore it.",
        hint: "Example: https://github.com/owner/repo",
      });
      return;
    }

    elements.resultsSection.hidden = true;
    elements.welcomePanel.hidden = true;
    setLoading(true);

    try {
      const response = await fetch("/api/repo?url=" + encodeURIComponent(url), {
        headers: { Accept: "application/json" },
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch (error) {
        payload = null;
      }

      if (!response.ok) {
        showError(buildErrorInfo(response.status, payload));
        return;
      }

      if (
        !payload ||
        typeof payload !== "object" ||
        !payload.repo ||
        typeof payload.repo !== "object"
      ) {
        showError({
          title: "Unexpected response",
          message: "The server returned data in an unexpected format. Please try again.",
          hint: "",
        });
        return;
      }

      renderRepository(payload);
      elements.resultsSection.hidden = false;
    } catch (error) {
      showError({
        title: "Couldn’t reach the app",
        message:
          "The request to the local server failed. Make sure the Flask app is running and try again.",
        hint: "",
      });
    } finally {
      setLoading(false);
    }
  }

  elements.form.addEventListener("submit", function (event) {
    event.preventDefault();
    loadRepository(elements.input.value);
  });

  elements.sampleButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      if (isLoading) {
        return;
      }
      const sampleUrl = button.getAttribute("data-repo-url") || "";
      elements.input.value = sampleUrl;
      loadRepository(sampleUrl);
    });
  });

  elements.readmeToggle.addEventListener("click", function () {
    const isCollapsed = elements.readmePreviewWrap.classList.toggle("is-collapsed");
    const expanded = !isCollapsed;
    elements.readmeToggle.setAttribute("aria-expanded", String(expanded));
    elements.readmeToggle.textContent = expanded ? "Show less" : "Show full preview";
  });

  elements.dismissError.addEventListener("click", function () {
    hideError();
    if (elements.resultsSection.hidden && elements.loadingIndicator.hidden) {
      elements.welcomePanel.hidden = false;
    }
  });

  elements.aiTourButton.addEventListener("click", generateAiTour);

  updateAiControls();
  loadAiConfig();
})();
