export type ProgrammePerson = {
  role: string;
  name: string;
  imageUrl?: string;
  bio: string;
  contactEmail?: string;
  contactPhone?: string;
  showContactDetails?: boolean;
};

export const PROGRAMME_PEOPLE: Record<string, ProgrammePerson[]> = {
  "disability-inclusive-livelihoods": [
    {
      role: "Programme lead",
      name: "Mr Cosmas Khebo",
      imageUrl: "/media/news-1795356580241-d36597f2-cc39-42f0-b35b-20df3f20613e.jpg",
      bio: "Coordinates programme activities and participant enquiries.",
    },
    {
      role: "Training facilitator",
      name: "Mrs Getrude Mayo",
      imageUrl: "/media/news-1795356624654-2da6e33d-0be8-4898-8226-62691f3606d9.jpg",
      bio: "Supports sign-language interpretation and accessible participation in programme activities.",
    },
  ],
  "widows-enterprise-groups": [
    {
      role: "Programme lead",
      name: "Mrs Marry Brown",
      imageUrl: "/media/news-1795438515235-c10db57f-80fb-4295-9f03-03eb15851364.jpg",
      bio: "Coordinates group activities and participant enquiries.",
    },
    {
      role: "Training facilitator",
      name: "Mr Kajoti Kelvin",
      imageUrl: "/media/news-1795438548293-31164f65-f198-4af5-ae11-c0ece9146d3f.jpg",
      bio: "Supports enterprise learning and practical business skills.",
    },
  ],
  "beekeeping-training": [
    {
      role: "Programme lead",
      name: "Mrs Enelesi Tchayi",
      imageUrl: "",
      bio: "Coordinates beekeeping group activities and participant enquiries.",
    },
    {
      role: "Training facilitator",
      name: "Mr Abakasi Faluku",
      imageUrl: "",
      bio: "Supports practical hive care and beekeeping training.",
    },
  ],
  "community-initiatives": [
    {
      role: "Programme lead",
      name: "To be announced",
      bio: "A lead will be named when the upcoming programme is confirmed.",
    },
    {
      role: "Training provider",
      name: "To be announced",
      bio: "Training details and providers will be shared when the programme is ready.",
    },
  ],
};
