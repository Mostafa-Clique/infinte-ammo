// "Install as an app": Android/desktop Chrome hand us a prompt; iPhone needs Share > Add to Home Screen.
interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }

let deferred: InstallPrompt | null = null;

export function installWatch(): void {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallPrompt; });
  window.addEventListener('appinstalled', () => { deferred = null; });
}

/** Already running as an installed app. */
export function isInstalled(): boolean {
  return window.matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

/** The game is the top page on its own site (installing makes sense). */
export function canOfferInstall(): boolean { return window.top === window && !isInstalled(); }

export function hasPrompt(): boolean { return !!deferred; }

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const d = deferred; deferred = null;
  await d.prompt();
  return (await d.userChoice).outcome === 'accepted';
}

export function isIOS(): boolean { return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
