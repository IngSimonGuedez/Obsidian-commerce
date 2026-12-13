import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DesignSystemShowcase } from "@/shared/showcase/design-system-showcase";
import { OrdersLedgerView } from "@/shared/ui/orders-table";

describe("OBSIDIAN — Dark Cinematic Art Direction & Original Components", () => {
  it("renders Scene .01 Panorama with unboxed editorial hero and restrained tonal monoliths", () => {
    const { container } = render(<DesignSystemShowcase initialSurface="overview" />);

    expect(screen.getByText(/Bienvenido, Simón/i)).toBeInTheDocument();
    expect(screen.getByText(/Todo en control,/i)).toBeInTheDocument();
    expect(screen.getByText(/en un solo lugar\./i)).toBeInTheDocument();

    expect(container.querySelectorAll('[data-monolith-tone="turquoise"]').length).toBe(2);
    expect(container.querySelectorAll('[data-monolith-tone="amber"]').length).toBe(1);
  });

  it("filters the frameless Orders Ledger via editorial dash indices and supports keyboard selection", () => {
    render(<OrdersLedgerView />);

    expect(screen.getAllByText("#ORD-1048").length).toBe(2);
    expect(screen.getByText("#ORD-1044")).toBeInTheDocument();

    const cancelledTab = screen.getByRole("tab", { name: /Anuladas/i });
    fireEvent.click(cancelledTab);

    expect(screen.queryByText("#ORD-1048")).not.toBeInTheDocument();
    expect(screen.getAllByText("#ORD-1044").length).toBeGreaterThanOrEqual(1);

    const search = screen.getByLabelText(/Buscar orden en el libro mayor/i);
    fireEvent.change(search, { target: { value: "inexistente-000" } });

    expect(
      screen.getByText(/No existen registros que coincidan con el criterio actual/i),
    ).toBeInTheDocument();
  });

  it("evolves composition into Scene .03 Editorial Piece Studio with reactive bottom-hairline inputs", () => {
    render(<DesignSystemShowcase initialSurface="overview" />);

    const inventoryNav = screen.getByRole("button", { name: /Inventario/i });
    fireEvent.click(inventoryNav);

    const titleInput = screen.getByLabelText(/Nombre de la Pieza/i);
    const priceInput = screen.getByLabelText(/Valor \(USD\)/i);

    fireEvent.change(titleInput, { target: { value: "Monolito Basal 09" } });
    fireEvent.change(priceInput, { target: { value: "1280.00" } });

    expect(screen.getByTestId("live-preview-title")).toHaveTextContent("Monolito Basal 09");
    expect(screen.getByTestId("live-preview-price")).toHaveTextContent("$1280.00");
  });

  it("exposes Scene .04 OBSIDIAN Manifesto with all normative mineral tones", () => {
    render(<DesignSystemShowcase initialSurface="overview" />);

    const manifestoNav = screen.getAllByRole("button", { name: /Dirección OBSIDIAN/i })[0];
    fireEvent.click(manifestoNav);

    expect(screen.getByText("#161A1C")).toBeInTheDocument();
    expect(screen.getByText("#0787A4")).toBeInTheDocument();
    expect(screen.getByText("#E97870")).toBeInTheDocument();
  });

  it("validates Scene .05 VariantMatrixEditor stock counters and PlanArchitectureMatrix billing toggle", () => {
    render(<DesignSystemShowcase initialSurface="components" />);

    // Variant Matrix initial total = 18 + 4 + 9 = 31
    expect(screen.getByTestId("variant-total-stock")).toHaveTextContent("31");
    const incBtn = screen.getByLabelText(/Aumentar stock de Obsidiana Mate/i);
    fireEvent.click(incBtn);
    expect(screen.getByTestId("variant-total-stock")).toHaveTextContent("32");

    // Plan Architecture Matrix switches yearly ($63) -> monthly ($79)
    expect(screen.getByTestId("plan-price-professional")).toHaveTextContent("$63");
    const monthlyTab = screen.getByRole("tab", { name: /Facturación mensual/i });
    fireEvent.click(monthlyTab);
    expect(screen.getByTestId("plan-price-professional")).toHaveTextContent("$79");
  });

  it("enforces intentional phrase confirmation friction inside SplitConfirmDialog and toggles MonolithSkeleton", () => {
    render(<DesignSystemShowcase initialSurface="components" />);

    // Open SplitConfirmDialog
    fireEvent.click(screen.getByRole("button", { name: /Probar Decisión Crítica/i }));
    const confirmAction = screen.getByRole("button", { name: /Confirmar suspensión/i });
    expect(confirmAction).toBeDisabled();

    const phraseInput = screen.getByPlaceholderText("SUSPENDER");
    fireEvent.change(phraseInput, { target: { value: "SUSPENDER" } });
    expect(confirmAction).toBeEnabled();

    fireEvent.click(confirmAction);

    // Toggle Empty State -> MonolithSkeleton
    fireEvent.click(screen.getByRole("button", { name: /Simular Carga Cinematográfica/i }));
    expect(screen.getByRole("status", { name: /Cargando datos de la tienda/i })).toBeInTheDocument();
  });
});
