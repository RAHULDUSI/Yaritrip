import React, { useState, useEffect, useRef } from "react";
import { useAuthStore } from "../store/auth.store";

const defaultNotifications = {
  email: true,
  sms: false,
  push: true,
  systemUpdates: true,
  bookings: true,
  marketing: false,
};

/* ─── Toggle Switch ─── */
const ToggleSwitch = ({ checked, onChange, size = "default" }) => {
  const isSmall = size === "default";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={`relative inline-flex shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
        checked ? "bg-blue-600" : "bg-gray-300"
      } ${isSmall ? "h-6 w-11" : "h-7 w-13"}`}
    >
      <span
        className={`pointer-events-none inline-block transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          isSmall
            ? `h-5 w-5 mt-0.5 ${checked ? "translate-x-5 ml-0.5" : "translate-x-0 ml-0.5"}`
            : `h-6 w-6 mt-0.5 ${checked ? "translate-x-6 ml-0.5" : "translate-x-0 ml-0.5"}`
        }`}
      />
    </button>
  );
};

/* ─── Input Field ─── */
const InputField = ({ label, value, onChange, type = "text", full = false }) => (
  <div className={full ? "col-span-2" : ""}>
    <label className="block text-xs uppercase tracking-wide text-gray-500 font-semibold mb-1.5">
      {label}
    </label>
    <input
      type={type}
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
    />
  </div>
);

/* ─── Section Heading ─── */
const SectionHeading = ({ children, color = "blue" }) => (
  <h2
    className={`text-base font-semibold border-l-4 pl-3 mb-5 ${
      color === "blue" ? "border-blue-600 text-gray-800" : "border-orange-500 text-gray-800"
    }`}
  >
    {children}
  </h2>
);

/* ─── Notification Row ─── */
const NotificationRow = ({ icon, label, checked, onChange }) => (
  <div className="flex items-center justify-between py-3">
    <div className="flex items-center gap-3">
      <span className="text-gray-400">{icon}</span>
      <span className="text-sm text-gray-700 font-medium">{label}</span>
    </div>
    <ToggleSwitch checked={checked} onChange={onChange} />
  </div>
);

