import { expect, it } from "vitest";
import { createDraftQueue } from "@/lib/draftQueue";

it("saves the latest complete pair after a slow first pick", async () => {
  const queue = createDraftQueue();
  const writes: string[][] = [];
  let release!: () => void;
  const first = queue.push(() => new Promise<void>((resolve) => {
    writes.push(["Sam"]);
    release = resolve;
  }));
  void queue.push(async () => { writes.push(["Sam", "William"]); });
  void queue.push(async () => { writes.push(["Sam", "Jonathan"]); });
  expect(writes).toEqual([["Sam"]]);
  release();
  await first;
  expect(writes).toEqual([["Sam"], ["Sam", "Jonathan"]]);
});

it("drops waiting edits when leaving the phase", async () => {
  const queue = createDraftQueue();
  const first = queue.push(async () => {});
  let sent = false;
  void queue.push(async () => { sent = true; });
  queue.clear();
  await first;
  expect(sent).toBe(false);
});
