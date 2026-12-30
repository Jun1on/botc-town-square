// Serialize writes so a slow first pick cannot overwrite a completed selection.
// Each write contains the entire draft, so only the newest waiting edit matters.
export function createDraftQueue() {
  type Save = () => Promise<void>;
  let waiting: Save | null = null;
  let busy = false;

  return {
    async push(save: Save) {
      waiting = save;
      if (busy) return;
      busy = true;
      try {
        while (waiting) {
          const next: Save = waiting;
          waiting = null;
          await next();
        }
      } finally {
        busy = false;
      }
    },
    clear() {
      waiting = null;
    },
  };
}
