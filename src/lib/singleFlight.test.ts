import { describe, expect, it, vi } from "vitest";
import { runSingleFlight } from "./singleFlight";

describe("runSingleFlight", () => {
  it("ignora um segundo salvamento enquanto o primeiro ainda está em andamento", async () => {
    const lock = { current: false };
    let releaseFirst!: () => void;
    const waiting = new Promise<void>((resolve) => { releaseFirst = resolve; });
    const firstOperation = vi.fn(async () => {
      await waiting;
      return "despesa-1";
    });
    const secondOperation = vi.fn(async () => "despesa-2");

    const first = runSingleFlight(lock, firstOperation);
    const second = runSingleFlight(lock, secondOperation);

    await expect(second).resolves.toBeUndefined();
    expect(firstOperation).toHaveBeenCalledTimes(1);
    expect(secondOperation).not.toHaveBeenCalled();
    expect(lock.current).toBe(true);

    releaseFirst();
    await expect(first).resolves.toBe("despesa-1");
    expect(lock.current).toBe(false);
  });

  it("libera uma nova tentativa depois de uma falha", async () => {
    const lock = { current: false };

    await expect(runSingleFlight(lock, async () => { throw new Error("falha"); })).rejects.toThrow("falha");
    expect(lock.current).toBe(false);
    await expect(runSingleFlight(lock, async () => "despesa-1")).resolves.toBe("despesa-1");
  });
});
