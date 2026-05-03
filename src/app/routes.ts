import { createBrowserRouter } from "react-router";
import RootLayout from "./components/RootLayout";
import Home from "./pages/Home";
import About from "./pages/About";
import Sermons from "./pages/Sermons";
import Events from "./pages/Events";
import Ministries from "./pages/Ministries";
import Give from "./pages/Give";
import Contact from "./pages/Contact";
import PrayerRequest from "./pages/PrayerRequest";
import NotFound from "./pages/NotFound";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: Home },
      { path: "about", Component: About },
      { path: "sermons", Component: Sermons },
      { path: "events", Component: Events },
      { path: "ministries", Component: Ministries },
      { path: "give", Component: Give },
      { path: "contact", Component: Contact },
      { path: "prayer", Component: PrayerRequest },
      { path: "*", Component: NotFound },
    ],
  },
]);
