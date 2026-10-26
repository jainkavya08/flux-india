export interface CatalogInfo {
  title: string;
  url: string;
  fileName: string;
  description?: string;
}

// Maps solution group IDs or slugs to their relevant catalog PDF
export const GROUP_CATALOGS: Record<string, CatalogInfo> = {
  // HVAC Groups
  "thermal-management-accessories": {
    title: "Air Vents & Thermal Management Accessories",
    url: "/catalog/Airvents_Flux_Catalog.pdf",
    fileName: "Airvents_Flux_Catalog.pdf",
    description: "Ventilation, louvers, fans, and panel thermal management specifications.",
  },
  "mechanical-accessories": {
    title: "Mechanical Accessories",
    url: "/catalog/Airvents_Flux_Catalog.pdf",
    fileName: "Airvents_Flux_Catalog.pdf",
    description: "Ventilation, louvers, and panel hardware specifications.",
  },
  "wire-and-bus-bar-accessories": {
    title: "Cable Ties, Conduits & Busbar Sleeves",
    url: "/catalog/cableties_catalog_flux.pdf",
    fileName: "cableties_catalog_flux.pdf",
    description: "Wiring management, cable ties, and insulation sleeves.",
  },

  // Solar Solution
  "rooftop-solar-solution": {
    title: "Solar Junction & Distribution Boxes",
    url: "/catalog/distributionboxes_catalog_flux.pdf",
    fileName: "distributionboxes_catalog_flux.pdf",
    description: "IP65/IP66 UV-resistant solar distribution & combiner enclosures.",
  },

  // Fallback category catalogs
  "switchboard-solutions": {
    title: "Switchboard Components Catalog",
    url: "/catalog/airvents_catalog_flux.pdf",
    fileName: "airvents_catalog_flux.pdf",
  },
  "solar-solutions": {
    title: "Solar Balance of Systems Catalog",
    url: "/catalog/distributionboxes_catalog_flux.pdf",
    fileName: "distributionboxes_catalog_flux.pdf",
  },
  "hvac-solutions": {
    title: "Thermal Management Accessories Catalog",
    url: "/catalog/airvents_catalog_flux.pdf",
    fileName: "airvents_catalog_flux.pdf",
  },
};

/**
 * Returns catalog info for a group if available, or a sensible fallback.
 */
export function getCatalogForGroup(
  groupId?: string,
  categorySlug?: string
): CatalogInfo {
  if (groupId && GROUP_CATALOGS[groupId]) {
    return GROUP_CATALOGS[groupId];
  }
  if (categorySlug && GROUP_CATALOGS[categorySlug]) {
    return GROUP_CATALOGS[categorySlug];
  }
  // Default to primary catalog
  return {
    title: "FLUX Component Catalog",
    url: "/catalog/airvents_catalog_flux.pdf",
    fileName: "airvents_catalog_flux.pdf",
  };
}
