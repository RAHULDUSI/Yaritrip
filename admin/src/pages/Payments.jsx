import { useState, useEffect } from "react";
import {
  FaSearch,
  FaDownload,
  FaTimes,
  FaCheckCircle,
  FaClock,
  FaUndo,
  FaTimesCircle,
  FaExclamationTriangle,
} from "react-icons/fa";
import api from "../services/api";

const Payments = () => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [paymentsData, setPaymentsData] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [refundModal, setRefundModal] = useState(null);
  const [refundLoading, setRefundLoading] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 10;

  // FETCH BOOKINGS FROM BACKEND
  useEffect(() => {
    const fetchPayments = async () => {
      try {
        setLoading(true);
        const res = await api.get("/admin/bookings");

        const formatted = res.data.map((b, i) => ({
          paymentId: `#TRX-${82910 + i}`,
          bookingId: b.id,
          bookingUuid: b.bookingUuid,
          bookingRef: b.bookingRef || "N/A",
          transactionId: b.transactionId || `TXN-${82910 + i}`,
          user: b.user || "User",
          userEmail: b.userEmail || "user@example.com",
          destination: b.destination || "N/A",
          amount: Number(b.amount || 0),
          method: "UPI Payment",
          date: b.date || "N/A",
          status: mapStatus(b.status),
          rawStatus: b.status,
        }));

        setPaymentsData(formatted);
      } catch (err) {
        console.error("Payments fetch error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchPayments();
  }, []);

  const mapStatus = (status) => {
    if (status === "CONFIRMED") return "Paid";
    if (status === "PAYMENT_PENDING" || status === "CREATED") return "Pending";
    if (status === "REFUNDED") return "Refunded";
    if (status === "CANCELLED") return "Failed";
    return "Pending";
  };

  // FILTER
  const filteredPayments = paymentsData.filter((p) => {
    const q = search.toLowerCase();
    const matchesSearch =
      p.user.toLowerCase().includes(q) ||
      p.destination.toLowerCase().includes(q) ||
      p.paymentId.toLowerCase().includes(q) ||
      p.bookingRef.toLowerCase().includes(q);

    const matchesStatus = statusFilter === "All" || p.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // PAGINATION
  const totalPages = Math.ceil(filteredPayments.length / perPage);
  const paginatedPayments = filteredPayments.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  // CALCULATIONS
  const totalRevenue = paymentsData
    .filter((p) => p.status === "Paid")
    .reduce((acc, p) => acc + p.amount, 0);

  const pendingAmount = paymentsData
    .filter((p) => p.status === "Pending")
    .reduce((acc, p) => acc + p.amount, 0);

  const refundedAmount = paymentsData
    .filter((p) => p.status === "Refunded")
    .reduce((acc, p) => acc + p.amount, 0);

  const successfulCount = paymentsData.filter((p) => p.status === "Paid").length;

  // REFUND HANDLER
  const handleRefund = async () => {
    if (!refundModal) return;
    setRefundLoading(true);
    try {
      await api.post(`/admin/bookings/${refundModal.bookingUuid}/refund`);

      setPaymentsData((prev) =>
        prev.map((p) =>
          p.bookingUuid === refundModal.bookingUuid
            ? { ...p, status: "Refunded", rawStatus: "REFUNDED" }
            : p
        )
      );

      setRefundModal(null);
      setSelectedPayment(null);
    } catch (err) {
      console.error("Refund failed:", err);
      alert("Refund failed. Only confirmed or cancelled bookings can be refunded.");
    } finally {
      setRefundLoading(false);
    }
  };

  // EXPORT
  const handleExport = async () => {
    try {
      const XLSX = await import("xlsx");
      const data = filteredPayments.map((p) => ({
        "Payment ID": p.paymentId,
        "Booking Ref": p.bookingRef,
        User: p.user,
        Email: p.userEmail,
        Destination: p.destination,
        Amount: p.amount,
        Method: p.method,
        Date: p.date,
        Status: p.status,
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Payments");
      XLSX.writeFile(wb, "YariTrip_Payments.xlsx");
    } catch {
      alert("Export failed");
    }
  };

  return (
    <div className="max-w-[1400px]">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">
          Payments Management
        </h1>
      </div>

      {/* FINANCIAL OVERVIEW */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-6 rounded-2xl mb-6">
        <h2 className="text-lg font-semibold mb-1">Financial Overview</h2>
        <p className="text-sm text-gray-500 mb-5">
          Track all booking payments, refunds, and transaction history across all
          platforms.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<FaCheckCircle className="text-green-500" />}
            title="Total Revenue"
            value={totalRevenue}
            color="green"
          />
          <StatCard
            icon={<FaClock className="text-yellow-500" />}
            title="Pending Payments"
            value={pendingAmount}
            color="yellow"
          />
          <StatCard
            icon={<FaUndo className="text-blue-500" />}
            title="Refunded Amount"
            value={refundedAmount}
            color="blue"
          />
          <StatCard
            icon={<FaCheckCircle className="text-emerald-500" />}
            title="Successful Transactions"
            value={successfulCount}
            isCount
            color="emerald"
          />
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-4 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <FaSearch className="absolute top-3 left-3 text-gray-400 text-sm" />
            <input
              placeholder="Search transactions, customers..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-4 py-2 w-[280px] border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
          >
            <option value="All">Status: All</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Refunded">Refunded</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition"
        >
          <FaDownload className="text-gray-400" /> Export Data
        </button>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-5 py-3 text-left">Payment ID</th>
              <th className="px-4 py-3 text-left">User</th>
              <th className="px-4 py-3 text-left">Destination</th>
              <th className="px-4 py-3 text-left">Amount</th>
              <th className="px-4 py-3 text-left">Method</th>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-400">
                  Loading payments...
                </td>
              </tr>
            ) : paginatedPayments.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-400">
                  No transactions found
                </td>
              </tr>
            ) : (
              paginatedPayments.map((p) => (
                <tr
                  key={p.paymentId + p.bookingUuid}
                  className="border-t border-gray-100 hover:bg-gray-50/50 transition-colors"
                >
                  <td className="px-5 py-4">
                    <p className="text-blue-600 font-medium text-sm">
                      {p.paymentId}
                    </p>
                    <p className="text-xs text-gray-400">Book: {p.bookingRef}</p>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-gray-300 to-gray-400 flex items-center justify-center text-xs font-semibold text-white">
                        {p.user?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800 text-sm">
                          {p.user}
                        </p>
                        <p className="text-xs text-gray-400">{p.userEmail}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4 text-gray-600">{p.destination}</td>

                  <td className="px-4 py-4 font-semibold text-gray-800">
                    ₹{p.amount.toLocaleString("en-IN")}
                  </td>

                  <td className="px-4 py-4 text-gray-600 text-sm">
                    {p.method}
                  </td>

                  <td className="px-4 py-4 text-gray-500 text-sm">{p.date}</td>

                  <td className="px-4 py-4 text-center">
                    <StatusBadge status={p.status} />
                  </td>

                  <td className="px-4 py-4 text-right">
                    <button
                      onClick={() => setSelectedPayment(p)}
                      className="text-blue-600 text-sm hover:underline"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* PAGINATION */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <span>
            Showing{" "}
            {Math.min((currentPage - 1) * perPage + 1, filteredPayments.length)}
            -{Math.min(currentPage * perPage, filteredPayments.length)} of{" "}
            {filteredPayments.length} transactions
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
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(
                (page) => (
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
                )
              )}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2 py-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                &gt;
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ============ TRANSACTION DETAILS MODAL ============ */}
      {selectedPayment && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[1000] p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-start p-6 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Transaction Details
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Payment ID: {selectedPayment.paymentId}
                </p>
              </div>
              <button
                onClick={() => setSelectedPayment(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <FaTimes className="text-gray-400" />
              </button>
            </div>

            {/* Amount Banner */}
            <div className="mx-6 p-4 bg-green-50 rounded-xl flex items-center justify-between mb-5">
              <div>
                <p className="text-xs text-green-600 font-semibold uppercase tracking-wider">
                  Total Amount
                </p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  ₹{selectedPayment.amount.toLocaleString("en-IN")}
                </p>
              </div>
              <StatusBadge status={selectedPayment.status} large />
            </div>

            {/* User & Booking Info */}
            <div className="px-6 mb-5">
              <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                👤 User & Booking Info
              </p>
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-sm font-bold text-white">
                    {selectedPayment.user?.charAt(0)?.toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800">
                      {selectedPayment.user}
                    </p>
                    <p className="text-xs text-gray-400">
                      {selectedPayment.userEmail}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p className="text-gray-500">
                    📋 Booking: {selectedPayment.bookingRef}
                  </p>
                  <p className="text-gray-500">
                    📍 {selectedPayment.destination}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Details Grid */}
            <div className="px-6 mb-5 grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-400">Payment Method</p>
                <p className="text-sm font-medium text-gray-700 mt-1">
                  {selectedPayment.method}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Transaction Ref</p>
                <p className="text-sm font-medium text-gray-700 mt-1">
                  {selectedPayment.transactionId}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Date & Time</p>
                <p className="text-sm font-medium text-gray-700 mt-1">
                  {selectedPayment.date}
                </p>
              </div>
            </div>

            {/* Payment Timeline */}
            <div className="px-6 mb-6">
              <p className="text-xs text-gray-400 mb-3 flex items-center gap-1">
                🕐 Payment Timeline
              </p>
              <div className="space-y-3">
                <TimelineStep
                  label="Booking Created"
                  date={selectedPayment.date}
                  done
                />
                <TimelineStep
                  label="Payment Initiated"
                  date={selectedPayment.date}
                  done
                />
                <TimelineStep
                  label={
                    selectedPayment.status === "Refunded"
                      ? "Payment Refunded"
                      : selectedPayment.status === "Paid"
                      ? "Payment Completed"
                      : selectedPayment.status === "Failed"
                      ? "Booking Cancelled"
                      : "Payment Pending"
                  }
                  date={selectedPayment.date}
                  done={selectedPayment.status !== "Pending"}
                  active
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-gray-100 px-6 py-4 flex items-center justify-between bg-gray-50">
              {(selectedPayment.status === "Paid" ||
                selectedPayment.status === "Failed") && (
                <button
                  onClick={() => setRefundModal(selectedPayment)}
                  className="text-red-500 text-sm font-medium hover:underline flex items-center gap-1"
                >
                  <FaUndo className="text-xs" /> Issue Refund
                </button>
              )}
              {selectedPayment.status === "Refunded" && (
                <span className="text-sm text-gray-400">Refund processed</span>
              )}
              {selectedPayment.status === "Pending" && (
                <span className="text-sm text-gray-400">Awaiting payment</span>
              )}

              <div className="flex items-center gap-3 ml-auto">
                <button
                  onClick={() => setSelectedPayment(null)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-100 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============ REFUND CONFIRMATION MODAL ============ */}
      {refundModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1100] p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-xl">
            {/* Icon */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <FaExclamationTriangle className="text-red-500" />
              </div>
              <h2 className="text-lg font-semibold text-gray-800">
                Issue Refund?
              </h2>
            </div>

            <p className="text-sm text-gray-600 mb-4">
              Are you sure you want to issue a full refund of{" "}
              <span className="font-semibold text-gray-800">
                ₹{refundModal.amount.toLocaleString("en-IN")}
              </span>{" "}
              to {refundModal.user}?
            </p>

            {/* Warning */}
            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-sm text-gray-600">
              <p>
                This action{" "}
                <span className="text-red-500 font-medium">cannot be undone</span>{" "}
                and will be processed immediately through the original payment
                method.
              </p>
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setRefundModal(null)}
                className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                disabled={refundLoading}
                className="px-5 py-2.5 bg-red-600 text-white rounded-xl text-sm hover:bg-red-700 transition disabled:opacity-60"
              >
                {refundLoading ? "Processing..." : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============ HELPER COMPONENTS ============ */

const StatCard = ({ icon, title, value, isCount, color }) => {
  const bgMap = {
    green: "bg-green-50",
    yellow: "bg-yellow-50",
    blue: "bg-blue-50",
    emerald: "bg-emerald-50",
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm flex items-start gap-4">
      <div
        className={`w-10 h-10 ${bgMap[color] || "bg-gray-50"} rounded-lg flex items-center justify-center`}
      >
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-400 uppercase tracking-wider">
          {title}
        </p>
        <h2 className="text-xl font-bold text-gray-800 mt-1">
          {isCount ? value.toLocaleString() : `₹${Number(value).toLocaleString("en-IN")}`}
        </h2>
      </div>
    </div>
  );
};

const StatusBadge = ({ status, large }) => {
  const styles = {
    Paid: "bg-green-50 text-green-600 border-green-200",
    Pending: "bg-yellow-50 text-yellow-600 border-yellow-200",
    Refunded: "bg-blue-50 text-blue-600 border-blue-200",
    Failed: "bg-red-50 text-red-500 border-red-200",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-medium rounded-full ${
        large ? "px-3 py-1.5 text-sm" : "px-2.5 py-1 text-xs"
      } ${styles[status] || "bg-gray-100 text-gray-500 border-gray-200"}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "Paid"
            ? "bg-green-500"
            : status === "Pending"
            ? "bg-yellow-500"
            : status === "Refunded"
            ? "bg-blue-500"
            : "bg-red-400"
        }`}
      />
      {status}
    </span>
  );
};

const TimelineStep = ({ label, date, done, active }) => (
  <div className="flex items-start gap-3">
    <div className="flex flex-col items-center">
      <div
        className={`w-5 h-5 rounded-full flex items-center justify-center ${
          active
            ? "bg-blue-600 text-white"
            : done
            ? "bg-green-500 text-white"
            : "bg-gray-200 text-gray-400"
        }`}
      >
        {done || active ? (
          <span className="text-xs">✓</span>
        ) : (
          <span className="text-xs">○</span>
        )}
      </div>
    </div>
    <div>
      <p className={`text-sm ${active ? "font-semibold text-gray-800" : "text-gray-600"}`}>
        {label}
      </p>
      <p className="text-xs text-gray-400">{date}</p>
    </div>
  </div>
);

export default Payments;
