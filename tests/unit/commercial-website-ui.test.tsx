import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { COMMERCIAL_LEGAL_DOCUMENTS } from "@/modules/commercial/legal-documents";
import type { CommercialViewerSession } from "@/modules/commercial/session-viewer";
import { CommercialFaqView } from "@/modules/commercial/ui/commercial-faq-view";
import { CommercialHomeView } from "@/modules/commercial/ui/commercial-home-view";
import { CommercialPricingView } from "@/modules/commercial/ui/commercial-pricing-view";
import { LegalDocumentView } from "@/modules/commercial/ui/legal-document-view";

const GUEST_VIEWER: CommercialViewerSession = {
  isAuthenticated: false,
  userFullName: null,
  primaryStoreSlug: null,
};

const AUTH_VIEWER: CommercialViewerSession = {
  isAuthenticated: true,
  userFullName: "Simón Guédez",
  primaryStoreSlug: "atelier-sur",
};

describe("Epic 002 — Commercial SaaS Website, Pricing Toggle & Legal Framework UI", () => {
  it("renders `#001` Home with live ISO 4217 multi-currency specimen and adapts CTAs for authenticated merchants (`CB-02`)", () => {
    const { unmount } = render(<CommercialHomeView viewer={GUEST_VIEWER} />);

    expect(
      screen.getByText(/Construye y opera tu propio negocio digital/i),
    ).toBeInTheDocument();

    // Default USD total = $340 + $690 = $1,030.00
    expect(screen.getByTestId("home-specimen-total")).toHaveTextContent(
      /1[.,]030\.00/,
    );

    // Switch to CLP (0 decimals ISO 4217) -> 318,000 + 645,000 = 963,000
    const clpRadio = screen.getByRole("radio", { name: "CLP" });
    fireEvent.click(clpRadio);
    expect(screen.getByTestId("home-specimen-total")).toHaveTextContent(
      /963[.,]000/,
    );
    unmount();

    // Authenticated merchant sees adapted dashboard CTAs (`CB-02`)
    render(<CommercialHomeView viewer={AUTH_VIEWER} />);
    expect(
      screen.getByRole("link", { name: /Entrar a mi panel comercial/i }),
    ).toHaveAttribute("href", "/stores/atelier-sur/dashboard");
  });

  it("toggles `#005` `/pricing` monthly vs annual (-20%) USD prices and propagates plan + interval to `/auth/register` (`RF-01`)", () => {
    render(<CommercialPricingView viewer={GUEST_VIEWER} />);

    const proCta = screen.getByTestId("pricing-cta-professional");
    expect(proCta).toHaveAttribute(
      "href",
      "/auth/register?plan=professional&interval=monthly",
    );
    expect(screen.getAllByText(/49\.00/).length).toBeGreaterThanOrEqual(1);

    // Toggle to Annual (-20%) -> Professional shows $39.00/mes and updates register query string
    const annualRadio = screen.getByRole("radio", { name: /Anual/i });
    fireEvent.click(annualRadio);

    expect(screen.getAllByText(/39\.00/).length).toBeGreaterThanOrEqual(1);
    expect(proCta).toHaveAttribute(
      "href",
      "/auth/register?plan=professional&interval=yearly",
    );

    // `#006` integrated comparison table is rendered
    expect(
      screen.getByText(/Comparativa completa de capacidades y límites/i),
    ).toBeInTheDocument();
  });

  it("filters `#011` `/faq` questions in real time and renders `#013`–`#017` Read-mode legal documents", () => {
    const { unmount } = render(<CommercialFaqView viewer={GUEST_VIEWER} />);

    const search = screen.getByLabelText(/Filtrar preguntas frecuentes/i);
    fireEvent.change(search, { target: { value: "ventana de gracia" } });

    expect(
      screen.getByText(
        /¿Se apaga mi tienda pública si falla la renovación de mi tarjeta\?/i,
      ),
    ).toBeInTheDocument();
    unmount();

    render(
      <LegalDocumentView
        document={COMMERCIAL_LEGAL_DOCUMENTS.terms}
        viewer={GUEST_VIEWER}
      />,
    );
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Términos y condiciones del servicio SaaS/i,
      }),
    ).toBeInTheDocument();
  });
});
