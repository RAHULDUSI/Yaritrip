import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../services/api";
import HotelModal from "../components/HotelModal";
import ActivityModal from "../components/ActivityModal";

/* ------------------------------------------------------------------ */
/*  SVG Icon Components                                                */
/* ------------------------------------------------------------------ */
const InfoIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z" />
  </svg>
);

const CameraIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7h2l2-3h10l2 3h2a1 1 0 011 1v11a1 1 0 01-1 1H3a1 1 0 01-1-1V8a1 1 0 011-1z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);

const MapIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
  </svg>
);

const DollarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V6m0 8v2m0-8c1.11 0 2.08.402 2.599 1M12 8c-1.11 0-2.08.402-2.599 1M12 16c-1.11 0-2.08-.402-2.599-1M12 16c1.11 0 2.08-.402 2.599-1" />
  </svg>
);

const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const PlaneIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5m0 0l-4 4m4-4l4 4M5 21h14" />
  </svg>
);

const BuildingIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0h2m-16 0H3m4-10h.01M7 15h.01M12 11h.01M12 15h.01M17 11h.01M17 15h.01" />
  </svg>
);

/* ------------------------------------------------------------------ */
/*  Reusable UI primitives                                             */
/* ------------------------------------------------------------------ */
const Card = ({ icon, iconColor, title, headerRight, children }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
    <div className="flex items-center justify-between px-6 pt-5 pb-4">
      <div className="flex items-center gap-3">
        {icon && (
          <span className={`flex items-center justify-center w-9 h-9 rounded-full ${iconColor || "bg-blue-100 text-blue-600"}`}>
            {icon}
          </span>
        )}
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      </div>
      {headerRight && <div>{headerRight}</div>}
    </div>
    <div className="px-6 pb-6">{children}</div>
  </div>
);

const FieldLabel = ({ children, htmlFor }) => (
  <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1.5">
    {children}
  </label>
);

const TextInput = ({ label, id, value, onChange, placeholder, prefix, type = "text" }) => (
  <div>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <div className="relative">
      {prefix && (
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 text-sm pointer-events-none">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`block w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white transition-colors ${prefix ? "pl-7" : ""}`}
      />
    </div>
  </div>
);

const SelectInput = ({ label, id, value, onChange, options }) => (
  <div>
    <FieldLabel htmlFor={id}>{label}</FieldLabel>
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="block w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white transition-colors appearance-none"
    >
      {options.map((o) => (
        <option key={typeof o === "string" ? o : o.value} value={typeof o === "string" ? o : o.value}>
          {typeof o === "string" ? o : o.label}
        </option>
      ))}
    </select>
  </div>
);

const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${checked ? "bg-blue-600" : "bg-gray-300"}`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-5" : "translate-x-0"}`}
    />
  </button>
);

const TagPill = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 border border-blue-200">
    {label}
    {onRemove && (
      <button type="button" onClick={onRemove} className="ml-0.5 text-blue-400 hover:text-red-500 transition-colors">
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    )}
  </span>
);

