import { describe, expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import "~/index.css";
import { render } from "../../../test/render";
import { SidebarNavigationSettings } from "./SidebarNavigationSettings";

const STORAGE_KEY = "t3code.hiddenNavigationEntries";

let workflowsReachable = false;

vi.mock(import("../workflows/useWorkflowEnvironmentIds"), () => ({
  useWorkflowsReachable: () => workflowsReachable,
}));

function withCleanHiddenEntries(): Disposable {
  localStorage.removeItem(STORAGE_KEY);
  workflowsReachable = false;
  return {
    [Symbol.dispose]() {
      localStorage.removeItem(STORAGE_KEY);
      workflowsReachable = false;
    },
  };
}

describe("SidebarNavigationSettings", () => {
  it("toggles entries from the menu and resets hidden entries", async () => {
    using _cleanup = withCleanHiddenEntries();
    await page.viewport(900, 600);
    await using screen = await render(<SidebarNavigationSettings />);

    const trigger = screen.getByRole("button", { name: "Navigation entries: 3 of 3 on" });
    await expect.element(trigger).toBeVisible();
    await userEvent.click(trigger);

    const issuesItem = page.getByRole("menuitemcheckbox", { name: "Issues" });
    await expect.element(issuesItem).toHaveAttribute("aria-checked", "true");
    await userEvent.click(issuesItem);
    await expect.element(issuesItem).toHaveAttribute("aria-checked", "false");

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 2 of 3 on" }))
      .toBeVisible();

    await userEvent.keyboard("{Escape}");
    const resetButton = screen.getByRole("button", { name: "Show all navigation entries" });
    await expect.element(resetButton).toBeVisible();
    await userEvent.click(resetButton);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 3 of 3 on" }))
      .toBeVisible();
    await expect.element(resetButton).not.toBeInTheDocument();
  });

  it("includes workflows only while reachable and preserves a hidden workflows choice across disconnects and row resets", async () => {
    using _cleanup = withCleanHiddenEntries();
    workflowsReachable = true;
    await page.viewport(900, 600);
    await using screen = await render(<SidebarNavigationSettings />);

    const trigger = screen.getByRole("button", { name: "Navigation entries: 4 of 4 on" });
    await expect.element(trigger).toBeVisible();
    await userEvent.click(trigger);

    const workflowsItem = page.getByRole("menuitemcheckbox", { name: "Workflows" });
    const issuesItem = page.getByRole("menuitemcheckbox", { name: "Issues" });
    await expect.element(workflowsItem).toHaveAttribute("aria-checked", "true");
    await userEvent.click(workflowsItem);
    await expect.element(workflowsItem).toHaveAttribute("aria-checked", "false");
    await userEvent.click(issuesItem);
    await expect.element(issuesItem).toHaveAttribute("aria-checked", "false");
    await userEvent.keyboard("{Escape}");

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 2 of 4 on" }))
      .toBeVisible();

    workflowsReachable = false;
    await screen.rerender(<SidebarNavigationSettings />);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 2 of 3 on" }))
      .toBeVisible();
    const resetButton = screen.getByRole("button", { name: "Show all navigation entries" });
    await expect.element(resetButton).toBeVisible();
    await userEvent.click(resetButton);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 3 of 3 on" }))
      .toBeVisible();
    await expect.element(resetButton).not.toBeInTheDocument();

    workflowsReachable = true;
    await screen.rerender(<SidebarNavigationSettings />);

    await expect
      .element(screen.getByRole("button", { name: "Navigation entries: 3 of 4 on" }))
      .toBeVisible();
    await expect
      .element(screen.getByRole("button", { name: "Show all navigation entries" }))
      .toBeVisible();
  });
});
