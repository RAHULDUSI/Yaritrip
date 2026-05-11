import { useState, useEffect } from "react";
import {
  FaSearch,
  FaEllipsisV,
  FaTimes,
  FaEnvelope,
  FaPhone,
  FaCalendarAlt,
  FaPlane,
  FaHistory,
} from "react-icons/fa";
import api from "../services/api";

const Users = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [userBookings, setUserBookings] = useState([]);
  const [openMenu, setOpenMenu] = useState(null);
  const [filter, setFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [deleteModal, setDeleteModal] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const perPage = 10;

  /* ================= FETCH USERS ================= */
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get("/admin/users");

        const formatted = res.data.map((u, index) => ({
          id: u.id,
          shortId: `#YT-${String(index + 10001).slice(-5)}`,
          name: u.name,
          email: u.email,
          phone: u.mobile,
          bookings: u.bookingCount || 0,
          spending: u.totalSpending || 0,
          profileImage: u.profileImage
            ? u.profileImage.startsWith("http")
              ? u.profileImage
              : `http://localhost:8082${u.profileImage}`
            : null,
          status: "Active",
          joined: u.createdAt
            ? new Date(u.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "2-digit",
              })
            : "N/A",
        }));

        setUsers(formatted);
      } catch (err) {
        console.error("Users API error:", err);
      }
    };

    fetchUsers();
  }, []);

  /* ================= FETCH BOOKINGS ================= */
  useEffect(() => {
    if (!selectedUser) {
      setUserBookings([]);
      return;
    }

    const fetchBookings = async () => {
      try {
        const res = await api.get(
          `/admin/users/${selectedUser.id}/bookings`
        );

        setUserBookings(res.data || []);
      } catch {
        setUserBookings([]);
      }
    };

    fetchBookings();
  }, [selectedUser]);

  /* ================= LOCK BODY SCROLL ================= */
  useEffect(() => {
    if (selectedUser || deleteModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [selectedUser, deleteModal]);

  /* ================= FILTER + SORT ================= */
  const filteredUsers = users
    .filter((u) => {
      const q = search.toLowerCase();

      const matchesSearch =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.shortId.toLowerCase().includes(q);

      const matchesFilter =
        filter === "All" || u.status === filter;

      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      if (sortBy === "newest")
        return b.shortId.localeCompare(a.shortId);

      if (sortBy === "oldest")
        return a.shortId.localeCompare(b.shortId);

      if (sortBy === "name")
        return a.name.localeCompare(b.name);

      if (sortBy === "bookings")
        return b.bookings - a.bookings;

      return 0;
    });

  /* ================= PAGINATION ================= */
  const totalPages = Math.ceil(
    filteredUsers.length / perPage
  );

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  );

  /* ================= TOGGLE STATUS ================= */
  const toggleStatus = (id) => {
    const updated = users.map((u) =>
      u.id === id
        ? {
            ...u,
            status:
              u.status === "Active"
                ? "Inactive"
                : "Active",
          }
        : u
    );

    setUsers(updated);

    if (selectedUser?.id === id) {
      setSelectedUser((prev) => ({
        ...prev,
        status:
          prev.status === "Active"
            ? "Inactive"
            : "Active",
      }));
    }
  };

  /* ================= DELETE USER ================= */
  const deleteUser = async () => {
    if (!deleteModal) return;

    try {
      await api.delete(`/admin/users/${deleteModal.id}`);

      setUsers((prev) =>
        prev.filter((u) => u.id !== deleteModal.id)
      );

      if (selectedUser?.id === deleteModal.id) {
        setSelectedUser(null);
      }

      setDeleteModal(null);
      setOpenMenu(null);
    } catch (err) {
      console.error("Delete failed:", err);

      alert("Failed to delete user.");
      setDeleteModal(null);
    }
  };

  /* ================= FORMAT SPENDING ================= */
  const formatSpending = (amount) => {
    if (amount >= 100000)
      return `${(amount / 100000).toFixed(1)}L`;

    if (amount >= 1000)
      return `${(amount / 1000).toFixed(1)}k`;

    return amount.toFixed(0);
  };

  return (
    <div className="max-w-[1400px] relative">
      {/* ================= HEADER ================= */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-800">
          Users Management
        </h1>

        <p className="text-gray-500 text-sm">
          Manage registered users and control their
          access to the platform.
        </p>
      </div>

      {/* ================= FILTER BAR ================= */}
      <div className="bg-white p-4 rounded-xl shadow-sm mb-6 flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="relative">
            <FaSearch className="absolute top-3 left-3 text-gray-400 text-sm" />

            <input
              type="text"
              placeholder="Search for name, email or ID..."
              className="pl-9 pr-4 py-2 w-[300px] border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>

          <select
            className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <select
            className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value)
            }
          >
            <option value="newest">
              Sort by: Newest
            </option>
            <option value="oldest">
              Sort by: Oldest
            </option>
            <option value="name">
              Sort by: Name
            </option>
            <option value="bookings">
              Sort by: Bookings
            </option>
          </select>
        </div>
      </div>

      {/* ================= TABLE ================= */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
              <th className="px-6 py-3 text-left">
                <input type="checkbox" />
              </th>

              <th className="px-4 py-3 text-left">
                Join Date
              </th>

              <th className="px-4 py-3 text-left">
                User ID
              </th>

              <th className="px-4 py-3 text-left">
                User
              </th>

              <th className="px-4 py-3 text-left">
                Phone Number
              </th>

              <th className="px-4 py-3 text-center">
                Bookings
              </th>

              <th className="px-4 py-3 text-center">
                Status
              </th>

              <th className="px-4 py-3 text-right">
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {paginatedUsers.map((user) => (
              <tr
                key={user.id}
                className="border-t border-gray-100 hover:bg-gray-50/50 transition cursor-pointer"
                onClick={() =>
                  setSelectedUser(user)
                }
              >
                <td
                  className="px-6 py-4"
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                >
                  <input type="checkbox" />
                </td>

                <td className="px-4 py-4 text-gray-500">
                  {user.joined}
                </td>

                <td className="px-4 py-4">
                  <span className="text-blue-600 font-medium">
                    {user.shortId}
                  </span>
                </td>

                <td className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    {user.profileImage ? (
                      <img
                        src={user.profileImage}
                        alt={user.name}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-sm font-semibold text-white">
                        {user.name
                          ?.charAt(0)
                          ?.toUpperCase()}
                      </div>
                    )}

                    <div>
                      <p className="font-medium text-gray-800">
                        {user.name}
                      </p>

                      <p className="text-xs text-gray-400">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-4 text-gray-600">
                  {user.phone}
                </td>

                <td className="px-4 py-4 text-center">
                  {user.bookings}
                </td>

                <td className="px-4 py-4 text-center">
                  <StatusBadge
                    status={user.status}
                  />
                </td>

                <td
                  className="px-4 py-4 text-right relative"
                  onClick={(e) =>
                    e.stopPropagation()
                  }
                >
                  <button
                    onClick={() =>
                      setOpenMenu(
                        openMenu === user.id
                          ? null
                          : user.id
                      )
                    }
                    className="p-2 hover:bg-gray-100 rounded-lg"
                  >
                    <FaEllipsisV className="text-gray-400" />
                  </button>

                  {openMenu === user.id && (
                    <div className="absolute right-6 mt-1 w-40 bg-white border border-gray-100 rounded-xl shadow-lg z-50 overflow-hidden">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setOpenMenu(null);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-gray-50 text-sm"
                      >
                        View Profile
                      </button>

                      <button
                        onClick={() =>
                          toggleStatus(user.id)
                        }
                        className="w-full px-4 py-2.5 text-left hover:bg-gray-50 text-sm"
                      >
                        Toggle Status
                      </button>

                      <button
                        onClick={() => {
                          setDeleteModal(user);
                          setOpenMenu(null);
                        }}
                        className="w-full px-4 py-2.5 text-left text-red-500 hover:bg-red-50 text-sm"
                      >
                        Delete User
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ================= PROFILE DRAWER ================= */}
      {selectedUser && (
        <div className="fixed inset-0 z-[9999] flex overflow-hidden">
          {/* Backdrop */}
          <div
            className="flex-1 bg-black/40"
            onClick={() =>
              setSelectedUser(null)
            }
          />

          {/* Drawer */}
          <div className="w-[400px] max-w-full bg-white h-screen shadow-2xl relative flex flex-col animate-in slide-in-from-right duration-300">

            {/* Fixed Header */}
            <div className="relative z-30 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  User Profile
                </h2>

                <p className="text-xs text-gray-400 mt-0.5">
                  USER ID:{" "}
                  {selectedUser.shortId}
                </p>
              </div>

              <button
                onClick={() =>
                  setSelectedUser(null)
                }
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <FaTimes className="text-gray-400" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto overscroll-contain scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">

              {/* Profile Card */}
              <div className="flex flex-col items-center px-6 py-6">
                <div className="relative">
                  {selectedUser.profileImage ? (
                    <img
                      src={
                        selectedUser.profileImage
                      }
                      alt={selectedUser.name}
                      className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-3xl font-bold text-white shadow-lg">
                      {selectedUser.name
                        ?.charAt(0)
                        ?.toUpperCase()}
                    </div>
                  )}

                  {selectedUser.status ===
                    "Active" && (
                    <div className="absolute bottom-1 right-1 w-5 h-5 bg-green-500 border-2 border-white rounded-full"></div>
                  )}
                </div>

                <h3 className="text-xl font-semibold mt-4 text-gray-800">
                  {selectedUser.name}
                </h3>

                <div className="mt-4 space-y-3 w-full">
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <FaEnvelope className="text-gray-400 w-4" />
                    <span>
                      {selectedUser.email}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <FaPhone className="text-gray-400 w-4" />
                    <span>
                      {selectedUser.phone}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <FaCalendarAlt className="text-gray-400 w-4" />
                    <span>
                      Joined{" "}
                      {selectedUser.joined}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="px-6 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="border border-gray-100 rounded-xl p-4 text-center">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Bookings
                    </p>

                    <p className="text-2xl font-bold text-gray-800 mt-1">
                      {selectedUser.bookings}
                    </p>
                  </div>

                  <div className="border border-gray-100 rounded-xl p-4 text-center">
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Spending
                    </p>

                    <p className="text-2xl font-bold text-gray-800 mt-1">
                      {formatSpending(
                        selectedUser.spending
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent Bookings */}
              <div className="px-6 mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-semibold text-gray-800">
                    Recent Bookings
                  </h4>

                    {/* <button className="text-xs text-blue-600 hover:underline">
                      View All
                    </button> */}
                </div>

                {userBookings.length > 0 ? (
                  <div className="space-y-3">
                    {userBookings
                      .slice(0, 3)
                      .map((booking, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                        >
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <FaPlane className="text-blue-600 text-sm" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-800 truncate">
                              {
                                booking.destination
                              }{" "}
                              Package
                            </p>

                            <p className="text-xs text-gray-400">
                              ID:{" "}
                              {booking.bookingRef ||
                                "N/A"}
                            </p>
                          </div>

                          <BookingStatusBadge
                            status={
                              booking.status
                            }
                          />
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 text-center py-4">
                    No bookings yet
                  </p>
                )}
              </div>

              {/* Actions */}
              {/* <div className="px-6 pb-6 space-y-3">
                <button
                  onClick={() =>
                    setDeleteModal(
                      selectedUser
                    )
                  }
                  className="w-full py-3 border border-red-200 text-red-500 rounded-xl text-sm font-medium hover:bg-red-50 transition"
                >
                  Block User
                </button>

                <button className="w-full py-3 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition flex items-center justify-center gap-2">
                  <FaHistory className="text-sm" />
                  History
                </button>
              </div> */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ================= STATUS BADGES ================= */

const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full ${
      status === "Active"
        ? "bg-green-50 text-green-600"
        : "bg-red-50 text-red-500"
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        status === "Active"
          ? "bg-green-500"
          : "bg-red-400"
      }`}
    />

    {status}
  </span>
);

const BookingStatusBadge = ({ status }) => {
  const styles = {
    CONFIRMED:
      "bg-green-50 text-green-600",
    PAYMENT_PENDING:
      "bg-yellow-50 text-yellow-600",
    CREATED: "bg-blue-50 text-blue-600",
    CANCELLED:
      "bg-red-50 text-red-500",
  };

  return (
    <span
      className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
        styles[status] ||
        "bg-gray-100 text-gray-500"
      }`}
    >
      {status || "Pending"}
    </span>
  );
};

export default Users;