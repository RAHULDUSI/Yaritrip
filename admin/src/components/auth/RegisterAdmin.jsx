import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import api from "../../services/api";

import mountainImg from "../../assets/images/mountains.png";
import Logo from "../../assets/images/logo2.png";

const ROLES = [
  { value: "ADMIN", label: "Admin", desc: "Full system access" },
  { value: "MANAGER", label: "Manager", desc: "Manage packages & bookings" },
  { value: "SUPPORT", label: "Support", desc: "Handle customer queries" },
  { value: "EMPLOYEE", label: "Employee", desc: "Basic dashboard access" },
];

const RegisterAdmin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    role: "EMPLOYEE",
  });

  const update = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(null);

    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      return setError("Please fill in all required fields.");
    }

    if (form.password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    if (form.password !== form.confirmPassword) {
      return setError("Passwords do not match.");
    }

    try {
      setLoading(true);

      const res = await api.post("/auth/register-employee", {
        name: form.name,
        email: form.email,
        mobile: form.mobile || null,
        password: form.password,
        confirmPassword: form.confirmPassword,
        role: form.role,
      });

      setSuccess(res.data);
      setForm({
        name: "",
        email: "",
        mobile: "",
        password: "",
        confirmPassword: "",
        role: "EMPLOYEE",
      });
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Registration failed. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex bg-gray-100 overflow-hidden">
      {/* LEFT SIDE */}
      <div className="hidden lg:flex relative h-full">
        <img
          src={mountainImg}
          alt="Travel"
          className="w-[550px] h-full object-cover"
        />
        <div className="absolute inset-0 bg-black/40" />

        <div className="absolute bottom-10 left-10 text-white max-w-sm">
          <h1 className="text-2xl font-semibold mb-2">
            Register Team Members
          </h1>
          <p className="text-sm text-gray-200 mb-4 leading-relaxed">
            Create accounts for admins, managers, and support staff to manage the
            YariTrip platform.
          </p>

          <div className="flex items-center gap-2 text-xs tracking-widest text-gray-300">
            <div className="w-8 h-[1px] bg-gray-300" />
            DEVELOPER ACCESS ONLY
          </div>
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-8 lg:px-12 ml-5">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-md p-6 max-h-[92vh] overflow-y-auto">
          {/* Logo */}
          <div className="text-center mb-3">
            <img
              src={Logo}
              alt="logo"
              className="w-[110px] mx-auto object-contain"
            />
            <h2 className="text-lg font-semibold">Employee Registration</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Internal use only — create staff accounts
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg text-center">
              {error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-lg text-center">
              <p className="text-green-700 text-sm font-medium">Account Created!</p>
              <p className="text-xs text-green-600 mt-1">
                <strong>{success.name}</strong> ({success.email}) registered as{" "}
                <span className="font-semibold uppercase">{success.role}</span>
              </p>
            </div>
          )}

          {/* FORM */}
          <form onSubmit={handleRegister} className="space-y-3">
            {/* Name */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Full Name <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Rahul Kumar"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                className="mt-1 w-full px-3 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Email */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Email Address <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                placeholder="e.g. rahul@yaritrip.com"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                className="mt-1 w-full px-3 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Mobile */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Mobile <span className="text-gray-400 text-[10px]">(optional)</span>
              </label>
              <input
                type="tel"
                placeholder="e.g. 9876543210"
                value={form.mobile}
                onChange={(e) => {
                  if (/^\d{0,10}$/.test(e.target.value)) {
                    update("mobile", e.target.value);
                  }
                }}
                className="mt-1 w-full px-3 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Role Selector */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Role <span className="text-red-400">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => update("role", r.value)}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition ${
                      form.role === r.value
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    <p className="font-medium">{r.label}</p>
                    <p className={`text-[10px] mt-0.5 ${form.role === r.value ? "text-blue-500" : "text-gray-400"}`}>
                      {r.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  className="w-full px-3 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
                <span
                  className="absolute right-3 top-2.5 cursor-pointer text-gray-500"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <FaEyeSlash size={14} /> : <FaEye size={14} />}
                </span>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs font-medium text-gray-700">
                Confirm Password <span className="text-red-400">*</span>
              </label>
              <input
                type="password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
                className="mt-1 w-full px-3 py-1.5 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-2 rounded-lg text-sm font-medium text-white transition ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating...
                </span>
              ) : (
                "Create Account"
              )}
            </button>

            <p className="text-[10px] text-gray-400 text-center leading-relaxed mt-2">
              This page is for authorized developers only.
              <br />
              Do not share the URL with unauthorized personnel.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RegisterAdmin;