/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */
const EditPackage = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [form, setForm] = useState(null);
  const [previewImages, setPreviewImages] = useState([]);
  const [cities, setCities] = useState([]);
  const [saving, setSaving] = useState(false);

  // Transport local state
  const [transportInput, setTransportInput] = useState("");
  const [transportTypes, setTransportTypes] = useState([]);
  const [airportTransfer, setAirportTransfer] = useState("Included");

  // Hotel modal state
  const [showHotelModal, setShowHotelModal] = useState(false);
  const [editingHotelIndex, setEditingHotelIndex] = useState(null);
  const [editingHotelData, setEditingHotelData] = useState(null);

  // Activity modal state
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [editingActivityIndex, setEditingActivityIndex] = useState(null);
  const [editingActivityData, setEditingActivityData] = useState(null);

  const normalizePackage = (pkg) => ({
    ...pkg,
    name: pkg.title || "",
    location: pkg.location || "",
    price: pkg.price || 0,
    overview: pkg.overview || pkg.description || "",
    images: Array.isArray(pkg.images) ? pkg.images : [],
    hotels: Array.isArray(pkg.hotels) ? pkg.hotels : [],
    activities: Array.isArray(pkg.activities) ? pkg.activities : [],
    transfers: Array.isArray(pkg.transfers) ? pkg.transfers : [],
    itinerary: (pkg.itinerary || []).map((d) => ({
      title: d.title || `Day ${d.dayNumber}`,
      description: d.description || "",
    })),
  });

  useEffect(() => {
    const fetchPackage = async () => {
      try {
        const res = await api.get(`/admin/packages/${id}`);
        const pkg = res.data;
        const normalized = normalizePackage(pkg);

        setForm({
          name: normalized.name || "",
          location: normalized.location || "",
          price: normalized.price || 0,
          category: normalized.category || "Luxury",
          overview: pkg.overview || pkg.description || "",
          days: pkg.totalDays || (pkg.nights ? pkg.nights + 1 : 1),
          nights: pkg.nights || (pkg.totalDays ? pkg.totalDays - 1 : 0),
          rating: pkg.rating || 4.5,
          discount: 0,
          status: true,
          flightIncluded: false,
          images: normalized.images || [],
          hotels: normalized.hotels || [],
          activities: normalized.activities || [],
          itinerary: normalized.itinerary || [],
          transfers: Array.isArray(pkg.transfers) ? pkg.transfers : [],
        });
        setPreviewImages(pkg.images || []);
      } catch (err) {
        console.error("Failed to load package", err);
      }
    };

    fetchPackage();

    api
      .get("/cities")
      .then((r) => setCities(r.data || []))
      .catch(() => {});
  }, [id]);

  /* ---- loading state ---- */
  if (!form) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading package...</p>
        </div>
      </div>
    );
  }

  /* ---- field helpers ---- */
  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  /* ---- itinerary helpers ---- */
  const addItineraryDay = () => {
    setForm((prev) => ({
      ...prev,
      itinerary: [
        ...(prev.itinerary || []),
        { title: `Day ${prev.itinerary.length + 1}`, description: "" },
      ],
    }));
  };

  const removeItineraryDay = (index) => {
    setForm((prev) => ({
      ...prev,
      itinerary: prev.itinerary.filter((_, i) => i !== index),
    }));
  };

  const updateItinerary = (index, field, value) => {
    const updated = [...form.itinerary];
    updated[index][field] = value;
    setForm((prev) => ({ ...prev, itinerary: updated }));
  };

  /* ---- hotel handlers ---- */
  const handleSaveHotel = (hotel) => {
    if (editingHotelIndex !== null) {
      const updated = [...form.hotels];
      updated[editingHotelIndex] = hotel;
      updateField("hotels", updated);
    } else {
      updateField("hotels", [...(form.hotels || []), hotel]);
    }
    setShowHotelModal(false);
    setEditingHotelIndex(null);
    setEditingHotelData(null);
  };

  const removeHotel = (index) => {
    updateField(
      "hotels",
      form.hotels.filter((_, i) => i !== index)
    );
  };

  /* ---- activity handlers ---- */
  const handleSaveActivity = (activity) => {
    if (editingActivityIndex !== null) {
      const updated = [...form.activities];
      updated[editingActivityIndex] = activity;
      updateField("activities", updated);
    } else {
      updateField("activities", [...(form.activities || []), activity]);
    }
    setShowActivityModal(false);
    setEditingActivityIndex(null);
    setEditingActivityData(null);
  };

  const removeActivity = (index) => {
    updateField(
      "activities",
      form.activities.filter((_, i) => i !== index)
    );
  };

  /* ---- transport tag helpers ---- */
  const addTransportType = () => {
    const tag = transportInput.trim();
    if (tag && !transportTypes.includes(tag)) {
      setTransportTypes((prev) => [...prev, tag]);
      setTransportInput("");
    }
  };

  const removeTransportType = (tag) => {
    setTransportTypes((prev) => prev.filter((t) => t !== tag));
  };

  /* ---- save handler ---- */
  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        price: Number(form.price || 0),
        totalDays: Number(form.days || 1),
        totalRooms: 1,
        guestsPerRoom: 1,
        category: form.category || "Luxury",
        overview: form.overview || "",
        rating: Number(form.rating || 4.5),
        itinerary: (form.itinerary || []).map((day, index) => ({
          dayNumber: index + 1,
          title: day.title || `Day ${index + 1}`,
          description: day.description || "",
        })),
        activities: (form.activities || []).map((a) => ({
          name: typeof a === "string" ? a : a.name || "",
          description: typeof a === "object" ? a.description || "" : "",
          price: typeof a === "object" ? Number(a.price || 0) : 0,
        })),
        hotels: (form.hotels || []).map((h) => ({
          name: h.name || "",
          roomType: h.roomType || "Deluxe",
          nights: Number(h.nights) || 1,
          starRating: Number(h.starRating || h.rating) || 4,
        })),
        transfers: (form.transfers || []).map((t) => ({
          title: t.title || t.type || "",
          description: t.description || "",
        })),
      };

      await api.put(`/admin/packages/${id}`, payload);

      const refreshed = await api.get(`/admin/packages/${id}`);
      setForm(normalizePackage(refreshed.data));
      setPreviewImages(refreshed.data.images || []);

      alert("Updated successfully");
    } catch (err) {
      console.error("Update failed:", err?.response?.data || err);
      alert("Update failed");
    } finally {
      setSaving(false);
    }
  };

  /* ---- image upload ---- */
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    try {
      for (let file of files) {
        const formData = new FormData();
        formData.append("file", file);
        await api.post(`/admin/packages/${id}/image`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      const refreshed = await api.get(`/admin/packages/${id}`);
      setPreviewImages(refreshed.data.images || []);
      setForm((prev) => ({ ...prev, images: refreshed.data.images || [] }));
    } catch (err) {
      console.error("Image upload failed", err);
      alert("Image upload failed. Please try again.");
    }
  };

  /* ---- color helper for activity icons ---- */
  const activityColors = [
    "bg-amber-100 text-amber-600",
    "bg-emerald-100 text-emerald-600",
    "bg-violet-100 text-violet-600",
    "bg-rose-100 text-rose-600",
    "bg-sky-100 text-sky-600",
    "bg-orange-100 text-orange-600",
  ];

  /* ================================================================ */
  /*  RENDER                                                           */
  /* ================================================================ */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* ---- Modals ---- */}
      {showHotelModal && (
        <HotelModal
          initialData={editingHotelData}
          onClose={() => {
            setShowHotelModal(false);
            setEditingHotelIndex(null);
            setEditingHotelData(null);
          }}
          onSave={handleSaveHotel}
        />
      )}
      {showActivityModal && (
        <ActivityModal
          initialData={editingActivityData}
          onClose={() => {
            setShowActivityModal(false);
            setEditingActivityIndex(null);
            setEditingActivityData(null);
          }}
          onSave={handleSaveActivity}
        />
      )}

      {/* ---- Page wrapper ---- */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* ============================================================ */}
        {/*  HEADER ROW                                                   */}
        {/* ============================================================ */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Edit Package: {form.name}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Modify the details of this travel package.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/packages")}
              className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              Save Changes
            </button>
          </div>
        </div>

        {/* ============================================================ */}
        {/*  TWO-COLUMN GRID                                              */}
        {/* ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ========================================================== */}
          {/*  LEFT COLUMN (col-span-2)                                   */}
          {/* ========================================================== */}
          <div className="lg:col-span-2 space-y-6">
            {/* ---- Basic Information ---- */}
            <Card icon={<InfoIcon />} iconColor="bg-blue-100 text-blue-600" title="Basic Information">
              <div className="space-y-4">
                <TextInput
                  label="Package Title"
                  id="pkg-title"
                  value={form.name}
                  onChange={(v) => updateField("name", v)}
                  placeholder="e.g. Golden Triangle Tour"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <FieldLabel htmlFor="destination-city">Destination City</FieldLabel>
                    <input
                      id="destination-city"
                      list="city-list"
                      value={form.location}
                      onChange={(e) => updateField("location", e.target.value)}
                      placeholder="Type or select city"
                      className="block w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white transition-colors"
                    />
                    <datalist id="city-list">
                      {cities.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({c.code})
                        </option>
                      ))}
                    </datalist>
                  </div>

                  <SelectInput
                    label="Category"
                    id="category"
                    value={form.category}
                    onChange={(v) => updateField("category", v)}
                    options={[
                      { value: "Luxury", label: "Luxury" },
                      { value: "Budget", label: "Budget" },
                      { value: "Standard", label: "Standard" },
                      { value: "longWeekend", label: "Long Weekend" },
                      { value: "honeymoon", label: "Honeymoon" },
                      { value: "beach", label: "Beach" },
                    ]}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextInput
                    label="Duration (Days)"
                    id="days"
                    type="number"
                    value={form.days}
                    onChange={(v) => updateField("days", v)}
                    placeholder="e.g. 5"
                  />
                  <TextInput
                    label="Duration (Nights)"
                    id="nights"
                    type="number"
                    value={form.nights}
                    onChange={(v) => updateField("nights", v)}
                    placeholder="e.g. 4"
                  />
                </div>
              </div>
            </Card>

            {/* ---- Package Media ---- */}
            <Card
              icon={<CameraIcon />}
              iconColor="bg-blue-100 text-blue-600"
              title="Package Media"
              headerRight={
                <label className="cursor-pointer text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors">
                  + Add New
                  <input hidden type="file" multiple accept="image/*" onChange={handleImageUpload} />
                </label>
              }
            >
              <div className="flex gap-3 flex-wrap">
                {previewImages.map((img, i) => (
                  <div key={i} className="group relative">
                    <img
                      src={img}
                      alt={`Package image ${i + 1}`}
                      className="w-28 h-24 rounded-lg object-cover border border-gray-200 shadow-sm"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                    />
                  </div>
                ))}

                <label className="flex flex-col items-center justify-center w-28 h-24 rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors">
                  <svg className="w-6 h-6 text-gray-400 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-xs text-gray-500 font-medium">Upload</span>
                  <input hidden type="file" multiple accept="image/*" onChange={handleImageUpload} />
                </label>
              </div>

              {previewImages.length === 0 && (
                <p className="text-xs text-gray-400 mt-3">No images uploaded yet. Click the upload button to add package photos.</p>
              )}
            </Card>

            {/* ---- Itinerary Builder ---- */}
            <Card
              icon={<MapIcon />}
              iconColor="bg-blue-100 text-blue-600"
              title="Itinerary Builder"
              headerRight={
                <button
                  type="button"
                  onClick={addItineraryDay}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors shadow-sm"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Day
                </button>
              }
            >
              {form.itinerary?.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-6">
                  No itinerary days added yet. Click "Add Day" to start building the schedule.
                </p>
              )}

              <div className="space-y-4">
                {form.itinerary?.map((day, i) => (
                  <div key={i} className="relative flex gap-4 group">
                    {/* Day number circle */}
                    <div className="flex flex-col items-center pt-1">
                      <span className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold shrink-0">
                        {i + 1}
                      </span>
                      {i < form.itinerary.length - 1 && (
                        <div className="w-px flex-1 bg-blue-200 mt-2" />
                      )}
                    </div>

                    {/* Day content */}
                    <div className="flex-1 bg-gray-50 rounded-lg border border-gray-200 p-4 hover:border-gray-300 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <input
                          value={day.title}
                          onChange={(e) => updateItinerary(i, "title", e.target.value)}
                          placeholder={`e.g. Day ${i + 1} - Arrival in Delhi`}
                          className="text-sm font-semibold text-gray-900 bg-transparent border-none p-0 focus:ring-0 focus:outline-none w-full placeholder-gray-400"
                        />
                        <button
                          type="button"
                          onClick={() => removeItineraryDay(i)}
                          className="shrink-0 ml-3 p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Remove day"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                      <textarea
                        value={day.description}
                        onChange={(e) => updateItinerary(i, "description", e.target.value)}
                        placeholder="Describe the day's activities..."
                        rows={2}
                        className="w-full text-sm text-gray-600 bg-transparent border-none p-0 resize-none focus:ring-0 focus:outline-none placeholder-gray-400"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* ========================================================== */}
          {/*  RIGHT COLUMN (col-span-1)                                  */}
          {/* ========================================================== */}
          <div className="space-y-6">
            {/* ---- Pricing & Status ---- */}
            <Card icon={<DollarIcon />} iconColor="bg-green-100 text-green-600" title="Pricing & Status">
              <div className="space-y-4">
                <TextInput
                  label="Base Price (USD)"
                  id="price"
                  value={form.price}
                  onChange={(v) => updateField("price", v)}
                  placeholder="0.00"
                  prefix="$"
                />

                <TextInput
                  label="Discount (%)"
                  id="discount"
                  value={form.discount}
                  onChange={(v) => updateField("discount", v)}
                  placeholder="0"
                />

                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">Package Status</p>
                      <p className="text-xs text-gray-400 mt-0.5">Visibility for customers</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-xs font-medium ${form.status ? "text-blue-600" : "text-gray-400"}`}>
                        {form.status ? "Active" : "Inactive"}
                      </span>
                      <Toggle
                        checked={form.status}
                        onChange={() => updateField("status", !form.status)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* ---- Hotels & Activities ---- */}
            <Card icon={<BuildingIcon />} iconColor="bg-indigo-100 text-indigo-600" title="Hotels & Activities">
              {/* Hotels section */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Hotels</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHotelData(null);
                      setEditingHotelIndex(null);
                      setShowHotelModal(true);
                    }}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    + Edit
                  </button>
                </div>

                {(form.hotels || []).length === 0 && (
                  <p className="text-xs text-gray-400 py-2">No hotels added yet.</p>
                )}

                <div className="space-y-2">
                  {(form.hotels || []).map((hotel, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2.5 border border-gray-100 hover:border-gray-200 transition-colors"
                    >
                      <span className="flex items-center justify-center w-9 h-9 rounded-full bg-indigo-100 text-indigo-600 text-xs font-bold shrink-0">
                        {(typeof hotel === "object" ? hotel.name : hotel || "H").charAt(0).toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {typeof hotel === "object" ? hotel.name : hotel}
                        </p>
                        {typeof hotel === "object" && hotel.city && (
                          <p className="text-xs text-gray-500 truncate">
                            {hotel.city}
                            {hotel.starRating ? ` - ${hotel.starRating} Star` : ""}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHotelData(hotel);
                            setEditingHotelIndex(i);
                            setShowHotelModal(true);
                          }}
                          className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit hotel"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H7v-3.414a2 2 0 01.586-1.414z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHotel(i)}
                          className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Remove hotel"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100 mb-5" />

              {/* Activities section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Activities</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingActivityData(null);
                      setEditingActivityIndex(null);
                      setShowActivityModal(true);
                    }}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    + Edit
                  </button>
                </div>

                {(form.activities || []).length === 0 && (
                  <p className="text-xs text-gray-400 py-2">No activities added yet.</p>
                )}

                <div className="space-y-2">
                  {(form.activities || []).map((act, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg bg-gray-50 px-3 py-2.5 border border-gray-100 hover:border-gray-200 transition-colors"
                    >
                      <span
                        className={`flex items-center justify-center w-9 h-9 rounded-full text-xs font-bold shrink-0 ${activityColors[i % activityColors.length]}`}
                      >
                        {(typeof act === "object" ? act.name : act || "A").charAt(0).toUpperCase()}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {typeof act === "object" ? act.name : act}
                        </p>
                        {typeof act === "object" && act.price > 0 && (
                          <p className="text-xs text-gray-500">${act.price}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingActivityData(act);
                            setEditingActivityIndex(i);
                            setShowActivityModal(true);
                          }}
                          className="p-1 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit activity"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H7v-3.414a2 2 0 01.586-1.414z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeActivity(i)}
                          className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Remove activity"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* ---- Transport ---- */}
            <Card icon={<PlaneIcon />} iconColor="bg-sky-100 text-sky-600" title="Transport">
              <div className="space-y-5">
                {/* Flight included */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Flight Included</p>
                    <p className="text-xs text-gray-400 mt-0.5">Airfare is part of the package price</p>
                  </div>
                  <Toggle
                    checked={form.flightIncluded}
                    onChange={() => updateField("flightIncluded", !form.flightIncluded)}
                  />
                </div>

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Airport transfers */}
                <SelectInput
                  label="Airport Transfers"
                  id="airport-transfers"
                  value={airportTransfer}
                  onChange={setAirportTransfer}
                  options={["Included", "Not Included"]}
                />

                {/* Divider */}
                <div className="border-t border-gray-100" />

                {/* Local transport type */}
                <div>
                  <FieldLabel>Local Transport Type</FieldLabel>

                  {transportTypes.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {transportTypes.map((tag) => (
                        <TagPill key={tag} label={tag} onRemove={() => removeTransportType(tag)} />
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      value={transportInput}
                      onChange={(e) => setTransportInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addTransportType();
                        }
                      }}
                      placeholder="e.g. Private Car"
                      className="flex-1 rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={addTransportType}
                      className="rounded-lg bg-gray-100 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-200 border border-gray-300 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditPackage;
