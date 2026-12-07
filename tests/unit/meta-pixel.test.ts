import { afterEach, describe, expect, it, vi } from "vitest";
import { metaPixelId } from "@/components/public/meta-pixel";

describe("Meta Pixel", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("en producción usa el Pixel de la tienda", () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(metaPixelId()).toBe("1799305794692300");
  });

  it("en vistas previas y en desarrollo no manda datos", () => {
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(metaPixelId()).toBeNull();
    vi.stubEnv("VERCEL_ENV", "");
    expect(metaPixelId()).toBeNull();
  });

  it("la variable de Vercel tiene prioridad y se valida", () => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "123456789012345");
    expect(metaPixelId()).toBe("123456789012345");
    vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", "<script>");
    expect(metaPixelId()).toBeNull();
  });
});
