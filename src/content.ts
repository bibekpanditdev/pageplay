import { APP_ID } from './config';
import { Session } from './core/session';
import { adapters, modes } from './registry';

// This file is injected again on every click of the icon. The second time, it stops the game.
const running = globalThis as unknown as Record<string, { session?: Session } | undefined>;

const active = running[APP_ID];
if (active) active.session?.stop();
else {
  const slot: { session?: Session } = (running[APP_ID] = {});
  void Session.start({
    modes,
    adapters,
    url: new URL(location.href),
    openSettings: () => void chrome.runtime.sendMessage('open-settings'),
    onStop: () => (running[APP_ID] = undefined),
  }).then((session) => (slot.session = session));
}
