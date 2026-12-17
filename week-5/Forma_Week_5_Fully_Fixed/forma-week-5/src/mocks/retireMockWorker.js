export async function retireMockWorker(
  workers = window.navigator.serviceWorker,
  reload = () => window.location.reload(),
) {
  if (!workers) return false;
  const isMockWorker = (worker) =>
    worker && new URL(worker.scriptURL).pathname.endsWith('/mockServiceWorker.js');
  try {
    const registrations = await workers.getRegistrations();
    for (const registration of registrations) {
      if (
        [registration.active, registration.waiting, registration.installing].some(
          isMockWorker,
        )
      )
        await registration.unregister();
    }
    if (isMockWorker(workers.controller)) {
      reload();
      return true;
    }
  } catch (error) {
    console.warn('Could not retire the old development mock worker.', error);
  }
  return false;
}