/* ─── Alert Check Row ─── */
const AlertRow = ({ label, checked, onChange }) => (
  <div
    className="flex items-center justify-between py-2.5 cursor-pointer"
    onClick={onChange}
  >
    <div className="flex items-center gap-3">
      <div
        className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
          checked ? "bg-blue-600" : "bg-gray-200"
        }`}
      >
        {checked && (
          <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>
      <span className={`text-sm font-medium ${checked ? "text-gray-700" : "text-gray-400"}`}>
        {label}
      </span>
    </div>
  </div>
);

/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */
const AdminProfile = () => {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  const fileInputRef = useRef(null);

  const [admin, setAdmin] = useState({});
  const [isDirty, setIsDirty] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [twoFA, setTwoFA] = useState(false);

  const [passwordData, setPasswordData] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  /* Sync from store */
  useEffect(() => {
    if (user) {
      const avatar = user.avatar || user.profileImage || "";
      const isValidImage =
        typeof avatar === "string" &&
        avatar.length > 0 &&
        (avatar.startsWith("blob:") ||
          avatar.startsWith("http://") ||
          avatar.startsWith("https://") ||
          avatar.startsWith("/uploads/"));

      const resolvedAvatar = isValidImage
        ? (avatar.startsWith("/uploads/") ? `http://localhost:8082${avatar}` : avatar)
        : "";

      setAdmin({
        ...user,
        avatar: resolvedAvatar,
        notifications: user.notifications || defaultNotifications,
      });
      setTwoFA(user.twoFA || false);
      setImgError(false);
    }
  }, [user]);

  /* Handlers */
  const handleChange = (field, value) => {
    setAdmin((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
  };

  const toggleNotification = (field) => {
    setAdmin((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [field]: !prev.notifications?.[field],
      },
    }));
    setIsDirty(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file || !file.type.startsWith("image/")) {
      alert("Please upload a valid image file");
      return;
    }
    const preview = URL.createObjectURL(file);
    setAdmin((prev) => ({ ...prev, avatar: preview }));
    setImgError(false);
    setIsDirty(true);
  };

  const handleSave = () => {
    setUser({ ...admin, twoFA });
    setIsDirty(false);
  };

  const handlePasswordChange = (field, value) => {
    setPasswordData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordUpdate = () => {
    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      alert("Please fill all password fields");
      return;
    }
    if (passwordData.new !== passwordData.confirm) {
      alert("Passwords do not match");
      return;
    }
    alert("Password updated successfully");
    setPasswordData({ current: "", new: "", confirm: "" });
  };

  /* Avatar */
  const renderAvatar = () => {
    const avatar = admin?.avatar;
    const isValidImage =
      typeof avatar === "string" &&
      avatar.length > 0 &&
      (avatar.startsWith("blob:") ||
        avatar.startsWith("http://") ||
        avatar.startsWith("https://"));

    if (isValidImage && !imgError) {
      return (
        <img
          src={avatar}
          alt="profile"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      );
    }

    const first = admin?.firstName?.charAt(0)?.toUpperCase() || "";
    const last = admin?.lastName?.charAt(0)?.toUpperCase() || "";
    return (
      <span className="text-xl font-bold text-white select-none">
        {first || last ? `${first}${last}` : "AD"}
      </span>
    );
  };

  /* ═══════ RENDER ═══════ */
  return (
    <div className="min-h-screen bg-gray-100 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage your personal information and account security with precision.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ═══════ LEFT COLUMN ═══════ */}
        <div className="lg:col-span-2 space-y-6">
          {/* ─── Personal Information Card ─── */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeading color="blue">Personal Information</SectionHeading>

            {/* Avatar Section */}
            <div className="flex flex-col items-center sm:flex-row sm:items-start gap-5 mb-6">
              <div className="flex flex-col items-center gap-2">
                <div
                  className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden shadow-md cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {renderAvatar()}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[10px] uppercase tracking-wider text-blue-600 font-semibold hover:text-blue-700 transition"
                >
                  Click to Change
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Form Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="First Name"
                value={admin.firstName}
                onChange={(v) => handleChange("firstName", v)}
              />
              <InputField
                label="Last Name"
                value={admin.lastName}
                onChange={(v) => handleChange("lastName", v)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 mt-4">
              <InputField
                label="Email Address"
                value={admin.email}
                onChange={(v) => handleChange("email", v)}
                full
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <InputField
                label="Phone Number"
                value={admin.phone}
                onChange={(v) => handleChange("phone", v)}
              />
              <InputField
                label="Job Title"
                value={admin.jobTitle}
                onChange={(v) => handleChange("jobTitle", v)}
              />
            </div>

            <button
              onClick={handleSave}
              disabled={!isDirty}
              className={`mt-6 px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition-all ${
                isDirty
                  ? "bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow"
                  : "bg-gray-300 cursor-not-allowed"
              }`}
            >
              Save Changes
            </button>
          </div>

          {/* ─── Account Security Card ─── */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeading color="orange">Account Security</SectionHeading>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Password Fields */}
              <div className="space-y-4">
                <InputField
                  label="Current Password"
                  type="password"
                  value={passwordData.current}
                  onChange={(v) => handlePasswordChange("current", v)}
                />
                <InputField
                  label="New Password"
                  type="password"
                  value={passwordData.new}
                  onChange={(v) => handlePasswordChange("new", v)}
                />
                <InputField
                  label="Confirm New Password"
                  type="password"
                  value={passwordData.confirm}
                  onChange={(v) => handlePasswordChange("confirm", v)}
                />
                <button
                  onClick={handlePasswordUpdate}
                  className="mt-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold rounded-lg transition-all shadow-sm hover:shadow"
                >
                  Update Password
                </button>
              </div>

              {/* Two-Factor Authentication */}
              <div className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-gray-800">
                      Two-Factor Authentication
                    </h3>
                    <ToggleSwitch
                      checked={twoFA}
                      onChange={() => {
                        setTwoFA((prev) => !prev);
                        setIsDirty(true);
                      }}
                      size="large"
                    />
                  </div>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Add an extra layer of security to your admin account. When enabled,
                    you will be required to enter a verification code in addition to your
                    password when signing in.
                  </p>
                </div>
                <div className="mt-4">
                  <span className="inline-block text-[10px] uppercase tracking-wider font-bold text-orange-600 bg-orange-50 border border-orange-200 rounded-full px-3 py-1">
                    Highly Recommended
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ═══════ RIGHT COLUMN ═══════ */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <SectionHeading color="blue">Notification Preferences</SectionHeading>

            {/* Main Notifications */}
            <div className="space-y-1">
              <NotificationRow
                icon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                }
                label="Email Notifications"
                checked={admin.notifications?.email}
                onChange={() => toggleNotification("email")}
              />
              <NotificationRow
                icon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3" />
                  </svg>
                }
                label="SMS Alerts"
                checked={admin.notifications?.sms}
                onChange={() => toggleNotification("sms")}
              />
              <NotificationRow
                icon={
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                  </svg>
                }
                label="Push Notifications"
                checked={admin.notifications?.push}
                onChange={() => toggleNotification("push")}
              />
            </div>

            {/* Divider */}
            <div className="border-t border-gray-200 my-4" />

            {/* Specific Alerts */}
            <p className="text-[10px] uppercase tracking-wider font-semibold text-gray-400 mb-2">
              Specific Alerts
            </p>
            <div className="space-y-0.5">
              <AlertRow
                label="System Security Updates"
                checked={admin.notifications?.systemUpdates}
                onChange={() => toggleNotification("systemUpdates")}
              />
              <AlertRow
                label="New Booking Confirmations"
                checked={admin.notifications?.bookings}
                onChange={() => toggleNotification("bookings")}
              />
              <AlertRow
                label="Marketing Campaign Summaries"
                checked={admin.notifications?.marketing}
                onChange={() => toggleNotification("marketing")}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminProfile;
