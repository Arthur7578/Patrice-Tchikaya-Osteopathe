import { describe, expect, it, vi } from "vitest";
import { render } from "@/test/render";

// next/font est résolu par le compilateur Next ; hors runtime, un objet de classes suffit.
vi.mock("next/font/google", () => ({ Plus_Jakarta_Sans: () => ({ variable: "font-jakarta", className: "" }) }));
const { default: AdminLayout, metadata } = await import("./layout");

describe("layout de l'outil d'administration", () => {
  it("jamais indexé ni suivi par les moteurs de recherche", () => {
    expect(metadata).toEqual({ robots: { index: false, follow: false } });
  });

  it("page en français, contenu rendu tel quel", () => {
    const root = render(
      <AdminLayout>
        <p>Outil photos</p>
      </AdminLayout>,
    );
    expect(root.querySelector("html")?.getAttribute("lang")).toBe("fr");
    expect(root.querySelector("html")?.getAttribute("class")).toBe("font-jakarta");
    expect(root.querySelector("body > p")?.text).toBe("Outil photos");
  });
});
