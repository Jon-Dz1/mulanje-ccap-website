import { Calendar, MapPin, Clock, Users } from "lucide-react";

export default function Events() {
  const upcomingEvents = [
    {
      id: 1,
      title: "Youth Spring Retreat",
      date: "May 15-17, 2026",
      time: "Friday 6:00 PM - Sunday 3:00 PM",
      location: "Mountain View Camp",
      description: "A weekend getaway for youth grades 6-12 filled with worship, games, and spiritual growth.",
      category: "Youth",
    },
    {
      id: 2,
      title: "Community Service Day",
      date: "May 10, 2026",
      time: "9:00 AM - 3:00 PM",
      location: "Various Locations",
      description: "Join us as we serve our community through various outreach projects.",
      category: "Outreach",
    },
    {
      id: 3,
      title: "Women's Bible Study",
      date: "Every Tuesday",
      time: "10:00 AM - 11:30 AM",
      location: "Church Fellowship Hall",
      description: "Weekly gathering for women to study God's Word and build meaningful relationships.",
      category: "Women",
    },
    {
      id: 4,
      title: "Men's Prayer Breakfast",
      date: "First Saturday of Month",
      time: "7:30 AM - 9:00 AM",
      location: "Church Dining Room",
      description: "Monthly gathering for men to share breakfast, fellowship, and pray together.",
      category: "Men",
    },
    {
      id: 5,
      title: "Family Movie Night",
      date: "May 23, 2026",
      time: "6:00 PM - 8:30 PM",
      location: "Church Sanctuary",
      description: "Bring the whole family for a fun evening of movies, popcorn, and fellowship.",
      category: "Family",
    },
    {
      id: 6,
      title: "Worship Night",
      date: "May 30, 2026",
      time: "7:00 PM - 9:00 PM",
      location: "Church Sanctuary",
      description: "An evening dedicated to worship, prayer, and experiencing God's presence.",
      category: "Worship",
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">Upcoming Events</h1>
          <p className="text-xl text-blue-100">Join us for worship, fellowship, and service</p>
        </div>
      </section>

      {/* Featured Event */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-gradient-to-br from-blue-600 to-blue-800 text-white p-8 md:p-12 rounded-lg">
            <div className="flex items-center gap-2 mb-4">
              <span className="bg-white text-blue-600 px-3 py-1 rounded-full text-sm">Featured Event</span>
            </div>
            <h2 className="text-3xl md:text-4xl mb-4">Youth Spring Retreat</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="flex items-center gap-2">
                <Calendar size={20} />
                <span>May 15-17, 2026</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock size={20} />
                <span>Fri 6PM - Sun 3PM</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={20} />
                <span>Mountain View Camp</span>
              </div>
            </div>
            <p className="text-blue-100 mb-6 text-lg">
              A transformative weekend getaway for youth grades 6-12. Join us for worship, outdoor activities, small group discussions, and an opportunity to grow closer to God and each other.
            </p>
            <button className="bg-white text-blue-600 px-6 py-3 rounded-lg hover:bg-blue-50 transition-colors">
              Register Now
            </button>
          </div>
        </div>
      </section>

      {/* Events Grid */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-8 text-center">All Events</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.slice(1).map((event) => (
              <div key={event.id} className="bg-white p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                <div className="mb-3">
                  <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">{event.category}</span>
                </div>
                <h3 className="text-xl mb-3">{event.title}</h3>
                <div className="space-y-2 mb-4">
                  <div className="flex items-start gap-2 text-sm text-slate-700">
                    <Calendar size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{event.date}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm text-slate-700">
                    <Clock size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{event.time}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm text-slate-700">
                    <MapPin size={16} className="mt-0.5 flex-shrink-0" />
                    <span>{event.location}</span>
                  </div>
                </div>
                <p className="text-slate-600 text-sm mb-4">{event.description}</p>
                <button className="text-blue-600 hover:text-blue-700">Learn More →</button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Calendar CTA */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Calendar className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <h2 className="text-3xl mb-4">Stay Connected</h2>
          <p className="text-lg text-slate-700 mb-6">
            Don't miss out on upcoming events and activities. Subscribe to our calendar to receive updates and reminders.
          </p>
          <button className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors">
            Subscribe to Calendar
          </button>
        </div>
      </section>
    </div>
  );
}
