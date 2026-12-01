export interface HVACProduct {
  id: string;
  name: string;
  description?: string;
  image?: string;
  href?: string;
  specs?: Record<string, string>;
}

export interface HVACGroup {
  id: string;
  letter: string;
  title: string;
  image?: string;
  products: HVACProduct[];
}

export const HVAC_GROUPS: HVACGroup[] = [
  {
    id: "thermal-management-accessories",
    letter: "A",
    title: "Temperature Controllers",
    image: "/media/hvac.png",
    products: [
      {
        id: "hvac-2",
        name: "Temperature controller",
        image: "/media/temp_controller.png",
        description:
          "High-precision digital PID and ON/OFF panel temperature controllers with dual display and multi-point alarm outputs.",
      },
      {
        id: "hvac-3",
        name: "Process Indicator",
        image: "/media/processindicators.png",
        description:
          "Universal digital panel process indicators for real-time monitoring of thermal levels, current, voltage, and sensor telemetry.",
      },
      {
        id: "hvac-4",
        name: "Humidity Controller",
        image: "/media/humiditycontroller.png",
        description:
          "Electronic hygrostats and humidity controllers engineered for anti-condensation protection in switchboards and outdoor enclosures.",
      },
    ],
  },
  {
    id: "automation-components",
    letter: "B",
    title: "Automation Components",
    image: "/media/PLC.png",
    products: [
      {
        id: "auto-1",
        name: "PLC",
        image: "/media/PLC.png",
        description:
          "Programmable logic controllers with expandable digital/analog I/O and industrial fieldbus ports.",
      },
      {
        id: "auto-2",
        name: "HMI",
        image: "/media/automation components/HMI.png",
        description:
          "High-resolution industrial touchscreen operator interfaces for SCADA visualization and recipe control.",
      },
      {
        id: "auto-3",
        name: "Time Switch",
        image: "/media/time switch.png",
        description:
          "Digital astronomical and weekly programmable time switches for automated lighting and HVAC scheduling.",
      },
      {
        id: "auto-4",
        name: "Timers",
        image: "/media/timer.png",
        description:
          "DIN-rail star-delta, on-delay, off-delay, and cyclic electronic timers for control logic.",
      },
      {
        id: "auto-5",
        name: "Transducer",
        image: "/media/transducers.png",
        description:
          "Isolated electrical signal transducers converting AC/DC parameters into standard 4-20mA / 0-10V outputs.",
      },
      {
        id: "auto-6",
        name: "Isolator",
        image: "/media/isolators.png",
        description:
          "Galvanic signal isolators and load-break main isolators ensuring safe maintenance and clean telemetry.",
      },
    ],
  },
];
