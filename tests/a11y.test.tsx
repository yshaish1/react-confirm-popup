import axe from "axe-core";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { type ConfirmTheme, confirm } from "../src";

const themes: ConfirmTheme[] = ["clean", "glass", "brutalist", "terminal"];
const cases = themes.flatMap((theme) =>
  (["light", "dark"] as const).flatMap((colorScheme) =>
    (["default", "danger"] as const).map((tone) => ({ theme, colorScheme, tone })),
  ),
);

test.each(cases)("axe: $theme $colorScheme $tone", async (options) => {
  const answer = confirm({
    ...options,
    text: "This cannot be undone.",
    typeToConfirm: "X",
    onConfirm: () => {
      throw new Error("Failed");
    },
  });
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill("X");
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect.element(dialog.getByRole("alert")).toBeVisible();
  await Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {})));
  const { violations } = await axe.run(document.querySelector("dialog")!);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(await answer).toBe(false);
  await expect.element(dialog).not.toBeInTheDocument();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.failureSummary).join()}`)).toEqual([]);
});
