import { createContext, lazy, type ReactElement, StrictMode, Suspense, useContext } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import ReactConfirmPopup, { ConfirmHost, confirm } from "../src";
import { place } from "../src/position";

const dialog = page.getByRole("alertdialog");
const button = (name: string) => dialog.getByRole("button", { name });
const trigger = <button type="button">Open</button>;
const open = () => page.getByRole("button", { name: "Open" }).click();
const gone = () => expect.element(dialog).not.toBeInTheDocument();
const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();

afterEach(async () => {
  // Fail loudly if a test leaves a popup behind.
  await vi.waitFor(() => expect(document.querySelector("dialog.rcp")).toBeNull());
});

test("confirm() resolves to true, false, and accepts a string", async () => {
  const yes = confirm("Really?");
  await expect.element(dialog.getByText("Really?")).toBeVisible();
  await button("Confirm").click();
  expect(await yes).toBe(true);
  await gone();
  const no = confirm();
  await button("Cancel").click();
  expect(await no).toBe(false);
});

test("several confirm() calls wait for each other", async () => {
  const first = confirm("First");
  const second = confirm("Second");
  await expect.element(dialog.getByText("First")).toBeVisible();
  await expect.element(page.getByText("Second")).not.toBeInTheDocument();
  await button("Confirm").click();
  expect(await first).toBe(true);
  await expect.element(dialog.getByText("Second")).toBeVisible();
  await button("Cancel").click();
  expect(await second).toBe(false);
});

test("ConfirmHost gives defaults and React context, also in StrictMode", async () => {
  const Name = createContext("none");
  const Hello = () => <>Hello {useContext(Name)}</>;
  await render(
    <StrictMode>
      <Name.Provider value="Ada">
        <ConfirmHost theme="terminal" confirmText="Yes" />
        <ReactConfirmPopup trigger={trigger} confirmText={undefined} />
      </Name.Provider>
    </StrictMode>,
  );
  const answer = confirm({ title: <Hello /> });
  await expect.element(dialog.getByText("Hello Ada")).toBeVisible();
  await expect.element(dialog).toHaveAttribute("data-theme", "terminal");
  await button("Yes").click();
  expect(await answer).toBe(true);
  await gone();
  await open();
  await button("Yes").click();
});

test("a pending confirm() survives its host unmounting", async () => {
  const screen = await render(<ConfirmHost theme="glass" />);
  const answer = confirm("Still here?");
  await expect.element(dialog).toHaveAttribute("data-theme", "glass");
  await screen.unmount();
  await expect.element(dialog).toHaveAttribute("data-theme", "clean");
  await button("Confirm").click();
  expect(await answer).toBe(true);
});

test("the trigger's own onClick runs and can prevent opening", async () => {
  const own = vi.fn((event) => event.preventDefault());
  await render(
    <ReactConfirmPopup
      trigger={
        <button type="button" onClick={own}>
          Open
        </button>
      }
    />,
  );
  await open();
  expect(own).toHaveBeenCalledTimes(1);
  await gone();
});

