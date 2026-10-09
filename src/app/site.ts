import { useEffect, useState } from "react";
import { apiUrl } from "@/lib/apiBase";

export const SITE = {
  shortName: "Mulanje Mission",
  legalName: "Church of Central Africa Presbyterian",
  tagline:
    "Worship rooted in Scripture, community shaped by grace, witness lived in faithful service.",
  city: "Mulanje",
  country: "Malawi",
  addressLines: ["Mulanje, Malawi"],
  phoneDisplay: "+265 997 219 958",
  /** Use digits only for tel: links */
  phoneTel: "+265997219958",
  email: "info@mulanjeccap.org",
  sundayMorning: "English service: 6:00 AM – 8:00 AM; Chichewa service: 8:00 AM – 10:00 AM",
  midweekStudy: "As announced (Bible study and prayer)",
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
  sundayMorning: string;
  midweekStudy: string;
  social: typeof SITE.social;
};

export function useSiteSettings(): SiteContent {
  const [site, setSite] = useState<SiteContent>({ ...SITE, addressLines: [...SITE.addressLines] });
  useEffect(() => {
    fetch(apiUrl("/api/public/settings"))
      .then((response) => response.ok ? response.json() : Promise.reject(new Error("settings")))
      .then((data: { items: { key: string; value: string }[] }) => {
        const values = Object.fromEntries(data.items.map((item) => [item.key, item.value]));
        setSite((current) => ({
          ...current,
          shortName: values.shortName && values.shortName !== "Mulanje CCAP" ? values.shortName : current.shortName,
          legalName: values.legalName && values.legalName !== "Church of Central Africa Presbyterian — Mulanje congregation" ? values.legalName : current.legalName,
          tagline: values.tagline || current.tagline,
          city: values.city || current.city,
          country: values.country || current.country,
          addressLines: values.address
            ? values.address.split(/\r?\n/).map((line) => line.trim()).filter((line) => line && !/\[[^\]]+\]/.test(line))
            : current.addressLines,
          phoneDisplay: values.phoneDisplay || current.phoneDisplay,
          phoneTel: values.phoneDisplay ? values.phoneDisplay.replace(/[^+\d]/g, "") : current.phoneTel,
          email: values.email || current.email,
          sundayMorning: values.sundayMorning && values.sundayMorning !== "9:00 AM (confirm with parish bulletin)"
            ? values.sundayMorning
            : current.sundayMorning,
          midweekStudy: values.midweekStudy || current.midweekStudy,
        }));
      })
      .catch(() => undefined);
  }, []);
  return site;
}
