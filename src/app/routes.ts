import { createBrowserRouter, redirect } from "react-router";
import RootLayout from "./components/RootLayout";
import Home from "./pages/Home";
import About from "./pages/About";
import Sermons from "./pages/Sermons";
import Events from "./pages/Events";
import Ministries from "./pages/Ministries";
import MinistryDetail from "./pages/MinistryDetail";
import DisabilityEmpowerment from "./pages/DisabilityEmpowerment";
import Programmes from "./pages/Programmes";
import Give from "./pages/Give";
import Contact from "./pages/Contact";
import ContactLeader from "./pages/ContactLeader";
import JoinMinistry from "./pages/JoinMinistry";
import PrayerRequest from "./pages/PrayerRequest";
import NotFound from "./pages/NotFound";
import Leadership from "./pages/Leadership";
import Gallery from "./pages/Gallery";
import AdminShell from "./admin/AdminShell";
import AdminLogin from "./admin/AdminLogin";
import AdminGate from "./admin/AdminGate";
import AdminLayout from "./admin/AdminLayout";
import AdminDashboard from "./admin/AdminDashboard";
import AdminSermons from "./admin/AdminSermons";
import AdminPrayers from "./admin/AdminPrayers";
import AdminEvents from "./admin/AdminEvents";
import AdminLeadership from "./admin/AdminLeadership";
import AdminSettings from "./admin/AdminSettings";
import AdminMinistries from "./admin/AdminMinistries";
import AdminProgrammes from "./admin/AdminProgrammes";
import AdminGallery from "./admin/AdminGallery";
import AdminPages from "./admin/AdminPages";
import AdminContacts from "./admin/AdminContacts";
import AdminNews from "./admin/AdminNews";
import AdminAnnouncements from "./admin/AdminAnnouncements";
import News from "./pages/News";
import NewsDetail from "./pages/NewsDetail";
import Institutions from "./pages/Institutions";
import InstitutionDetail from "./pages/InstitutionDetail";
import AdminInstitutions from "./admin/AdminInstitutions";
import Updates from "./pages/Updates";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: Home },
      { path: "about", Component: About },
      { path: "leadership", Component: Leadership },
      { path: "sermons", Component: Sermons },
      { path: "events", Component: Events },
      { path: "ministries", Component: Ministries },
      { path: "programmes", Component: Programmes },
      { path: "programmes/disability-inclusive-livelihoods", Component: DisabilityEmpowerment },
      { path: "ministries/disability-empowerment", loader: () => redirect("/programmes/disability-inclusive-livelihoods") },
      { path: "ministries/:ministrySlug", Component: MinistryDetail },
      { path: "gallery", Component: Gallery },
      { path: "gallery/:folderSlug", Component: Gallery },
      { path: "give", Component: Give },
      { path: "contact", Component: Contact },
      { path: "contact-leader", Component: ContactLeader },
      { path: "join-ministry", Component: JoinMinistry },
      { path: "prayer", Component: PrayerRequest },
      { path: "news", Component: News },
      { path: "news/:slug", Component: NewsDetail },
      { path: "programmes/disability-inclusive-livelihoods/news/:slug", Component: NewsDetail },
      { path: "updates", Component: Updates },
      { path: "institutions", Component: Institutions },
      { path: "institutions/:institutionSlug", Component: InstitutionDetail },
      { path: "*", Component: NotFound },
    ],
  },
  {
    path: "/admin",
    Component: AdminShell,
    children: [
      { path: "login", Component: AdminLogin },
      {
        Component: AdminGate,
        children: [
          {
            Component: AdminLayout,
            children: [
              { index: true, Component: AdminDashboard },
              { path: "sermons", Component: AdminSermons },
              { path: "prayers", Component: AdminPrayers },
              { path: "events", Component: AdminEvents },
              { path: "leadership", Component: AdminLeadership },
              { path: "settings", Component: AdminSettings },
              { path: "ministries", Component: AdminMinistries },
              { path: "programmes", Component: AdminProgrammes },
              { path: "institutions", Component: AdminInstitutions },
              { path: "gallery", Component: AdminGallery },
              { path: "pages", Component: AdminPages },
              { path: "contacts", Component: AdminContacts },
              { path: "news", Component: AdminNews },
              { path: "announcements", Component: AdminAnnouncements },
            ],
          },
        ],
      },
    ],
  },
]);
