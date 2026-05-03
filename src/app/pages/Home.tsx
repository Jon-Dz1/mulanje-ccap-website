import { Link } from "react-router";
import { Calendar, Heart, Users, BookOpen } from "lucide-react";
import { SITE } from "../site";

export default function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl mb-6">Welcome to {SITE.shortName}</h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100 max-w-3xl mx-auto">
              {SITE.tagline}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/about"
                className="bg-white text-blue-600 px-8 py-3 rounded-lg hover:bg-blue-50 transition-colors inline-block"
              >
                Learn More About Us
              </Link>
              <Link
                to="/prayer"
                className="bg-blue-500 text-white px-8 py-3 rounded-lg hover:bg-blue-400 transition-colors inline-block"
              >
                Submit Prayer Request
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Service Times */}
      <section className="bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl mb-2">Join Us for Worship</h2>
            <p className="text-slate-600">Everyone is welcome</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="bg-blue-50 p-6 rounded-lg text-center md:col-span-2">
              <h3 className="text-xl mb-2">Sunday worship</h3>
              <p className="text-3xl text-blue-600 mb-2">{SITE.sundayMorning}</p>
              <p className="text-slate-600">
                Join us in {SITE.city}. Full details appear in the parish bulletin and announcements.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Link to="/sermons" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <BookOpen className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Latest Sermons</h3>
              <p className="text-slate-600 text-sm">Listen to recent messages and teachings</p>
            </Link>
            <Link to="/events" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Calendar className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Upcoming Events</h3>
              <p className="text-slate-600 text-sm">See what's happening at our church</p>
            </Link>
            <Link to="/ministries" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Users className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Ministries</h3>
              <p className="text-slate-600 text-sm">Find a ministry that fits your calling</p>
            </Link>
            <Link to="/give" className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
              <Heart className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Give</h3>
              <p className="text-slate-600 text-sm">Support our mission and ministry</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Welcome Message */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-6">A Place to Call Home</h2>
          <p className="text-lg text-slate-700 mb-4">
            Whether you have worshiped with us for years or are stepping into a Presbyterian congregation for the first time,
            you will find teaching grounded in Scripture, reverent worship, and a fellowship that strives to honour Christ together in {SITE.city}.
          </p>
          <p className="text-lg text-slate-700">
            Come as you are, and experience the transforming power of God's love.
          </p>
        </div>
      </section>
    </div>
  );
}
