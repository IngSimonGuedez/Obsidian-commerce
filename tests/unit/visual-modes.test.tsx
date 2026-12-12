import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DesignSystemShowcase } from "@/shared/showcase/design-system-showcase";
import {
  ThemeProvider,
  VISUAL_MODE_STORAGE_KEY,
} from "@/shared/theme/theme-provider";
import { AtmosphericModeSwitcher } from "@/shared/ui/atmospheric-mode-switcher";

describe("Global 3-Mode Visual Atmosphere Engine (Obsidian, Light & Eye-Care)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.style.colorScheme = "";
  });

  it("defaults to obsidian dark mode and switches cleanly to Claro and Protector de Vista with DOM + localStorage persistence", () => {
    render(
      <ThemeProvider>
        <AtmosphericModeSwitcher />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute("data-theme")).toBe("obsidian");
    expect(document.documentElement.style.colorScheme).toBe("dark");

    const lightRadio = screen.getByRole("radio", { name: /Claro Arquitectónico/i });
    fireEvent.click(lightRadio);

    expect(document.documentElement.getAttribute("data-theme")).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(window.localStorage.getItem(VISUAL_MODE_STORAGE_KEY)).toBe("light");
    expect(lightRadio).toHaveAttribute("aria-checked", "true");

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

    const obsidianRadio = screen.getByRole("radio", { name: /Oscuro OBSIDIAN/i });
    fireEvent.keyDown(obsidianRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    const lightRadio = screen.getByRole("radio", { name: /Claro Arquitectónico/i });
    fireEvent.keyDown(lightRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");

    const eyecareRadio = screen.getByRole("radio", { name: /Protector de Vista/i });
    fireEvent.keyDown(eyecareRadio, { key: "ArrowRight" });
    expect(document.documentElement.getAttribute("data-theme")).toBe("obsidian");
  });

  it("hydrates saved Protector de Vista preference and updates Scene .04 Manifesto mineral swatches", () => {
    window.localStorage.setItem(VISUAL_MODE_STORAGE_KEY, "eyecare");

    render(
      <ThemeProvider>
        <DesignSystemShowcase initialSurface="manifesto" />
      </ThemeProvider>,
    );

    expect(document.documentElement.getAttribute("data-theme")).toBe("eyecare");
    expect(screen.getByText("#EAE2D3")).toBeInTheDocument();
    expect(screen.getByText("Pergamino Travertino")).toBeInTheDocument();
  });
});
