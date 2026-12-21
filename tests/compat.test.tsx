// The 1.x contract: every prop of 1.1.3 keeps working.
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import ReactConfirmPopup from "../src";

const open = () => page.getByRole("button", { name: "Open" }).click();
const dialog = page.getByRole("alertdialog");

test("only the trigger is needed, and 1.x default texts are kept", async () => {
  await render(<ReactConfirmPopup trigger={<button type="button">Open</button>} />);
  await expect.element(dialog).not.toBeInTheDocument();
  await open();
  await expect.element(dialog).toBeVisible();
  await expect.element(dialog.getByText("Are you sure?")).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect.element(dialog).not.toBeInTheDocument();
});

test("string and element content", async () => {
  await render(
    <ReactConfirmPopup
      trigger={<button type="button">Open</button>}
      title={<h2>Delete it?</h2>}
      text={<p>Gone forever</p>}
      confirmText="Yea! sure"
      cancelText="Nope!"
    />,
  );
  await open();
  await expect.element(dialog.getByRole("heading", { name: "Delete it?" })).toBeVisible();
  await expect.element(dialog.getByText("Gone forever")).toBeVisible();
  await expect.element(dialog.getByRole("button", { name: "Nope!" })).toBeVisible();
  await expect.element(dialog.getByRole("button", { name: "Yea! sure" })).toBeVisible();
});

test("custom button elements get the click handlers", async () => {
  const confirmed = vi.fn();
  const cancelled = vi.fn();
  await render(
    <ReactConfirmPopup
      trigger={<button type="button">Open</button>}
      confirmText={<button type="button">Do it</button>}
      cancelText={<a href="#no">Leave</a>}
      onConfirmClicked={confirmed}
      onCancelClicked={cancelled}
    />,
  );
  await open();
  await dialog.getByRole("button", { name: "Do it" }).click();
  await vi.waitFor(() => expect(confirmed).toHaveBeenCalledTimes(1));
  await expect.element(dialog).not.toBeInTheDocument();
  await open();
  await dialog.getByRole("link", { name: "Leave" }).click();
  expect(cancelled).toHaveBeenCalledTimes(1);
  expect(confirmed).toHaveBeenCalledTimes(1);
});

test("1.x handlers run after the popup has closed", async () => {
  let openDuringHandler: boolean | undefined;
  await render(
    <ReactConfirmPopup
      trigger={<button type="button">Open</button>}
      onConfirmClicked={() => {
        openDuringHandler = !!document.querySelector("dialog[open]");
        return new Promise(() => {});
      }}
    />,
  );
  await open();
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect.element(dialog).not.toBeInTheDocument();
  expect(openDuringHandler).toBe(false);
});
