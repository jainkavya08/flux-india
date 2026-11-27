import { SOLUTION_CATEGORIES } from "./solutions";
import { SWITCHBOARD_GROUPS } from "./switchboard";
import { HVAC_GROUPS } from "./hvac";
import { SOLAR_GROUPS } from "./solar";
import { WATER_PURIFICATION_GROUPS } from "./water-purification";

export interface SolutionOption {
  id: string;
  title: string;
  slug: string;
  products: { id: string; name: string }[];
}

export function getSolutionSegments(): SolutionOption[] {
  return SOLUTION_CATEGORIES.map((cat) => {
    let rawProducts: { id: string; name: string }[] = [];

    if (cat.id === "switchboard-solutions") {
      SWITCHBOARD_GROUPS.forEach((g) => {
        g.products.forEach((p) => {
          rawProducts.push({ id: p.id, name: p.name });
        });
      });
    } else if (cat.id === "hvac-solutions") {
      HVAC_GROUPS.forEach((g) => {
        g.products.forEach((p) => {
          rawProducts.push({ id: p.id, name: p.name });
        });
      });
    } else if (cat.id === "solar-solutions") {
      SOLAR_GROUPS.forEach((g) => {
        g.products.forEach((p) => {
          rawProducts.push({ id: p.id, name: p.name });
        });
      });
    } else if (cat.id === "water-purification-solutions") {
      WATER_PURIFICATION_GROUPS.forEach((g) => {
        g.products.forEach((p) => {
          rawProducts.push({ id: p.id, name: p.name });
        });
      });
    }

    // Deduplicate and append standard "Other / Not listed" option
    const seen = new Set<string>();
    const uniqueProducts: { id: string; name: string }[] = [];
    rawProducts.forEach((p) => {
      if (!seen.has(p.name)) {
        seen.add(p.name);
        uniqueProducts.push(p);
      }
    });
    uniqueProducts.push({ id: "other", name: "Other / Not listed" });

    return {
      id: cat.id,
      title: cat.title,
      slug: cat.slug,
      products: uniqueProducts,
    };
  });
}

