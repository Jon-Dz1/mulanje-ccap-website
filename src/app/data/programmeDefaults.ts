export type ProgrammePhoto = { src: string; alt: string };
export type ProgrammePerson = {
  role: string;
  name: string;
  imageUrl: string;
  bio: string;
  contactEmail?: string;
  contactPhone?: string;
  showContactDetails?: boolean;
};

export type ProgrammePageContent = {
  id?: string;
  slug: string;
  updateTag: string;
  title: string;
  summary: string;
  image: string;
  status: "Active" | "Coming Soon" | "Completed";
  subtitle: string;
  description: string[];
  storyHeading: string;
  story: string[];
  audience: string;
  approachHeading: string;
  approach: string[];
  photos: ProgrammePhoto[];
  teamIntro: string;
  team: ProgrammePerson[];
  spotlightText: string[];
  showOnHome: boolean;
  published: boolean;
  sortOrder: number;
};

const widowsPhotos = [
  { src: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&h=650&fit=crop&q=80", alt: "Women working together around a table" },
  { src: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=900&h=650&fit=crop&q=80", alt: "A small group sharing ideas" },
  { src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=650&fit=crop&q=80", alt: "Community members gathered together" },
];

export const DEFAULT_PROGRAMME_PAGES: ProgrammePageContent[] = [
  {
    slug: "disability-inclusive-livelihoods",
    updateTag: "disability-empowerment",
    title: "Disability-Inclusive Livelihoods Programme",
    summary: "Faith, accessible learning, and practical livelihood support for people with disabilities in Mulanje.",
    image: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=900&h=650&fit=crop&q=80",
    status: "Active",
    subtitle: "Faith, practical skills, and community support for greater independence.",
    description: [
      "This programme walks alongside Deaf and visually impaired adults in the community through accessible Bible teaching, practical training, and support rooted in faith.",
      "Members are building skills, starting small businesses, and forming savings groups. The change is about more than income: it is about independence, belonging, and having a stronger voice in church and community life.",
    ],
    storyHeading: "Learning, faith and opportunity",
    story: [
      "Deaf and visually impaired adults in Mulanje come together for accessible Bible teaching and practical livelihood training, building skills and opportunities to take part in community life.",
    ],
    audience: "Deaf and visually impaired women and men in the Mulanje community, ages 22 to 42, with accessible opportunities to learn, develop livelihoods, and participate in church and community life.",
    approachHeading: "How it works",
    approach: [
      "Accessible Bible teaching and learning shaped to support Deaf and visually impaired participants.",
      "Participants build livelihood skills, explore small business ideas, and learn through savings groups.",
      "Shared encouragement helps members grow confidence, independence, and participation.",
    ],
    photos: [
      { src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=650&fit=crop&q=80", alt: "Community members gathered together" },
      { src: "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=900&h=650&fit=crop&q=80", alt: "Participants sharing ideas" },
      { src: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=900&h=650&fit=crop&q=80", alt: "A group working together" },
    ],
    teamIntro: "Contact the parish office to reach the programme team.",
    team: [
      { role: "Programme lead", name: "Mr Cosmas Khebo", imageUrl: "/media/news-1795356580241-d36597f2-cc39-42f0-b35b-20df3f20613e.jpg", bio: "Coordinates programme activities and participant enquiries." },
      { role: "Training facilitator", name: "Mrs Getrude Mayo", imageUrl: "/media/news-1795356624654-2da6e33d-0be8-4898-8226-62691f3606d9.jpg", bio: "Supports sign-language interpretation and accessible participation in programme activities." },
    ],
    spotlightText: [
      "More than a Sunday class, this programme helps Deaf and visually impaired members in our community build real skills, start small businesses, and gain independence through faith and practical training.",
      "From sign-language Bible teaching to savings groups and small business support, members are growing stronger together spiritually and economically.",
    ],
    showOnHome: true,
    published: true,
    sortOrder: 1,
  },
  {
    slug: "widows-enterprise-groups",
    updateTag: "widows-enterprise-groups",
    title: "Widows' Enterprise Groups",
    summary: "Widows form groups and receive start-up money to run small businesses that support their families.",
    image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900&h=650&fit=crop&q=80",
    status: "Active",
    subtitle: "Widows form groups and receive start-up money to run small businesses that support their families.",
    description: ["Widows form enterprise groups and receive start-up support to build small businesses that strengthen family livelihoods."],
    storyHeading: "Small businesses, shared strength",
    story: [
      "Across Mulanje, widows build livelihood plans as members of enterprise groups that meet to agree priorities, share practical experience, and support one another through the week.",
      "A group chooses the businesses it wants to run, keeps progress visible to its members, and uses start-up support to turn shared plans into income.",
    ],
    audience: "Widows and women in the Mulanje community who are interested in building or strengthening a livelihood through shared enterprise and group support.",
    approachHeading: "How it works",
    approach: [
      "Widows form groups and agree on the small businesses they want to run.",
      "Group members receive start-up money to put their business plans into action.",
      "Members work together to build income that helps support their families.",
    ],
    photos: widowsPhotos,
    teamIntro: "Contact the parish office to reach the programme team.",
    team: [
      { role: "Programme lead", name: "Mrs Marry Brown", imageUrl: "/media/news-1795438515235-c10db57f-80fb-4295-9f03-03eb15851364.jpg", bio: "Coordinates group activities and participant enquiries." },
      { role: "Training facilitator", name: "Mr Kajoti Kelvin", imageUrl: "/media/news-1795438548293-31164f65-f198-4af5-ae11-c0ece9146d3f.jpg", bio: "Supports enterprise learning and practical business skills." },
    ],
    spotlightText: ["Widows form groups and receive start-up money to run small businesses that support their families."],
    showOnHome: false,
    published: true,
    sortOrder: 2,
  },
  {
    slug: "beekeeping-training",
    updateTag: "beekeeping-training",
    title: "Beekeeping Training",
    summary: "Groups are trained to start beekeeping together as a source of group income.",
    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=900&h=650&fit=crop&q=80",
    status: "Active",
    subtitle: "Groups are trained to start beekeeping together as a source of group income.",
    description: ["Community groups receive practical beekeeping training and begin managing hives as a shared source of income."],
    storyHeading: "Hives, honey and shared income",
    story: [
      "Practical training starts with the daily care of hives: choosing a safe site, inspecting frames, recognizing healthy colonies, and preparing for the next season.",
      "Each group sets a routine for maintaining its hives, records what it learns, and makes decisions about harvesting and using the honey.",
    ],
    audience: "Farmers and community members interested in learning about beekeeping and exploring honey production as a livelihood opportunity.",
    approachHeading: "How it works",
    approach: [
      "Groups receive training in beekeeping and hive care.",
      "Members work together to start and manage their beekeeping activity.",
      "The group produces honey as a shared source of income.",
    ],
    photos: [
      { src: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=900&h=650&fit=crop&q=80", alt: "Honeycomb in a beehive" },
      { src: "https://images.unsplash.com/photo-1471943311424-646960669fbc?w=900&h=650&fit=crop&q=80", alt: "Bees gathering on honeycomb" },
      { src: "https://images.unsplash.com/photo-1599940824399-b87987ceb72a?w=900&h=650&fit=crop&q=80", alt: "Honey prepared for harvest" },
    ],
    teamIntro: "",
    team: [
      { role: "Programme lead", name: "Mrs Enelesi Tchayi", imageUrl: "", bio: "Coordinates beekeeping group activities and participant enquiries." },
      { role: "Training facilitator", name: "Mr Abakasi Faluku", imageUrl: "", bio: "Supports practical hive care and beekeeping training." },
    ],
    spotlightText: ["Groups are trained to start beekeeping together as a source of group income."],
    showOnHome: false,
    published: true,
    sortOrder: 3,
  },
  {
    slug: "community-initiatives",
    updateTag: "community-initiatives",
    title: "More programmes in development",
    summary: "New community initiatives are being prepared. Details will be shared as plans are confirmed.",
    image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=900&h=650&fit=crop&q=80",
    status: "Coming Soon",
    subtitle: "New community initiatives are being prepared for the future.",
    description: ["Additional community initiatives are being developed. Details will be shared here as each programme is ready to welcome participants."],
    storyHeading: "New initiatives for our community",
    story: [
      "Mulanje Mission CCAP is developing additional programmes in response to community needs and opportunities. Details will be shared here as plans are confirmed.",
      "This page will be updated with programme information, participation details, and ways to get involved when the initiative is ready.",
    ],
    audience: "Programme audiences and participation details will be announced once the upcoming initiatives are confirmed.",
    approachHeading: "How it works",
    approach: [
      "Listen to community needs and identify opportunities.",
      "Develop programme plans with local knowledge and appropriate partners.",
      "Share confirmed details and participation information on this page.",
    ],
    photos: [
      { src: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=900&h=650&fit=crop&q=80", alt: "Farmland and fields" },
      { src: "https://images.unsplash.com/photo-1509099836639-18ba1795216d?w=900&h=650&fit=crop&q=80", alt: "Community members meeting outdoors" },
      { src: "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=900&h=650&fit=crop&q=80", alt: "People gathered together in a community setting" },
    ],
    teamIntro: "Names and portraits will be added once confirmed by the parish. Contact the office for current programme and training contacts.",
    team: [
      { role: "Programme lead", name: "To be announced", imageUrl: "", bio: "A lead will be named when the upcoming programme is confirmed." },
      { role: "Training provider", name: "To be announced", imageUrl: "", bio: "Training details and providers will be shared when the programme is ready." },
    ],
    spotlightText: [],
    showOnHome: false,
    published: true,
    sortOrder: 4,
  },
];
