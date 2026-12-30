import { APP_NAME } from './config';

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id === undefined) return;
  try {
    // Injecting again while the game runs stops it, so the icon works as a toggle.
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  } catch {
    // Browsers block extensions on their own pages and in the stores.
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({ tabId: tab.id, title: `${APP_NAME} cannot run on this page` });
  }
});

// Pages cannot open the settings themselves, so the game asks for it.
chrome.runtime.onMessage.addListener((message) => {
  if (message === 'open-settings') void chrome.runtime.openOptionsPage();
});
