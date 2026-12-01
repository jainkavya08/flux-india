export interface SolarProduct {
  id: string;
  name: string;
  description?: string;
  image?: string;
  href?: string;
  specs?: Record<string, string>;
}

export interface SolarGroup {
  id: string;
  letter: string;
  title: string;
  image?: string;
  products: SolarProduct[];
}

export const SOLAR_GROUPS: SolarGroup[] = [
  {
    id: "rooftop-solar-solution",
    letter: "A",
    title: "Rooftop Solar Solution",
    image: "/media/solarrooftop.png",
    products: [
      {
        id: "solar-5",
        name: "Inverter",
        image: "/media/inverter.png",
        description:
          "On-grid, off-grid, and hybrid string inverters with high MPPT efficiency and remote SCADA monitoring.",
      },
    ],
  },
];
