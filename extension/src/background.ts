/// <reference types="chrome" />

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    console.log("[DataDefender] Extensão instalada.");
  } else if (details.reason === "update") {
    console.log(
      `[DataDefender] Atualizada para ${chrome.runtime.getManifest().version}.`
    );
  }
});

chrome.action.onClicked.addListener(() => {
  // Popup is wired via manifest action.default_popup, so this fires only when popup is suppressed.
  // Reserved for future toolbar fallback behavior.
});

export {};