test("elements that arrive lazily from a server component", async () => {
  const fromServer = (element: ReactElement) =>
    lazy(() => Promise.resolve({ default: element as never })) as unknown as ReactElement;
  const onConfirm = vi.fn();
  await render(
    <Suspense>
      <ReactConfirmPopup
        trigger={fromServer(trigger)}
        confirmText={fromServer(<button type="button">Go</button>)}
        onConfirm={onConfirm}
      />
    </Suspense>,
  );
  await open();
  await button("Go").click();
  await gone();
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test("clicks inside the popup do not reach the trigger's parents", async () => {
  const row = vi.fn();
  await render(
    // biome-ignore lint/a11y: a clickable row
    <div onClick={row}>
      <ReactConfirmPopup trigger={trigger} />
    </div>,
  );
  await open();
  expect(row).toHaveBeenCalledTimes(1);
  await button("Confirm").click();
  expect(row).toHaveBeenCalledTimes(1);
});

test("Escape and backdrop clicks cancel, and focus returns to the trigger", async () => {
  const onCancel = vi.fn();
  await render(<ReactConfirmPopup trigger={trigger} onCancel={onCancel} />);
  await open();
  await expect.element(button("Confirm")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await gone();
  expect(onCancel).toHaveBeenCalledTimes(1);
  await expect.element(page.getByRole("button", { name: "Open" })).toHaveFocus();
  await open();
  await userEvent.click(document.querySelector("dialog.rcp")!, { position: { x: -40, y: -40 }, force: true });
  await gone();
  expect(onCancel).toHaveBeenCalledTimes(2);
});

test("dismissible={false} ignores Escape, even when repeated", async () => {
  const answer = confirm({ dismissible: false });
  await expect.element(dialog).toBeVisible();
  for (let i = 0; i < 4; i++) await userEvent.keyboard("{Escape}");
  await expect.element(dialog).toBeVisible();
  await button("Cancel").click();
  expect(await answer).toBe(false);
});

test("danger focuses Cancel first", async () => {
  const answer = confirm({ tone: "danger" });
  await expect.element(button("Cancel")).toHaveFocus();
  await userEvent.keyboard("{Enter}");
  expect(await answer).toBe(false);
});

test("the page cannot scroll while a popup is open", async () => {
  await render(<div style={{ height: 3000 }} />);
  const overflow = () => getComputedStyle(document.documentElement).overflowY;
  const answer = confirm();
  await expect.element(dialog).toBeVisible();
  expect(overflow()).toBe("hidden");
  await button("Confirm").click();
  await answer;
  expect(overflow()).not.toBe("hidden");
});

test("async onConfirm: loading, error, retry, success", async () => {
  let settle: { resolve: () => void; reject: (error: Error) => void };
  const onConfirm = vi.fn(
    () => new Promise<void>((resolve, reject) => (settle = { resolve: () => resolve(), reject })),
  );
  const answer = confirm({ onConfirm });
  await button("Confirm").click();
  await expect.element(button("Confirm")).toBeDisabled();
  for (let i = 0; i < 3; i++) await userEvent.keyboard("{Escape}");
  await expect.element(dialog).toBeVisible();
  settle!.reject(new Error("Server is down"));
  await expect.element(dialog.getByRole("alert")).toHaveTextContent("Server is down");
  await button("Confirm").click();
  settle!.resolve();
  expect(await answer).toBe(true);
  expect(onConfirm).toHaveBeenCalledTimes(2);
});

test("type to confirm unlocks on the exact word, and Enter confirms", async () => {
  const answer = confirm({ typeToConfirm: "DELETE" });
  const input = dialog.getByRole("textbox", { name: "Type DELETE to confirm" });
  await expect.element(input).toHaveFocus();
  await expect.element(button("Confirm")).toBeDisabled();
  await userEvent.keyboard("delete{Enter}");
  await expect.element(button("Confirm")).toBeDisabled();
  await input.fill("DELETE");
  await expect.element(button("Confirm")).toBeEnabled();
  await userEvent.keyboard("{Enter}");
  expect(await answer).toBe(true);
});

test("hold to confirm with the pointer", async () => {
  const onConfirm = vi.fn();
  const answer = confirm({ holdToConfirm: 300, onConfirm });
  await button("Confirm").click();
  await expect.element(dialog.getByText("Keep holding to confirm")).toBeVisible();
  expect(onConfirm).not.toHaveBeenCalled();
  await button("Confirm").click({ delay: 600 });
  expect(await answer).toBe(true);
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

test("hold to confirm with the keyboard", async () => {
  for (const key of ["Enter", " "]) {
    const answer = confirm({ holdToConfirm: 200 });
    await expect.element(button("Confirm")).toHaveFocus();
    await userEvent.keyboard(`{${key}}`);
    await expect.element(dialog.getByText("Keep holding to confirm")).toBeVisible();
    await userEvent.keyboard(`{${key}>}`);
    expect(await answer).toBe(true);
    await userEvent.keyboard(`{/${key}}`);
    await gone();
  }
});

test("hold to confirm takes two plain clicks from a screen reader", async () => {
  const answer = confirm({ holdToConfirm: 5000 });
  const element = button("Confirm");
  await expect.element(element).toBeVisible();
  (element.element() as HTMLElement).click();
  await expect.element(dialog.getByText("Press again to confirm")).toBeVisible();
  (element.element() as HTMLElement).click();
  expect(await answer).toBe(true);
});

test("popover sits by its trigger, flips, and becomes a sheet on phones", async () => {
  const at = (top: number) => (
    <div style={{ position: "fixed", top, left: 300 }}>
      <ReactConfirmPopup trigger={trigger} mode="popover" />
    </div>
  );
  const screen = await render(at(100));
  await open();
  await vi.waitFor(() => expect(rect("dialog.rcp").top).toBeCloseTo(rect("[aria-haspopup]").bottom + 8, 0));
  await button("Cancel").click();
  await gone();
  await screen.rerender(at(640));
  await open();
  await vi.waitFor(() => expect(rect("dialog.rcp").bottom).toBeCloseTo(rect("[aria-haspopup]").top - 8, 0));
  await button("Cancel").click();
  await gone();
  await page.viewport(320, 600);
  await screen.rerender(at(100));
  document.querySelector<HTMLElement>("[aria-haspopup]")!.click();
  await vi.waitFor(() => expect(rect("dialog.rcp").bottom).toBeCloseTo(592, 0));
  expect(rect("dialog.rcp").width).toBeLessThanOrEqual(304);
  await button("Cancel").click();
  await gone();
  await page.viewport(900, 700);
});

test("place() keeps the popover inside the viewport", () => {
  const anchor = { left: 0, top: 10, width: 40, height: 20 };
  expect(place(anchor, 300, 100, 1000, 800)).toEqual({ x: 8, y: 38, side: "bottom" });
  expect(place({ ...anchor, left: 980, top: 770 }, 300, 100, 1000, 800)).toEqual({
    x: 692,
    y: 662,
    side: "top",
  });
});
