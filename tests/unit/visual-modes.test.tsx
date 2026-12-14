import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DesignSystemShowcase } from "@/shared/showcase/design-system-showcase";
import {
  ThemeProvider,
  VISUAL_MODE_STORAGE_KEY,
} from "@/shared/theme/theme-provider";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";

describe("Global 3-Mode Visual Atmosphere Engine (Split Estándar, Oscuro & Protector)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.style.colorScheme = "";
  });

  it("defaults to Split Estándar (light) mode and switches cleanly to Oscuro and Protector de Vista with DOM + localStorage persistence", () => {
    render(
      <ThemeProvider>
        <AtmosphericModeSwitcher />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");

    const darkRadio = screen.getByRole("radio", { name: /Oscuro Completo/i });
    fireEvent.click(darkRadio);

    expect(document.documentElement.getAttribute("data-theme")).toBe("obsidian");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY)).toBe("obsidian");
    expect(darkRadio).toHaveAttribute("aria-checked", "true");

    const eyecareRadio = screen.getByRole("radio", { name: /Protector de Vista/i });
    fireEvent.click(eyecareRadio);

    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY)).toBe("eyecare");
    expect(eyecareRadio).toHaveAttribute("aria-checked", "true");
  });

  it("supports roving keyboard navigation (ArrowRight / ArrowLeft) across all 3 atmospheres", () => {
    render(
      <ThemeProvider>
        <AtmosphericModeSwitcher />
      </ThemeProvider>,
    );

    const splitRadio = screen.getByRole("radio", { name: /Split Estándar/i });
    fireEvent.keyDown(splitRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("obsidian");

    const darkRadio = screen.getByRole("radio", { name: /Oscuro Completo/i });
    fireEvent.keyDown(darkRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");

    const eyecareRadio = screen.getByRole("radio", { name: /Protector de Vista/i });
    fireEvent.keyDown(eyecareRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });

  it("hydrates saved Protector de Vista preference and updates Scene .04 Manifesto swatches", () => {
    window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, "eyecare");

    render(
      <ThemeProvider>
        <DesignSystemShowcase initialSurface="manifesto" />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");
    expect(screen.getByText("#F4EFE4")).toBeInTheDocument();
    expect(screen.getByText("Pergamino Lino")).toBeInTheDocument();
  });

  it("renders variant='compact' as a single icon button that cycles light -> obsidian -> eyecare -> light", () => {
    render(
      <ThemeProvider>
        <AtmosphericModeSwitcher variant="compact" tone="dark-header" />
      </ThemeProvider>,
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    fireEvent.click(buttons[0]);
    expect(document.documentElement.getAttribute("data-theme")).toBe("obsidian");

    fireEvent.click(buttons[0]);
    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");

    fireEvent.click(buttons[0]);
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
  });
});
