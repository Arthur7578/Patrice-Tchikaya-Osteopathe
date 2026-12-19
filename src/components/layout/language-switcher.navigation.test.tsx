// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { useSyncExternalStore } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALE_META, LOCALES } from "@/config/i18n";

// Routeur simulé : usePathname suit l'adresse et prévient React à chaque navigation interne, comme celui de Next.
const router = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    listeners,
    go(path: string) {
      window.history.pushState(null, "", path);
      for (const l of listeners) l();
    },
  };
});
vi.mock("next/navigation", () => ({
  usePathname: () =>
    useSyncExternalStore(
      (cb) => {
        router.listeners.add(cb);
        return () => router.listeners.delete(cb);
      },
      () => window.location.pathname,
    ),
}));
const { LanguageSwitcher } = await import("./language-switcher");

const OPTIONS = LOCALES.map((l) => ({ locale: l, label: LOCALE_META[l].label, htmlLang: LOCALE_META[l].htmlLang, hreflang: LOCALE_META[l].hreflang }));

describe("LanguageSwitcher : navigation interne", () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/");
  });

  it("après une navigation sans rechargement, les liens visent la nouvelle page", () => {
    window.history.replaceState(null, "", "/paiement");
    render(<LanguageSwitcher current="fr" options={OPTIONS} label="Langue du site" />);
    expect(screen.getByRole("link", { name: "Deutsch", hidden: true })).toHaveAttribute("href", "/de/paiement");
    act(() => router.go("/mentions-legales"));
    expect(screen.getByRole("link", { name: "Deutsch", hidden: true })).toHaveAttribute("href", "/de/mentions-legales");
  });
});
