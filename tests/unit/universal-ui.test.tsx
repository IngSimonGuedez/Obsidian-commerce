import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DesignSystemShowcase } from "@/shared/showcase/design-system-showcase";
import { OrdersLedgerView } from "@/shared/ui/orders-table";

describe("OBSIDIAN — Dark Cinematic Art Direction Experience", () => {
  it("renders Scene .01 Panorama with unboxed editorial hero and restrained tonal monoliths", () => {
    const { container } = render(<DesignSystemShowcase />);

    expect(screen.getByText(/Bienvenido, Simón/i)).toBeInTheDocument();
    expect(screen.getByText(/Todo en control,/i)).toBeInTheDocument();
    expect(screen.getByText(/en un solo lugar\./i)).toBeInTheDocument();

    expect(container.querySelectorAll('[data-monolith-tone="turquoise"]').length).toBe(2);
    expect(container.querySelectorAll('[data-monolith-tone="amber"]').length).toBe(1);
  });

  it("filters the frameless Orders Ledger via editorial dash indices and updates the Order Dossier", () => {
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
    render(<DesignSystemShowcase />);

    const inventoryNav = screen.getByRole("button", { name: /Inventario/i });
    fireEvent.click(inventoryNav);

    const titleInput = screen.getByLabelText(/Nombre de la Pieza/i);
    const priceInput = screen.getByLabelText(/Valor \(USD\)/i);

    fireEvent.change(titleInput, { target: { value: "Monolito Basal 09" } });
    fireEvent.change(priceInput, { target: { value: "1280.00" } });

    expect(screen.getByTestId("live-preview-title")).toHaveTextContent("Monolito Basal 09");
    expect(screen.getByTestId("live-preview-price")).toHaveTextContent("$1280.00");
  });

  it("exposes Scene .04 OBSIDIAN Manifesto with all 9 normative mineral tones", () => {
    render(<DesignSystemShowcase />);

    const manifestoNav = screen.getAllByRole("button", { name: /Dirección OBSIDIAN/i })[0];
    fireEvent.click(manifestoNav);

    expect(screen.getByText("#181B20")).toBeInTheDocument();
    expect(screen.getByText("#19C8C0")).toBeInTheDocument();
    expect(screen.getByText("#D6A36F")).toBeInTheDocument();
  });
});
