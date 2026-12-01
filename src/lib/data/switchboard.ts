export interface SwitchboardProduct {
  id: string;
  name: string;
  description?: string;
  image?: string;
  href?: string;
  specs?: Record<string, string>;
}

export interface SwitchboardGroup {
  id: string;
  letter: "A" | "B" | "C" | "D" | "E" | "F" | "G";
  title: string;
  image?: string;
  products: SwitchboardProduct[];
}

export const SWITCHBOARD_GROUPS: SwitchboardGroup[] = [
  {
    id: "mechanical-accessories",
    letter: "A",
    title: "Enclosures",
    image: "/media/metal_enclosure_group.png",
    products: [
      { id: "mech-1", name: "MS/ SS Panel", image: "/media/metal_enclosure_group.png" },
      {
        id: "mech-5",
        name: "Socket Board",
        image: "/media/socket_boxes.png",
        description:
          "Industrial weather-proof AC socket boards and auxiliary power supply units for industrial & panel installations.",
      },
      {
        id: "mech-6",
        name: "ABS/PC Distribution Board",
        image: "/media/distribution_boxes.png",
        description:
          "High-impact UV-resistant polycarbonate and ABS enclosure distribution boards for industrial distribution.",
      },
      {
        id: "mech-7",
        name: "Junction Boxes",
        image: "/media/junction_boxes.png",
        description:
          "IP65/IP66 ingress-protected junction boxes with terminal blocks and cable sealings.",
      },
    ],
  },
  {
    id: "wire-and-bus-bar-accessories",
    letter: "B",
    title: "Wiring Accessories",
    image: "/media/cable_ties.png",
    products: [
      { id: "wire-1", name: "Cable Ties", image: "/media/cable_ties.png" },
      { id: "wire-2", name: "Bus Bar Sleeves", image: "/media/busbarsleeves.png" },
      { id: "wire-3", name: "Spiral Wrapping/ Braided Sleeve", image: "/media/bands_sleeves.png" },
      { id: "wire-4", name: "Lugs/ Terminals", image: "/media/lugs_terminals.png" },
      { id: "wire-6", name: "Support Insulator", image: "/media/support_insulators.png" },
      {
        id: "wire-7",
        name: "Flexible Conduit",
        image: "/media/flexible_conduits.png",
        description:
          "UV-stabilized and flame-retardant flexible conduits for mechanical protection of industrial & panel cabling.",
      },
      {
        id: "wire-8",
        name: "Cable Glands",
        image: "/media/cableglands.png",
        description:
          "Weatherproof nylon and brass cable glands ensuring strain relief and IP68 seal for enclosures and panels.",
      },
    ],
  },
  {
    id: "metering-and-control",
    letter: "C",
    title: "Metering and Monitoring",
    image: "/media/analogmeters.png",
    products: [
      { id: "meter-1", name: "Analog Meters", image: "/media/analogmeters.png" },
      { id: "meter-2", name: "Digital Meters", image: "/media/Panel_meters.png" },
      { id: "meter-3", name: "Current Transformer", image: "/media/ciurrenttransformer.png" },
      { id: "meter-5", name: "Shunts", image: "/media/shunts.png" },
    ],
  },
  {
    id: "power-and-control-components",
    letter: "D",
    title: "Control Components",
    image: "/media/Power_Supply.png",
    products: [
      { id: "power-1", name: "Power Supplies", image: "/media/Power_Supply.png" },
      { id: "power-2", name: "Auto transformer", image: "/media/transformers.png" },
      { id: "power-3", name: "Potential Transformer", image: "/media/potentialtransformer.png" },
      { id: "power-4", name: "Voltage Monitoring relay", image: "/media/voltagemonitoringrelay.png" },
      { id: "power-6", name: "Earth Leakage relay", image: "/media/earthleakagerelay.png" },
      { id: "power-7", name: "Automatic Transfer Switch", image: "/media/automatictransferswitch.png" },
    ],
  },
  {
    id: "signal-and-indication",
    letter: "E",
    title: "Indication and Annunciation",
    image: "/media/pilot_lamp.png",
    products: [
      { id: "signal-1", name: "Pilot Lamp", image: "/media/pilot_lamp.png" },
      { id: "signal-2", name: "Tower Light", image: "/media/Tower_light.png" },
      { id: "signal-3", name: "Hooter and Audio Devices", image: "/media/siren.png" },
      { id: "signal-4", name: "Panel Push Buttons", image: "/media/pushbutton.png" },
      { id: "signal-5", name: "Selector Switch", image: "/media/selectorswitch.png" },
      { id: "signal-6", name: "Alarm Annunciator", image: "/media/Alarm annuciator.png" },
    ],
  },
  {
    id: "temperature-control-accessories",
    letter: "F",
    title: "Cooling and Ventilation",
    image: "/media/Fans.png",
    products: [
      {
        id: "temp-1",
        name: "FAN",
        image: "/media/Fans.png",
        description:
          "Axial enclosure cooling fans, exhaust filter fan units, and louvers for continuous cabinet heat extraction and air circulation.",
      },
      {
        id: "temp-2",
        name: "Thermostat",
        image: "/media/thermostats.png",
        description:
          "Compact bimetallic mechanical thermostats (normally open / normally closed) for automatic cooling fan triggering and enclosure heater regulation.",
      },
      {
        id: "temp-3",
        name: "AIR Vents",
        image: "/media/air_vents.png",
        description:
          "Air vents and ventilation louvers with filter mats for electrical enclosure airflow, climate control, and ingress protection.",
      },
    ],
  },
];
