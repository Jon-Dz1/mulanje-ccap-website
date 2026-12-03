import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";
import { formatMalawiPhone, malawiPhoneCallHref } from "./lib/malawiPhone";

export const SITE = {
  shortName: "Mulanje Mission CCAP",
  legalName: "Church of Central Africa Presbyterian",
  tagline:
    "Worship rooted in Scripture, community shaped by grace, witness lived in faithful service.",
  city: "Mulanje",
  country: "Malawi",
  addressLines: ["Near Mulanje Mission Hospital", "Mulanje, Malawi"],
  phoneDisplay: "0997 219 958",
  /** Use digits only for tel: links */
  phoneTel: "+265997219958",
  email: "info@mulanjeccap.org",
  logoUrl: "/mulanje-mission-hospital-logo.jpg",
  sundayMorning: "English service: 6:00 AM – 8:00 AM; Chichewa service: 8:00 AM – 10:00 AM",
  midweekStudy: "Wednesday prayer: time announced",
  /** Update with your parish’s official social URLs */
  social: {
    facebook: "https://www.facebook.com/",
    youtube: "https://www.youtube.com/",
  },
} as const;

export type SiteContent = {
  shortName: string;
  legalName: string;
  tagline: string;
  city: string;
  country: string;
  addressLines: string[];
  phoneDisplay: string;
  phoneTel: string;
  email: string;
  logoUrl: string;
  sundayMorning: string;
  midweekStudy: string;
  social: {
    facebook: string;
    youtube: string;
  };
};

export function useSiteSettings(): SiteContent {
  const [site, setSite] = useState<SiteContent>({ ...SITE, addressLines: [...SITE.addressLines] });
  useEffect(() => {
    fetch(apiUrl("/api/public/settings"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("settings")))
      .then((data: { items: { key: string; value: string }[] }) => {
        const values = Object.fromEntries(data.items.map((item) => [item.key, item.value]));
        const addressLines = (values.address ?? "")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line && !/\[[^\]]+\]/.test(line) && !/^Mulanje,\s*Malawi$/i.test(line));
        setSite((current) => ({
          ...current,
          shortName: values.shortName && ![
            "Mulanje CCAP",
            "Mulanje Mission",
            "Mulanje Mission CCAP Church",
          ].includes(values.shortName.trim())
            ? values.shortName
            : current.shortName,
          legalName: values.legalName && values.legalName !== "Church of Central Africa Presbyterian — Mulanje congregation" ? values.legalName : current.legalName,
          tagline: values.tagline || current.tagline,
          city: values.city || current.city,
          country: values.country || current.country,
          addressLines: addressLines.length > 0 ? addressLines : current.addressLines,
          phoneDisplay: values.phoneDisplay ? formatMalawiPhone(values.phoneDisplay) : current.phoneDisplay,
          phoneTel: values.phoneDisplay ? malawiPhoneCallHref(values.phoneDisplay) ?? values.phoneDisplay.replace(/[^+\d]/g, "") : current.phoneTel,
          email: values.email || current.email,
          logoUrl: values.logoUrl || current.logoUrl,
          social: {
            facebook: values.facebook ?? current.social.facebook,
            youtube: values.youtube ?? current.social.youtube,
          },
          sundayMorning: values.sundayMorning && values.sundayMorning !== "9:00 AM (confirm with parish bulletin)"
            ? values.sundayMorning
            : current.sundayMorning,
          midweekStudy: values.midweekStudy
            && !/as announced/i.test(values.midweekStudy)
            && !/^the parish announces the next gathering time\.$/i.test(values.midweekStudy.trim())
            && !/^Wednesday corporate prayer/i.test(values.midweekStudy.trim())
            ? values.midweekStudy
            : current.midweekStudy,
        }));
      })
      .catch(() => undefined);
  }, []);
  return site;
}
