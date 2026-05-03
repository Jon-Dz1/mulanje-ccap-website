import { Heart, CreditCard, Building, Smartphone, TrendingUp } from "lucide-react";
import { SITE } from "../site";

export default function Give() {
  return (
    <div>
      {/* Page Header */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl mb-4">Give</h1>
          <p className="text-xl text-blue-100">Supporting God's work through generous giving</p>
        </div>
      </section>

      {/* Why Give */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <Heart className="w-16 h-16 text-blue-600 mx-auto mb-4" />
            <h2 className="text-3xl mb-4">Why We Give</h2>
            <p className="text-lg text-slate-700">
              Giving is an act of worship and gratitude for what God has done in our lives. Your generosity helps us fulfill our mission to reach our community and the world with the gospel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🏛️</span>
              </div>
              <h3 className="text-xl mb-2">Local Ministry</h3>
              <p className="text-slate-600 text-sm">Supporting worship services, programs, and church operations</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🌍</span>
              </div>
              <h3 className="text-xl mb-2">Global Missions</h3>
              <p className="text-slate-600 text-sm">Reaching people around the world with the gospel message</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🤝</span>
              </div>
              <h3 className="text-xl mb-2">Community Outreach</h3>
              <p className="text-slate-600 text-sm">Serving those in need through compassion and practical help</p>
            </div>
          </div>
        </div>
      </section>

      {/* Ways to Give */}
      <section className="bg-slate-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl mb-12 text-center">Ways to Give</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <CreditCard className="w-10 h-10 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Online</h3>
              <p className="text-slate-600 text-sm mb-4">Give securely online using your credit or debit card</p>
              <button className="bg-blue-600 text-white px-4 py-2 rounded w-full hover:bg-blue-700 transition-colors">
                Give Now
              </button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <Smartphone className="w-10 h-10 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Text to Give</h3>
              <p className="text-slate-600 text-sm mb-4">Text GIVE to (555) 123-4567 to give via mobile</p>
              <button className="bg-slate-100 text-slate-700 px-4 py-2 rounded w-full hover:bg-slate-200 transition-colors">
                Learn More
              </button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <Building className="w-10 h-10 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">In Person</h3>
              <p className="text-slate-600 text-sm mb-4">Place your offering in the collection during Sunday services</p>
              <button className="bg-slate-100 text-slate-700 px-4 py-2 rounded w-full hover:bg-slate-200 transition-colors">
                Service Times
              </button>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm">
              <TrendingUp className="w-10 h-10 text-blue-600 mb-4" />
              <h3 className="text-xl mb-2">Recurring</h3>
              <p className="text-slate-600 text-sm mb-4">Set up automatic recurring donations online</p>
              <button className="bg-slate-100 text-slate-700 px-4 py-2 rounded w-full hover:bg-slate-200 transition-colors">
                Set Up
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Online Giving Form */}
      <section className="bg-white py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 p-8 rounded-lg">
            <h2 className="text-3xl mb-6 text-center">Give Online</h2>
            <form className="space-y-6">
              <div>
                <label className="block text-sm mb-2 text-slate-700">Select Amount</label>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <button type="button" className="border-2 border-slate-300 rounded-lg py-3 hover:border-blue-600 hover:bg-blue-50 transition-colors">
                    $25
                  </button>
                  <button type="button" className="border-2 border-slate-300 rounded-lg py-3 hover:border-blue-600 hover:bg-blue-50 transition-colors">
                    $50
                  </button>
                  <button type="button" className="border-2 border-slate-300 rounded-lg py-3 hover:border-blue-600 hover:bg-blue-50 transition-colors">
                    $100
                  </button>
                </div>
                <input
                  type="number"
                  placeholder="Other amount"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm mb-2 text-slate-700">Giving Frequency</label>
                <select className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option>One-time</option>
                  <option>Weekly</option>
                  <option>Monthly</option>
                </select>
              </div>

              <div>
                <label className="block text-sm mb-2 text-slate-700">Designation (Optional)</label>
                <select className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
                  <option>General Fund</option>
                  <option>Missions</option>
                  <option>Building Fund</option>
                  <option>Youth Ministry</option>
                  <option>Children's Ministry</option>
                  <option>Benevolence</option>
                </select>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-slate-700">
                  <strong>Note:</strong> This is a demonstration form. To set up real online giving, you would integrate with a payment processor like Stripe, PayPal, or a church management system like Planning Center Giving or Pushpay.
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Continue to Payment
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Impact Statement */}
      <section className="bg-blue-600 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl mb-4">Your Impact</h2>
          <p className="text-xl text-blue-100 mb-8">
            Offerings fuel Word and sacrament each Sunday, pastoral care throughout the week, training for elders and lay leaders,
            Christian education, building upkeep, mercy work in {SITE.city}, and commitments made through wider CCAP structures.
          </p>
          <p className="text-blue-100">
            Thank you for supporting Christ&apos;s work through {SITE.shortName}.
          </p>
        </div>
      </section>

      {/* Records */}
      <section className="bg-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 p-6 rounded-lg">
            <h3 className="text-xl mb-3">Statements and receipts</h3>
            <p className="text-slate-700 text-sm">
              Tithes and freewill gifts are stewarded through the treasurer and audited according to parish and synod guidelines.
              If you require an annual summary for personal records or auditing, inform the treasurer or church clerk—the session can
              provide written acknowledgement consistent with Malawi law and CCAP protocols.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
