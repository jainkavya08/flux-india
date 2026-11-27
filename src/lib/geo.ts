import { Country, State, ICountry, IState } from "country-state-city";

export interface TimezoneOption {
  zoneName: string;
  gmtOffsetName: string;
  abbreviation: string;
  displayName: string;
}

// Major multi-timezone countries state-level mapping overrides for optimal accuracy
const STATE_TIMEZONE_MAP: Record<string, string[]> = {
  // US states
  "US-CA": ["America/Los_Angeles"],
  "US-WA": ["America/Los_Angeles"],
  "US-OR": ["America/Los_Angeles"],
  "US-NV": ["America/Los_Angeles"],
  "US-NY": ["America/New_York"],
  "US-NJ": ["America/New_York"],
  "US-MA": ["America/New_York"],
  "US-PA": ["America/New_York"],
  "US-FL": ["America/New_York", "America/Chicago"],
  "US-TX": ["America/Chicago", "America/Denver"],
  "US-IL": ["America/Chicago"],
  "US-CO": ["America/Denver"],
  "US-AZ": ["America/Phoenix"],
  "US-HI": ["Pacific/Honolulu"],
  "US-AK": ["America/Anchorage"],
  // Canada
  "CA-ON": ["America/Toronto"],
  "CA-QC": ["America/Toronto", "America/Montreal"],
  "CA-BC": ["America/Vancouver"],
  "CA-AB": ["America/Edmonton"],
  // Australia
  "AU-NSW": ["Australia/Sydney"],
  "AU-VIC": ["Australia/Melbourne"],
  "AU-QLD": ["Australia/Brisbane"],
  "AU-WA": ["Australia/Perth"],
  "AU-SA": ["Australia/Adelaide"],
  // India (Single timezone)
  "IN": ["Asia/Kolkata"],
  // Germany, UK, France, UAE, Singapore, Japan
  "DE": ["Europe/Berlin"],
  "GB": ["Europe/London"],
  "FR": ["Europe/Paris"],
  "AE": ["Asia/Dubai"],
  "SG": ["Asia/Singapore"],
  "JP": ["Asia/Tokyo"],
};

export function getAllCountries(): ICountry[] {
  return Country.getAllCountries();
}

export function getStatesForCountry(countryCode: string): IState[] {
  if (!countryCode) return [];
  return State.getStatesOfCountry(countryCode);
}

export function getTimezonesForLocation(countryCode: string, stateCode?: string): TimezoneOption[] {
  if (!countryCode) return [];

  const country = Country.getCountryByCode(countryCode);
  if (!country) return [];

  const countryTimezones = country.timezones || [];

  // Check state-specific map if available
  if (stateCode) {
    const key = `${countryCode}-${stateCode}`;
    if (STATE_TIMEZONE_MAP[key]) {
      const stateZones = STATE_TIMEZONE_MAP[key];
      const matched = countryTimezones.filter((tz) => stateZones.includes(tz.zoneName));
      if (matched.length > 0) {
        return matched.map(formatTzOption);
      }
      return stateZones.map((z) => ({
        zoneName: z,
        gmtOffsetName: "",
        abbreviation: "",
        displayName: z,
      }));
    }
  }

  // Country level override
  if (STATE_TIMEZONE_MAP[countryCode]) {
    const cZones = STATE_TIMEZONE_MAP[countryCode];
    const matched = countryTimezones.filter((tz) => cZones.includes(tz.zoneName));
    if (matched.length > 0) {
      return matched.map(formatTzOption);
    }
  }

  // Fallback to all timezones defined for country
  if (countryTimezones.length > 0) {
    return countryTimezones.map(formatTzOption);
  }

  // Generic fallback if no timezones listed in dataset
  return [
    {
      zoneName: "UTC",
      gmtOffsetName: "UTC+00:00",
      abbreviation: "UTC",
      displayName: "UTC (Coordinated Universal Time)",
    },
  ];
}

function formatTzOption(tz: {
  zoneName: string;
  gmtOffsetName?: string;
  abbreviation?: string;
  tzName?: string;
}): TimezoneOption {
  const offset = tz.gmtOffsetName || "";
  const name = tz.zoneName;
  const abbr = tz.abbreviation ? ` (${tz.abbreviation})` : "";
  return {
    zoneName: tz.zoneName,
    gmtOffsetName: offset,
    abbreviation: tz.abbreviation || "",
    displayName: `${name} ${offset}${abbr}`,
  };
}

export function getLocalTimeDetails(timeZone: string): {
  formattedTime: string;
  formattedDate: string;
  offsetStr: string;
} {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZoneName: "shortOffset",
    });

    const parts = formatter.formatToParts(now);
    const getPart = (type: string) => parts.find((p) => p.type === type)?.value || "";

    const weekday = getPart("weekday");
    const month = getPart("month");
    const day = getPart("day");
    const year = getPart("year");
    const hour = getPart("hour");
    const minute = getPart("minute");
    const second = getPart("second");
    const dayPeriod = getPart("dayPeriod");
    const tzName = getPart("timeZoneName");

    return {
      formattedDate: `${weekday}, ${day} ${month} ${year}`,
      formattedTime: `${hour}:${minute}:${second} ${dayPeriod}`,
      offsetStr: tzName || "UTC",
    };
  } catch (err) {
    return {
      formattedDate: new Date().toLocaleDateString(),
      formattedTime: new Date().toLocaleTimeString(),
      offsetStr: "UTC",
    };
  }
}

