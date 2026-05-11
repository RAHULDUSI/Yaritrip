import { useState, useEffect } from "react";
import {
  FaSearch,
  FaTimes,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaUsers,
  FaCreditCard,
  FaDownload,
} from "react-icons/fa";
import api from "../services/api";

const Bookings = () => {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 10;

  // FETCH BOOKINGS FROM BACKEND
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const res = await api.get("/admin/bookings");

        const formatted = (res.data || []).map((b, i) => ({
          ...b,
          shortId: `#YT-${8821 + i}`,
          displayStatus: normalizeStatus(b.status),
          rawStatus: b.status,
        }));

        setBookings(formatted);
      } catch (err) {
        console.error("Booking API error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  useEffect(() => {
    if (selectedBooking) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedBooking]);

  const normalizeStatus = (status) => {
    if (!status) return "Pending";
    const s = status.toUpperCase();
    if (s === "CONFIRMED") return "Confirmed";
    if (s === "CANCELLED") return "Cancelled";
    if (s === "REFUNDED") return "Refunded";
    if (s === "PAYMENT_PENDING") return "Pending";
    if (s === "CREATED") return "Pending";
    return "Pending";
  };

  // FILTER + SEARCH
  const filtered = bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchesSearch =
      (b.user || "").toLowerCase().includes(q) ||
      (b.shortId || "").toLowerCase().includes(q) ||
      (b.destination || "").toLowerCase().includes(q) ||
      (b.bookingRef || "").toLowerCase().includes(q);

    const matchesFilter = filter === "All" || b.displayStatus === filter;

    return matchesSearch && matchesFilter;
  });

  // PAGINATION
  const totalPages = Math.ceil(filtered.length / perPage);
  const paginated = filtered.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage,
  );

  // CANCEL BOOKING (Admin)
  const handleCancel = async (booking) => {
    if (!booking.bookingUuid) return;
    if (
      !window.confirm(`Cancel booking ${booking.shortId} for ${booking.user}?`)
    )
      return;

    setCancelLoading(true);
    try {
      await api.post(`/admin/bookings/${booking.bookingUuid}/refund`);

      setBookings((prev) =>
        prev.map((b) =>
          b.bookingUuid === booking.bookingUuid
            ? {
                ...b,
                status: "REFUNDED",
                displayStatus: "Refunded",
                rawStatus: "REFUNDED",
              }
            : b,
        ),
      );

      if (selectedBooking?.bookingUuid === booking.bookingUuid) {
        setSelectedBooking((prev) => ({
          ...prev,
          status: "REFUNDED",
          displayStatus: "Refunded",
          rawStatus: "REFUNDED",
        }));
      }
    } catch (err) {
      console.error("Cancel failed:", err);
      alert("Failed to cancel booking.");
    } finally {
      setCancelLoading(false);
    }
  };

  // Calculate payment breakdown
  const getPaymentBreakdown = (amount) => {
    const total = Number(amount || 0);
    const taxes = Math.round(total * 0.08);
    const base = total - taxes;
    return { base, taxes, total };
  };

  return (
    <div className="max-w-[1400px] relative">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">Bookings</h1>
        <p className="text-gray-500 text-sm">
          Manage and monitor all customer travel reservations.
        </p>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">
              Search Booking
            </p>
            <div className="relative">
              <FaSearch className="absolute top-3 left-3 text-gray-400 text-sm" />
              <input
                type="text"
                placeholder="Search by ID or Customer..."
                className="pl-9 pr-4 py-2 w-[260px] border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <p className="text-xs text-gray-400 uppercase tracking-wider font-medium">
              Status
            </p>
            <select
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider">
              <th className="px-6 py-3 text-left">Booking ID</th>
              <th className="px-4 py-3 text-left">Customer</th>
              <th className="px-4 py-3 text-left">Destination</th>
              <th className="px-4 py-3 text-left">Travel Dates</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  Loading bookings...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400">
                  No bookings found
                </td>
              </tr>
            ) : (
              paginated.map((b) => (
                <tr
                  key={b.shortId + b.bookingUuid}
                  className="border-t border-gray-100 hover:bg-blue-50/30 transition-colors cursor-pointer"
                  onClick={() => setSelectedBooking(b)}
                >
                  <td className="px-6 py-4">
                    <span className="text-blue-600 font-medium">
                      {b.shortId}
                    </span>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {(b.user || "U").charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{b.user}</p>
                        <p className="text-xs text-gray-400">
                          {b.userEmail || ""}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-gray-600">
                    {b.destination || "N/A"}
                  </td>

                  <td className="px-4 py-4 text-gray-500 text-sm">
                    {b.date || "N/A"}
                  </td>

                  <td className="px-4 py-4 text-center">
                    <StatusBadge status={b.displayStatus} />
                  </td>

                  <td className="px-4 py-4 text-right font-semibold text-gray-800">
                    ₹{Number(b.amount || 0).toLocaleString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* PAGINATION */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <span>
            Showing {Math.min((currentPage - 1) * perPage + 1, filtered.length)}
            -{Math.min(currentPage * perPage, filtered.length)} of{" "}
            {filtered.length} results
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                &lt;
              </button>
              {Array.from(
                { length: Math.min(totalPages, 5) },
                (_, i) => i + 1,
              ).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded text-sm ${
                    currentPage === page
                      ? "bg-blue-600 text-white"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                &gt;
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============ BOOKING DETAILS DRAWER ============ */}
      {selectedBooking && (
        <div className="fixed inset-0 z-[9999] flex overflow-hidden">
          {/* Backdrop */}
          <div
            className="flex-1 bg-black/40"
            onClick={() => setSelectedBooking(null)}
          />

          {/* Drawer */}
          <div className="w-[440px] max-w-full bg-white h-screen shadow-2xl relative flex flex-col min-h-0 animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="relative z-30 bg-white border-b border-gray-100 px-6 py-4 flex items-start justify-between shrink-0">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-gray-800">
                    Booking Details
                  </h2>

                  <StatusBadge status={selectedBooking.displayStatus} />
                </div>

                <p className="text-sm text-gray-400 mt-1">
                  ID: {selectedBooking.shortId}
                </p>
              </div>

              <button
                onClick={() => setSelectedBooking(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition shrink-0"
              >
                <FaTimes className="text-gray-400" />
              </button>
            </div>

            {/* CUSTOMER INFORMATION */}
            <div className="flex-1 min-h-0 overflow-y-auto [-webkit-overflow-scrolling:touch] overscroll-contain scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
              <div className="px-6 mb-6 pt-6">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">
                  Customer Information
                </p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-lg font-bold text-white shrink-0">
                    {(selectedBooking.user || "U").charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">
                      {selectedBooking.user}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                      <FaEnvelope className="text-gray-400" />
                      <span>{selectedBooking.userEmail || "N/A"}</span>
                    </div>
                    {selectedBooking.travellers?.[0]?.mobile && (
                      <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                        <FaPhone className="text-gray-400" />
                        <span>{selectedBooking.travellers[0].mobile}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* TRIP INFORMATION */}
              <div className="px-6 mb-6">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">
                  Trip Information
                </p>

                <div className="space-y-3">
                  {/* Destination */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                      <FaMapMarkerAlt className="text-blue-500 text-sm" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Destination</p>
                      <p className="font-medium text-gray-800">
                        {selectedBooking.destination || "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Package + Travelers */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-400">Package</p>
                      <p className="text-sm font-medium text-gray-700">
                        {selectedBooking.destination} Trip
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Travelers</p>
                      <p className="text-sm font-medium text-gray-700">
                        {(selectedBooking.adultCount || 0) +
                          (selectedBooking.childCount || 0)}{" "}
                        Persons
                      </p>
                    </div>
                  </div>

                  {/* Travel Dates */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center shrink-0">
                      <FaCalendarAlt className="text-green-500 text-sm" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-400">Travel Dates</p>
                      <p className="text-sm font-medium text-gray-700">
                        {selectedBooking.date || "N/A"}
                      </p>
                    </div>
                  </div>

                  {/* Destination Image Banner */}
                  <div className="relative rounded-xl overflow-hidden h-32 bg-gradient-to-br from-gray-200 to-gray-300">
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-white text-sm font-medium">
                      <FaMapMarkerAlt className="text-xs" />
                      {selectedBooking.destination || "Destination"}
                    </div>
                  </div>
                </div>
              </div>

              {/* PAYMENT SUMMARY */}
              <div className="px-6 mb-6">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">
                  Payment Summary
                </p>
                {(() => {
                  const { base, taxes, total } = getPaymentBreakdown(
                    selectedBooking.amount,
                  );
                  return (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Base Fare</span>
                        <span className="text-gray-800">
                          ₹{base.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Taxes & Fees</span>
                        <span className="text-gray-800">
                          ₹{taxes.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="border-t border-gray-100 pt-2 flex justify-between">
                        <span className="font-semibold text-gray-800">
                          Total Amount
                        </span>
                        <span className="font-bold text-lg text-gray-900">
                          ₹{total.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Payment Method Card */}
                {selectedBooking.displayStatus === "Confirmed" && (
                  <div className="mt-4 bg-green-50 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FaCreditCard className="text-green-600" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">
                          UPI Payment
                        </p>
                        <p className="text-xs text-gray-400">
                          Paid on {selectedBooking.date}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                      PAID
                    </span>
                  </div>
                )}
              </div>

              {/* TRAVELLER DETAILS */}
              {selectedBooking.travellers &&
                selectedBooking.travellers.length > 0 && (
                  <div className="px-6 mb-6">
                    <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">
                      Traveller Details
                    </p>
                    <div className="space-y-2">
                      {selectedBooking.travellers.map((t, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-semibold text-gray-600">
                              {(t.name || "T").charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-700">
                                {t.name}
                              </p>
                              <p className="text-xs text-gray-400">
                                {t.age ? `Age ${t.age}` : ""}{" "}
                                {t.gender ? `• ${t.gender}` : ""}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                              t.type === "ADULT"
                                ? "bg-blue-50 text-blue-600"
                                : "bg-yellow-50 text-yellow-600"
                            }`}
                          >
                            {t.type}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* BOOKING TIMELINE */}
              <div className="px-6 mb-6">
                <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-3">
                  Booking Timeline
                </p>
                <div className="relative pl-6 space-y-4">
                  {/* Vertical line */}
                  <div className="absolute left-[9px] top-1 bottom-1 w-0.5 bg-gray-200" />

                  <TimelineItem
                    label="Booking Created"
                    date={selectedBooking.date}
                    done
                  />
                  <TimelineItem
                    label="Payment Completed"
                    date={selectedBooking.date}
                    done={
                      selectedBooking.rawStatus === "CONFIRMED" ||
                      selectedBooking.rawStatus === "REFUNDED"
                    }
                  />
                  <TimelineItem
                    label={
                      selectedBooking.rawStatus === "REFUNDED"
                        ? "Booking Refunded"
                        : selectedBooking.rawStatus === "CANCELLED"
                          ? "Booking Cancelled"
                          : "Package Confirmed"
                    }
                    date={selectedBooking.date}
                    done={
                      selectedBooking.rawStatus === "CONFIRMED" ||
                      selectedBooking.rawStatus === "REFUNDED" ||
                      selectedBooking.rawStatus === "CANCELLED"
                    }
                    isLast
                  />
                </div>
              </div>

              {/* FOOTER ACTIONS */}
              <div className="px-6 pb-6 space-y-3">
                <button className="w-full py-3 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition flex items-center justify-center gap-2">
                  <FaDownload className="text-sm text-gray-400" />
                  Download Invoice
                </button>

                {(selectedBooking.displayStatus === "Confirmed" ||
                  selectedBooking.displayStatus === "Pending") && (
                  <button
                    onClick={() => handleCancel(selectedBooking)}
                    disabled={cancelLoading}
                    className="w-full py-3 text-red-500 text-sm font-medium hover:bg-red-50 rounded-xl transition"
                  >
                    {cancelLoading ? "Processing..." : "Cancel Booking"}
                  </button>
                )}

                {selectedBooking.displayStatus === "Refunded" && (
                  <p className="text-center text-sm text-gray-400">
                    This booking has been refunded
                  </p>
                )}

                {selectedBooking.displayStatus === "Cancelled" && (
                  <p className="text-center text-sm text-gray-400">
                    This booking has been cancelled
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============ HELPER COMPONENTS ============ */

const StatusBadge = ({ status }) => {
  const styles = {
    Confirmed: "bg-green-50 text-green-600 border-green-200",
    Pending: "bg-yellow-50 text-yellow-600 border-yellow-200",
    Cancelled: "bg-red-50 text-red-500 border-red-200",
    Refunded: "bg-blue-50 text-blue-600 border-blue-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border ${
        styles[status] || "bg-gray-100 text-gray-500 border-gray-200"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "Confirmed"
            ? "bg-green-500"
            : status === "Pending"
              ? "bg-yellow-500"
              : status === "Cancelled"
                ? "bg-red-400"
                : "bg-blue-500"
        }`}
      />
      {status}
    </span>
  );
};

const TimelineItem = ({ label, date, done, isLast }) => (
  <div className="relative flex items-start gap-3">
    {/* Dot */}
    <div
      className={`absolute -left-6 w-[18px] h-[18px] rounded-full flex items-center justify-center border-2 ${
        done ? "bg-blue-600 border-blue-600" : "bg-white border-gray-300"
      }`}
    >
      {done && <span className="text-white text-[8px]">✓</span>}
    </div>

    <div className="ml-1">
      <p
        className={`text-sm ${
          done ? "font-medium text-gray-800" : "text-gray-400"
        }`}
      >
        {label}
      </p>
      <p className="text-xs text-gray-400">{date || "N/A"}</p>
    </div>
  </div>
);

export default Bookings;
