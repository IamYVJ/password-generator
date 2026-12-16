(() => {
  "use strict";

  const CHARSETS = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+{}[]:;<>,.?/~-=|"
  };

  const SIMILAR_CHARACTERS = new Set(["O", "0", "o", "I", "l", "1", "|"]);
  const THEME_STORAGE_KEY = "password-generator-theme";

  const elements = {
    form: document.getElementById("password-form"),
    passwordOutput: document.getElementById("password-output"),
    generateButton: document.getElementById("generate-button"),
    copyButton: document.getElementById("copy-button"),
    passwordLength: document.getElementById("password-length"),
    lengthValue: document.getElementById("length-value"),
    includeUppercase: document.getElementById("include-uppercase"),
    includeLowercase: document.getElementById("include-lowercase"),
    includeNumbers: document.getElementById("include-numbers"),
    includeSymbols: document.getElementById("include-symbols"),
    excludeSimilar: document.getElementById("exclude-similar"),
    extraCharacters: document.getElementById("extra-characters"),
    statusMessage: document.getElementById("status-message"),
    validationMessage: document.getElementById("validation-message"),
    strengthText: document.getElementById("strength-text"),
    strengthMeterFill: document.getElementById("strength-meter-fill"),
    themeToggle: document.getElementById("theme-toggle"),
    themeToggleText: document.getElementById("theme-toggle-text"),
    themeIcon: document.getElementById("theme-icon")
  };

  const state = {
    statusTimer: null,
    copyButtonTimer: null
  };

  const prefersDarkScheme = window.matchMedia("(prefers-color-scheme: dark)");

  function safeGetStoredTheme() {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function safeSetStoredTheme(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      return;
    }
  }

  function hasStoredTheme() {
    const storedTheme = safeGetStoredTheme();
    return storedTheme === "light" || storedTheme === "dark";
  }

  function getSystemTheme() {
    return prefersDarkScheme.matches ? "dark" : "light";
  }

  function getInitialTheme() {
    const storedTheme = safeGetStoredTheme();
    return storedTheme === "light" || storedTheme === "dark" ? storedTheme : getSystemTheme();
  }

  function applyTheme(theme, persist = false) {
    document.documentElement.setAttribute("data-theme", theme);

    const isDark = theme === "dark";
    elements.themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light mode" : "Switch to dark mode"
    );
    elements.themeToggleText.textContent = isDark ? "Light mode" : "Dark mode";
    elements.themeIcon.textContent = isDark ? "☀" : "☾";

    if (persist) {
      safeSetStoredTheme(theme);
    }
  }

  function handleThemeToggle() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || getSystemTheme();
    applyTheme(currentTheme === "dark" ? "light" : "dark", true);
  }

  function subscribeToSystemThemeChanges() {
    const onThemeChange = (event) => {
      if (!hasStoredTheme()) {
        applyTheme(event.matches ? "dark" : "light");
      }
    };

    if (typeof prefersDarkScheme.addEventListener === "function") {
      prefersDarkScheme.addEventListener("change", onThemeChange);
    } else if (typeof prefersDarkScheme.addListener === "function") {
      prefersDarkScheme.addListener(onThemeChange);
    }
  }

  function updateLengthValue() {
    const value = elements.passwordLength.value;
    elements.lengthValue.textContent = value;
  }

  function uniqueCharacters(value) {
    return Array.from(new Set(Array.from(value))).join("");
  }

  function normalizeExtraCharacters(value) {
    return uniqueCharacters(
      Array.from((value || "").normalize("NFKC"))
        .filter((character) => !/\s/.test(character))
        .join("")
    );
  }

  function filterCharacters(characters, excludeSimilar) {
    const filtered = Array.from(characters).filter((character) => {
      return !excludeSimilar || !SIMILAR_CHARACTERS.has(character);
    });

    return uniqueCharacters(filtered.join(""));
  }

  function getOptions() {
    return {
      length: Number(elements.passwordLength.value),
      includeUppercase: elements.includeUppercase.checked,
      includeLowercase: elements.includeLowercase.checked,
      includeNumbers: elements.includeNumbers.checked,
      includeSymbols: elements.includeSymbols.checked,
      excludeSimilar: elements.excludeSimilar.checked,
      extraCharacters: elements.extraCharacters.value
    };
  }

  function getSelectedSets(options) {
    const requiredSets = [];

    if (options.includeUppercase) {
      requiredSets.push(filterCharacters(CHARSETS.uppercase, options.excludeSimilar));
    }

    if (options.includeLowercase) {
      requiredSets.push(filterCharacters(CHARSETS.lowercase, options.excludeSimilar));
    }

    if (options.includeNumbers) {
      requiredSets.push(filterCharacters(CHARSETS.numbers, options.excludeSimilar));
    }

    if (options.includeSymbols) {
      requiredSets.push(filterCharacters(CHARSETS.symbols, options.excludeSimilar));
    }

    const extraCharacters = filterCharacters(
      normalizeExtraCharacters(options.extraCharacters),
      options.excludeSimilar
    );

    const pool = uniqueCharacters(requiredSets.join("") + extraCharacters);

    return {
      requiredSets,
      extraCharacters,
      pool
    };
  }

  function validateOptions(options, selection) {
    const invalidCharacterTypeFields = [
      elements.includeUppercase,
      elements.includeLowercase,
      elements.includeNumbers,
      elements.includeSymbols
    ];

    if (!hasSecureRandom()) {
      return {
        message: "This browser cannot generate secure random numbers, so no password was created. Please use an up-to-date browser.",
        invalidFields: [],
        focusElement: null
      };
    }

    // Custom characters alone are a valid pool; only an empty pool is an error.
    if (!selection.pool) {
      const hasTypedCharacters = normalizeExtraCharacters(options.extraCharacters).length > 0;

      return {
        message: hasTypedCharacters
          ? "All of your custom characters are excluded as similar-looking. Add other characters, select a character type, or turn off the exclusion."
          : "Select at least one character type or enter custom characters before generating a password.",
        invalidFields: [...invalidCharacterTypeFields, elements.extraCharacters],
        focusElement: hasTypedCharacters ? elements.extraCharacters : elements.includeUppercase
      };
    }

    if (options.length < selection.requiredSets.length) {
      return {
        message: `Increase the password length to at least ${selection.requiredSets.length} to include each selected character type.`,
        invalidFields: [elements.passwordLength],
        focusElement: elements.passwordLength
      };
    }

    return null;
  }

  function clearFieldValidation() {
    [
      elements.passwordLength,
      elements.includeUppercase,
      elements.includeLowercase,
      elements.includeNumbers,
      elements.includeSymbols,
      elements.extraCharacters
    ].forEach((field) => field.removeAttribute("aria-invalid"));
  }

  function clearValidationMessage() {
    clearFieldValidation();
    elements.validationMessage.textContent = "";
  }

  function showValidationMessage(details) {
    clearFieldValidation();

    details.invalidFields.forEach((field) => {
      field.setAttribute("aria-invalid", "true");
    });

    elements.validationMessage.textContent = details.message;

    if (details.focusElement) {
      details.focusElement.focus();
    }
  }

  function clearStatusMessage() {
    if (state.statusTimer) {
      window.clearTimeout(state.statusTimer);
      state.statusTimer = null;
    }

    elements.statusMessage.textContent = "";
  }

  function showStatusMessage(message) {
    clearStatusMessage();
    elements.statusMessage.textContent = message;

    state.statusTimer = window.setTimeout(() => {
      elements.statusMessage.textContent = "";
    }, 2400);
  }

  function getRandomInt(max) {
    if (max <= 0) {
      return 0;
    }

    // Never fall back to Math.random(): it is not suitable for passwords.
    if (!hasSecureRandom()) {
      throw new Error("Secure random number generation is unavailable.");
    }

    const randomValues = new Uint32Array(1);
    const maxUint32 = 0x100000000;
    const limit = Math.floor(maxUint32 / max) * max;
    let randomNumber;

    // Rejection sampling avoids modulo bias.
    do {
      window.crypto.getRandomValues(randomValues);
      randomNumber = randomValues[0];
    } while (randomNumber >= limit);

    return randomNumber % max;
  }

  function hasSecureRandom() {
    return Boolean(window.crypto && typeof window.crypto.getRandomValues === "function");
  }

  function pickRandomCharacter(characters) {
    // Index by code point, not UTF-16 unit, so emoji and other astral
    // characters are never split into lone surrogates.
    const codePoints = Array.from(characters);
    return codePoints[getRandomInt(codePoints.length)];
  }

  function shuffleCharacters(characters) {
    const shuffled = [...characters];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = getRandomInt(index + 1);
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled;
  }

  function generatePassword(options, selection) {
    const passwordCharacters = selection.requiredSets.map((set) => pickRandomCharacter(set));

    while (passwordCharacters.length < options.length) {
      passwordCharacters.push(pickRandomCharacter(selection.pool));
    }

    return shuffleCharacters(passwordCharacters).join("");
  }

  // Strength levels by estimated entropy in bits (length x log2(pool size)).
  const STRENGTH_LEVELS = [
    { minBits: 0, label: "very weak", tone: "very-weak", advice: "Increase the length or add more character types." },
    { minBits: 45, label: "fair", tone: "fair", advice: "A longer password or more character types would improve it." },
    { minBits: 60, label: "good", tone: "good", advice: "A solid baseline for many uses." },
    { minBits: 80, label: "strong", tone: "strong", advice: "Hard to brute-force with current hardware." },
    { minBits: 100, label: "very strong", tone: "very-strong", advice: "Far beyond practical brute-force attacks." }
  ];

  function estimateStrength(options, selection) {
    const poolSize = Array.from(selection.pool).length;

    if (poolSize === 0) {
      return {
        description: "Select a character type or enter custom characters to estimate strength.",
        tone: "empty"
      };
    }

    const bits = options.length * Math.log2(poolSize);
    let level = STRENGTH_LEVELS[0];

    STRENGTH_LEVELS.forEach((candidate) => {
      if (bits >= candidate.minBits) {
        level = candidate;
      }
    });

    return {
      description: `Estimated strength: ${level.label} (about ${Math.round(bits)} bits of entropy). ${level.advice}`,
      tone: level.tone
    };
  }

  function updateStrengthUI() {
    const options = getOptions();
    const strength = estimateStrength(options, getSelectedSets(options));

    elements.strengthMeterFill.dataset.strength = strength.tone;
    elements.strengthText.textContent = strength.description;
  }

  function selectPasswordOutput() {
    if (!elements.passwordOutput.value) {
      return;
    }

    elements.passwordOutput.focus();
    elements.passwordOutput.select();
    elements.passwordOutput.setSelectionRange(0, elements.passwordOutput.value.length);
  }

  function fallbackCopy() {
    const previouslyFocused = document.activeElement;

    try {
      selectPasswordOutput();
      const copied = document.execCommand("copy");

      // Return focus to where it was (usually the copy button) on success.
      if (copied && previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }

      return copied;
    } catch {
      return false;
    }
  }

  async function copyPassword() {
    const password = elements.passwordOutput.value;

    clearValidationMessage();

    if (!password) {
      showValidationMessage({
        message: "Generate a password before copying it.",
        invalidFields: [],
        focusElement: elements.generateButton
      });
      return;
    }

    let copied = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(password);
        copied = true;
      } else {
        copied = fallbackCopy();
      }
    } catch {
      copied = fallbackCopy();
    }

    if (copied) {
      const originalLabel = "Copy";

      showStatusMessage("Password copied to your clipboard.");
      elements.copyButton.textContent = "Copied!";

      if (state.copyButtonTimer) {
        window.clearTimeout(state.copyButtonTimer);
      }

      state.copyButtonTimer = window.setTimeout(() => {
        elements.copyButton.textContent = originalLabel;
      }, 1600);

      return;
    }

    selectPasswordOutput();
    showStatusMessage("Copy failed. The password has been selected so you can copy it manually.");
  }

  // Regenerates the password from the current settings. Settings changes
  // regenerate silently so the shown password always matches the settings.
  function regeneratePassword({ announce }) {
    clearValidationMessage();

    const options = getOptions();
    const selection = getSelectedSets(options);
    const validation = validateOptions(options, selection);

    updateStrengthUI();

    if (validation) {
      // Clear the old password so a value that no longer matches the
      // settings cannot be copied by mistake.
      elements.passwordOutput.value = "";
      showValidationMessage(announce ? validation : { ...validation, focusElement: null });
      return;
    }

    elements.passwordOutput.value = generatePassword(options, selection);

    if (announce) {
      showStatusMessage("New password generated locally in your browser.");
    }
  }

  function handleGenerate(event) {
    if (event) {
      event.preventDefault();
    }

    regeneratePassword({ announce: true });
  }

  function handleSettingsChange() {
    regeneratePassword({ announce: false });
  }

  function showVisitorCount() {
    const box = document.querySelector(".visitor-counter");
    const out = document.getElementById("visitor-count");
    const pixel = document.querySelector("img[data-goatcounter]");
    if (!box || !out || !pixel) return;

    // Host and path both come from the beacon pixel, so they live in one place.
    const endpoint = pixel.dataset.goatcounter;
    let path;
    try {
      // Query exactly the path the pixel records (the canonical path,
      // "/password-generator/"), never location.pathname: a visit to
      // /password-generator/index.html is still filed under the canonical path.
      path = new URL(pixel.src).searchParams.get("p");
    } catch {
      return;
    }
    if (!endpoint || !path) return;

    // Per-path, NOT /counter/TOTAL.json, which sums every site on this
    // GoatCounter account and would report other projects' traffic as this one's.
    //
    // ?start= is a fixed date before this page's first pageview, so the count
    // stays all-time; it only gives the response its own cache key, sidestepping
    // a "no data" 404 that GoatCounter may have cached before the first visit.
    // Never use a rolling period like `week` or `year`.
    const START = "2026-01-01";

    fetch(`${endpoint.replace(/\/count$/, "")}/counter/${encodeURIComponent(path)}.json?start=${START}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("bad status"))))
      .then((data) => {
        // `count` arrives pre-formatted with thousands separators; render as-is.
        if (data && data.count != null) {
          out.textContent = String(data.count);
          box.hidden = false;
        }
      })
      .catch(() => {
        // Purely decorative: stay hidden when blocked, offline or unavailable.
      });
  }

  function init() {
    applyTheme(getInitialTheme());
    subscribeToSystemThemeChanges();
    updateLengthValue();
    handleSettingsChange();
    showVisitorCount();

    elements.themeToggle.addEventListener("click", handleThemeToggle);
    elements.form.addEventListener("submit", handleGenerate);
    elements.copyButton.addEventListener("click", copyPassword);
    elements.passwordLength.addEventListener("input", () => {
      updateLengthValue();
      handleSettingsChange();
    });

    [
      elements.includeUppercase,
      elements.includeLowercase,
      elements.includeNumbers,
      elements.includeSymbols,
      elements.excludeSimilar
    ].forEach((input) => {
      input.addEventListener("change", handleSettingsChange);
    });

    elements.extraCharacters.addEventListener("input", handleSettingsChange);

    elements.passwordOutput.addEventListener("focus", selectPasswordOutput);
    elements.passwordOutput.addEventListener("click", selectPasswordOutput);
  }

  init();
})();
