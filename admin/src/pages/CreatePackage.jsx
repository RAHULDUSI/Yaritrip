import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import HotelModal from "../components/HotelModal";
import ActivityModal from "../components/ActivityModal";
import api from "../services/api";

const CreatePackage = () => {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const coverInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  useEffect(() => {
    api
      .get("/cities")
      .then((r) => setCities(r.data || []))
      .catch(() => {});
  }, []);

  const [form, setForm] = useState({
    name: "",
    from: "",
    location: "",
    country: "",
    days: "",
    nights: "",
    description: "",
    price: "",
    discount: "",
    category: "Luxury",
    affordability: "Standard",
    status: true,
    images: [],
    itinerary: [],
    hotels: [],
    activities: [],
    flightIncluded: true,
    airportTransfer: "Included",
    localTransport: [],
    emiAvailable: false,
    featured: false,
    maxBooking: "",
    availability: "",
  });

  const [coverImage, setCoverImage] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [galleryPreviews, setGalleryPreviews] = useState([]);
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [showHotelModal, setShowHotelModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [selectedDayIndex, setSelectedDayIndex] = useState(null);
  const [editingActivityIndex, setEditingActivityIndex] = useState(null);
  const [editingActivityData, setEditingActivityData] = useState(null);
  const [activeHotelMenu, setActiveHotelMenu] = useState(null);
  const [editingHotelIndex, setEditingHotelIndex] = useState(null);
  const [editingHotelData, setEditingHotelData] = useState(null);
  const [activeActivityMenu, setActiveActivityMenu] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [createdPackage, setCreatedPackage] = useState(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Collect all image files for upload (cover + gallery)
  const getAllImageFiles = () => {
    const files = [];
    if (coverImage) files.push(coverImage);
    files.push(...galleryFiles);
    return files.slice(0, 5);
  };

  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_WIDTH = 800;
          const scale = MAX_WIDTH / img.width;
          canvas.width = MAX_WIDTH;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL("image/jpeg", 0.6);
          resolve(compressed);
        };
      };
      reader.readAsDataURL(file);
    });
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCoverImage(file);
    const preview = await compressImage(file);
    setCoverPreview(preview);
    e.target.value = null;
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files);
    setGalleryFiles((prev) => [...prev, ...files].slice(0, 4));
    const previews = await Promise.all(files.map((file) => compressImage(file)));
    setGalleryPreviews((prev) => [...prev, ...previews].slice(0, 4));
    e.target.value = null;
  };

  const removeGalleryImage = (index) => {
    setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const removeItem = (type, index) => {
    setForm((prev) => ({
      ...prev,
      [type]: prev[type].filter((_, i) => i !== index),
    }));
  };

  const normalizePackage = (pkg = {}) => ({
    ...pkg,
    name: pkg.name || "",
    location: pkg.location || "",
    country: pkg.country || "",
    price: Number(pkg.price) || 0,
    bookings: Number(pkg.bookings) || 0,
    description: pkg.description || "",
    images: Array.isArray(pkg.images) ? pkg.images : [],
    hotels: pkg.hotels || [],
    activities: pkg.activities || [],
    itinerary: pkg.itinerary || [],
    duration: pkg.duration || "",
    status: pkg.status ? "Active" : "Draft",
    updated: new Date().toLocaleDateString(),
    id:
      pkg.id && pkg.id.startsWith("PKG-")
        ? pkg.id
        : `PKG-${Math.floor(1000 + Math.random() * 900000)}`,
  });

  const handlePublish = async () => {
    try {
      setIsPublishing(true);

      if (!form.location || form.location.trim() === "") {
        alert("Please enter destination");
        setIsPublishing(false);
        return;
      }

      const payload = {
        fromCityName: form.from || "Hyderabad",
        toCityName: form.location,
        location: form.location,
        totalDays: Number(form.days || 1),
        category: form.category || "Luxury",
        overview: form.description || "",
        price: Number(form.price || 0),
        itinerary: (form.itinerary || []).map((day, index) => ({
          dayNumber: index + 1,
          title: day.title || `Day ${index + 1}`,
          description: day.description || "",
        })),
        activities: (form.activities || []).map((a) => ({
          name: a.name || a,
          description: a.description || "",
          price: Number(a.price) || 0,
        })),
        hotels: (form.hotels || []).map((h) => ({
          name: h.name || "",
          roomType: h.roomType || "Deluxe",
          nights: Number(h.nights) || 1,
          starRating: Number(h.starRating || h.rating) || 4,
        })),
        transfers: (form.localTransport || []).map((t) => ({
          title: t,
          description: `${t} transfer included in this package`,
        })),
      };

      const res = await api.post("/admin/packages", payload);
      const packageId = res.data.id;

      const imageFiles = getAllImageFiles();
      for (const file of imageFiles) {
        try {
          const formData = new FormData();
          formData.append("file", file);
          await api.post(`/admin/packages/${packageId}/image`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        } catch (imgErr) {
          console.error("Image upload failed for one file:", imgErr);
        }
      }

      const newPackage = normalizePackage({
        ...form,
        id: packageId,
        duration: `${form.days} Days, ${form.nights} Nights`,
        price: Number(form.price) || 0,
        bookings: 0,
        updated: new Date().toLocaleDateString(),
      });

      setCreatedPackage(newPackage);
      setShowSuccessModal(true);
    } catch (err) {
      console.error("ERROR CREATING PACKAGE:", err);
      alert("Failed to create package. Please try again.");
    } finally {
      setIsPublishing(false);
    }
  };

  const transportOptions = [
    "Private Car",
    "Luxury Vehicle",
    "Shared Bus",
    "Train",
    "Ferry",
    "Domestic Flight",
  ];

  const toggleTransport = (option) => {
    setForm((prev) => ({
      ...prev,
      localTransport: prev.localTransport.includes(option)
        ? prev.localTransport.filter((t) => t !== option)
        : [...prev.localTransport, option],
    }));
  };

  const finalPrice =
    form.price && form.discount
      ? (Number(form.price) * (1 - Number(form.discount) / 100)).toFixed(2)
      : form.price || "0";

  // ===================== RENDER =====================
  return (
    <div className="min-h-screen bg-gray-50">
      {/* HEADER */}
      <div className="px-8 pt-8 pb-2">
        <h1 className="text-2xl font-bold text-gray-900">Create New Package</h1>
        <p className="text-sm text-gray-500 mt-1">
          Build a new travel package with itinerary, hotels, activities and pricing.
        </p>
      </div>

      <div className="px-8 py-6 grid grid-cols-3 gap-6">
        {/* ==================== LEFT COLUMN ==================== */}
        <div className="col-span-2 space-y-6">
          {/* -------- BASIC INFORMATION -------- */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-gray-900">Basic Information</h2>
            </div>
            <div className="px-6 py-5 space-y-4">
              {/* Package Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Package Title</label>
                <input
                  placeholder="e.g. Royal Rajasthan Heritage Tour"
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                />
              </div>

              {/* Origin + Destination */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Origin City</label>
                  <input
                    list="from-cities"
                    placeholder="e.g. Hyderabad"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.from}
                    onChange={(e) => setForm((prev) => ({ ...prev, from: e.target.value }))}
                  />
                  <datalist id="from-cities">
                    {cities.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Destination</label>
                  <input
                    list="to-cities"
                    placeholder="e.g. Delhi"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.location}
                    onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  />
                  <datalist id="to-cities">
                    {cities.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Days + Nights */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Days</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 5"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.days}
                    onChange={(e) => setForm((prev) => ({ ...prev, days: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Nights</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 4"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.nights}
                    onChange={(e) => setForm((prev) => ({ ...prev, nights: e.target.value }))}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Description</label>
                <textarea
                  rows={4}
                  placeholder="Describe what makes this package special..."
                  className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition resize-none"
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>

              {/* Category + Affordability */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition bg-white"
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="Luxury">Luxury</option>
                    <option value="Budget">Budget</option>
                    <option value="Standard">Standard</option>
                    <option value="longWeekend">Long Weekend</option>
                    <option value="honeymoon">Honeymoon</option>
                    <option value="beach">Beach Side Stay</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Affordability</label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition bg-white"
                    value={form.affordability}
                    onChange={(e) => setForm((prev) => ({ ...prev, affordability: e.target.value }))}
                  >
                    <option value="Budget">Budget</option>
                    <option value="Standard">Standard</option>
                    <option value="Premium">Premium</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* -------- PACKAGE MEDIA -------- */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-gray-900">Package Media</h2>
            </div>
            <div className="px-6 py-5">
              <div className="grid grid-cols-2 gap-6">
                {/* Cover Image */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cover Image</label>
                  <div
                    onClick={() => coverInputRef.current?.click()}
                    className="border-2 border-dashed border-gray-300 rounded-xl h-48 flex flex-col items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition group overflow-hidden relative"
                  >
                    {coverPreview ? (
                      <>
                        <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                          <span className="text-white text-sm font-medium">Change Cover</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <svg className="w-10 h-10 text-gray-300 group-hover:text-blue-400 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <p className="text-sm text-gray-400 mt-2">Click to upload the cover image</p>
                      </>
                    )}
                  </div>
                  <input ref={coverInputRef} type="file" accept="image/*" hidden onChange={handleCoverUpload} />
                </div>

                {/* Gallery */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gallery Upload</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="border border-gray-200 rounded-lg h-[5.5rem] overflow-hidden relative group bg-gray-50"
                      >
                        {galleryPreviews[idx] ? (
                          <>
                            <img src={galleryPreviews[idx]} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => removeGalleryImage(idx)}
                              className="absolute top-1 right-1 bg-black/60 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 hover:bg-red-600 transition"
                            >
                              x
                            </button>
                          </>
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                    ))}
                    {/* Upload button slot */}
                    <div
                      onClick={() => galleryInputRef.current?.click()}
                      className="border-2 border-dashed border-gray-300 rounded-lg h-[5.5rem] flex items-center justify-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition"
                    >
                      <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">Drag images here to upload to gallery</p>
                  <p className="text-xs text-gray-400">Supports JPG, PNG, WEBP</p>
                  <input ref={galleryInputRef} type="file" accept="image/*" multiple hidden onChange={handleGalleryUpload} />
                </div>
              </div>
            </div>
          </div>

          {/* -------- ITINERARY BUILDER -------- */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                </div>
                <h2 className="text-base font-semibold text-gray-900">Itinerary Builder</h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    itinerary: [
                      ...prev.itinerary,
                      { title: "", description: "", activities: [] },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add New Day
              </button>
            </div>
            <div className="px-6 py-5 space-y-4">
              {form.itinerary.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <svg className="w-10 h-10 mx-auto mb-2 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                  </svg>
                  <p className="text-sm">No days added yet. Click "Add New Day" to start building your itinerary.</p>
                </div>
              )}
              {form.itinerary.map((day, index) => (
                <div key={index} className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
                  <div className="flex items-start gap-4">
                    {/* Day number badge */}
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-sm font-bold">{index + 1}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Title row */}
                      <div className="flex items-center justify-between mb-3">
                        <input
                          placeholder={`Day ${index + 1} - Arrival & Check-in`}
                          className="text-base font-semibold text-gray-900 bg-transparent border-none outline-none flex-1 placeholder-gray-400"
                          value={day.title}
                          onChange={(e) => {
                            const updated = [...form.itinerary];
                            updated[index].title = e.target.value;
                            setForm((prev) => ({ ...prev, itinerary: updated }));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const updated = [...form.itinerary];
                            updated.splice(index, 1);
                            setForm((prev) => ({ ...prev, itinerary: updated }));
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition ml-2"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>

                      {/* Activities list */}
                      {day.activities && day.activities.length > 0 && (
                        <ul className="space-y-1.5 mb-3">
                          {day.activities.map((act, i) => (
                            <li key={i} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-100">
                              <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                                <span className="text-sm text-gray-700">{act.name}</span>
                                <span className="text-xs text-gray-400">
                                  {act.price ? `$${act.price}` : ""} {act.duration ? `- ${act.duration}` : ""}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...form.itinerary];
                                  updated[index].activities = updated[index].activities.filter((_, idx) => idx !== i);
                                  setForm((prev) => ({ ...prev, itinerary: updated }));
                                }}
                                className="text-gray-400 hover:text-red-500 transition"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Add activity link */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDayIndex(index);
                          setShowActivityModal(true);
                        }}
                        className="text-sm text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add Activity
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* -------- HOTELS & ACTIVITIES -------- */}
          <div className="grid grid-cols-2 gap-6">
            {/* Hotels Card */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">Hotels</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHotelModal(true)}
                  className="w-7 h-7 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center transition"
                >
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
              <div className="px-5 py-4 space-y-3">
                {form.hotels.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">No hotels added yet</p>
                )}
                {form.hotels.map((h, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 relative">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{h.name}</p>
                      <p className="text-xs text-gray-500 flex items-center gap-1.5 mt-0.5">
                        {h.city && <span>{h.city}</span>}
                        {h.starRating && (
                          <>
                            <span className="text-gray-300">|</span>
                            <span className="text-yellow-500">{"*".repeat(Number(h.starRating))}</span>
                          </>
                        )}
                        {h.nights && (
                          <>
                            <span className="text-gray-300">|</span>
                            <span>{h.nights}N</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setActiveHotelMenu(activeHotelMenu === i ? null : i)}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>
                      {activeHotelMenu === i && (
                        <div className="absolute right-0 mt-1 w-28 bg-white border border-gray-200 rounded-lg shadow-lg z-10 overflow-hidden">
                          <button
                            onClick={() => {
                              setEditingHotelIndex(i);
                              setEditingHotelData(h);
                              setShowHotelModal(true);
                              setActiveHotelMenu(null);
                            }}
                            className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              removeItem("hotels", i);
                              setActiveHotelMenu(null);
                            }}
                            className="block w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activities Card */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-gray-900">Activities</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDayIndex(null);
                    setShowActivityModal(true);
                  }}
                  className="w-7 h-7 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center transition"
                >
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </button>
              </div>
              <div className="px-5 py-4 space-y-3">
                {form.activities.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">No activities added yet</p>
                )}
                {form.activities.map((a, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 relative">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{a.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {a.duration && <span>{a.duration}</span>}
                        {a.price && (
                          <>
                            <span className="text-gray-300 mx-1">|</span>
                            <span>${a.price}</span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setActiveActivityMenu(activeActivityMenu === i ? null : i)}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded transition"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4zm0 6a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>
                      {activeActivityMenu === i && (
                        <div className="absolute right-0 mt-1 w-28 bg-white border border-gray-200 rounded-lg shadow-lg z-10 overflow-hidden">
                          <button
                            onClick={() => {
                              setEditingActivityIndex(i);
                              setEditingActivityData(a);
                              setShowActivityModal(true);
                              setActiveActivityMenu(null);
                            }}
                            className="block w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              removeItem("activities", i);
                              setActiveActivityMenu(null);
                            }}
                            className="block w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* -------- TRANSPORT -------- */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-gray-900">Transport</h2>
            </div>
            <div className="px-6 py-5 space-y-5">
              <div className="grid grid-cols-2 gap-6">
                {/* Flight toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Flight Included</p>
                    <p className="text-xs text-gray-500 mt-0.5">Include round-trip flights in package</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, flightIncluded: !prev.flightIncluded }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      form.flightIncluded ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${
                        form.flightIncluded ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Airport Transfer toggle */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Airport Transfers</p>
                    <p className="text-xs text-gray-500 mt-0.5">Include airport pick-up & drop-off</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        airportTransfer: prev.airportTransfer === "Included" ? "Not Included" : "Included",
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      form.airportTransfer === "Included" ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${
                        form.airportTransfer === "Included" ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Local Transport Tags */}
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Local Transport Type</p>
                <div className="flex flex-wrap gap-2">
                  {transportOptions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleTransport(option)}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                        form.localTransport.includes(option)
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* -------- PRICING & SETTINGS -------- */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
              <div className="w-9 h-9 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-base font-semibold text-gray-900">Pricing & Settings</h2>
            </div>
            <div className="px-6 py-5 space-y-5">
              {/* Price row */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Base Price ($)</label>
                  <input
                    type="text"
                    placeholder="e.g. 2500"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.price}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) {
                        setForm((prev) => ({ ...prev, price: e.target.value }));
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Discount (%)</label>
                  <input
                    type="text"
                    placeholder="e.g. 10"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.discount}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) {
                        setForm((prev) => ({ ...prev, discount: e.target.value }));
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Final Price ($)</label>
                  <div className="w-full border border-gray-200 bg-gray-50 rounded-lg px-3.5 py-2.5 text-sm text-gray-700 font-medium">
                    ${finalPrice}
                  </div>
                </div>
              </div>

              {/* Toggles row */}
              <div className="grid grid-cols-2 gap-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">EMI Available</p>
                    <p className="text-xs text-gray-500 mt-0.5">Allow installment payments</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, emiAvailable: !prev.emiAvailable }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      form.emiAvailable ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${
                        form.emiAvailable ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Featured Package</p>
                    <p className="text-xs text-gray-500 mt-0.5">Show on homepage banner</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, featured: !prev.featured }))}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      form.featured ? "bg-blue-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow ${
                        form.featured ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Max Booking + Availability */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Max Booking</label>
                  <input
                    type="text"
                    placeholder="e.g. 50"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.maxBooking}
                    onChange={(e) => {
                      if (/^\d*$/.test(e.target.value)) {
                        setForm((prev) => ({ ...prev, maxBooking: e.target.value }));
                      }
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Availability</label>
                  <input
                    type="text"
                    placeholder="e.g. Year Round"
                    className="w-full border border-gray-300 rounded-lg px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                    value={form.availability}
                    onChange={(e) => setForm((prev) => ({ ...prev, availability: e.target.value }))}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN (sidebar preview) ==================== */}
        <div className="space-y-6">
          {/* Quick Summary */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Package Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Title</span>
                <span className="text-gray-900 font-medium truncate ml-4 max-w-[140px]">{form.name || "--"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Route</span>
                <span className="text-gray-900 font-medium truncate ml-4 max-w-[140px]">
                  {form.from && form.location ? `${form.from} to ${form.location}` : "--"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Duration</span>
                <span className="text-gray-900 font-medium">
                  {form.days && form.nights ? `${form.days}D / ${form.nights}N` : "--"}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Category</span>
                <span className="text-gray-900 font-medium">{form.category}</span>
              </div>
              <hr className="border-gray-100" />
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Base Price</span>
                <span className="text-gray-900 font-medium">{form.price ? `$${form.price}` : "--"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Discount</span>
                <span className="text-green-600 font-medium">{form.discount ? `${form.discount}%` : "--"}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Final Price</span>
                <span className="text-blue-600 font-bold text-base">${finalPrice}</span>
              </div>
              <hr className="border-gray-100" />
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Hotels</span>
                <span className="text-gray-900 font-medium">{form.hotels.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Activities</span>
                <span className="text-gray-900 font-medium">{form.activities.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Itinerary Days</span>
                <span className="text-gray-900 font-medium">{form.itinerary.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Images</span>
                <span className="text-gray-900 font-medium">{(coverImage ? 1 : 0) + galleryFiles.length}</span>
              </div>
            </div>
          </div>

          {/* Status indicators */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Completion Status</h3>
            <div className="space-y-3">
              {[
                { label: "Basic Info", done: form.name && form.location },
                { label: "Cover Image", done: !!coverImage },
                { label: "Itinerary", done: form.itinerary.length > 0 },
                { label: "Hotels", done: form.hotels.length > 0 },
                { label: "Pricing", done: !!form.price },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-2.5">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center ${
                      item.done ? "bg-green-100" : "bg-gray-100"
                    }`}
                  >
                    {item.done ? (
                      <svg className="w-3 h-3 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <div className="w-2 h-2 bg-gray-300 rounded-full" />
                    )}
                  </div>
                  <span className={`text-sm ${item.done ? "text-gray-900" : "text-gray-400"}`}>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ==================== FOOTER ==================== */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-8 py-4 flex items-center justify-end gap-3 z-30">
        <button
          type="button"
          onClick={() => navigate("/packages")}
          className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            setForm((prev) => ({ ...prev, status: false }));
            handlePublish();
          }}
          className="px-6 py-2.5 border border-blue-600 rounded-lg text-sm font-medium text-blue-600 hover:bg-blue-50 transition"
        >
          Save Draft
        </button>
        <button
          type="button"
          onClick={handlePublish}
          disabled={isPublishing}
          className={`px-6 py-2.5 rounded-lg text-sm font-medium text-white transition ${
            isPublishing
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 shadow-sm"
          }`}
        >
          {isPublishing ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Publishing...
            </span>
          ) : (
            "Submit Package"
          )}
        </button>
      </div>

      {/* ==================== MODALS ==================== */}
      {showHotelModal && (
        <HotelModal
          initialData={editingHotelData}
          onClose={() => {
            setShowHotelModal(false);
            setEditingHotelIndex(null);
            setEditingHotelData(null);
          }}
          onSave={(hotelData) => {
            setForm((prev) => {
              const updatedHotels = [...prev.hotels];
              if (editingHotelIndex !== null) {
                updatedHotels[editingHotelIndex] = hotelData;
              } else {
                updatedHotels.push(hotelData);
              }
              return { ...prev, hotels: updatedHotels };
            });
            setShowHotelModal(false);
            setEditingHotelIndex(null);
            setEditingHotelData(null);
          }}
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
          onSave={(activityData) => {
            setForm((prev) => {
              const updatedActivities = [...prev.activities];
              if (editingActivityIndex !== null) {
                updatedActivities[editingActivityIndex] = activityData;
              } else {
                updatedActivities.push(activityData);
              }

              const updatedItinerary = [...prev.itinerary];
              if (selectedDayIndex !== null) {
                updatedItinerary[selectedDayIndex].activities =
                  updatedItinerary[selectedDayIndex].activities || [];
                updatedItinerary[selectedDayIndex].activities.push(activityData);
              }

              return {
                ...prev,
                activities: updatedActivities,
                itinerary: updatedItinerary,
              };
            });
            setShowActivityModal(false);
            setEditingActivityIndex(null);
            setEditingActivityData(null);
            setSelectedDayIndex(null);
          }}
        />
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white w-[420px] rounded-2xl p-7 text-center shadow-2xl">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Package Published Successfully!</h2>
            <p className="text-sm text-gray-500 mb-6">
              Your new travel package{" "}
              <span className="font-semibold text-gray-700">"{createdPackage?.name}"</span> is now
              live and available for booking.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={() => navigate("/packages")}
                className="bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium transition"
              >
                View Live Package
              </button>
              <button
                onClick={() => navigate("/packages", { state: { refresh: true } })}
                className="border border-gray-300 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Back to Packages
              </button>
            </div>
            <div className="mt-6 pt-5 border-t border-gray-100">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                What's Next?
              </p>
              <button
                onClick={() => {
                  setShowSuccessModal(false);
                  setForm({
                    name: "",
                    from: "",
                    location: "",
                    country: "",
                    days: "",
                    nights: "",
                    description: "",
                    price: "",
                    discount: "",
                    category: "Luxury",
                    affordability: "Standard",
                    status: true,
                    images: [],
                    itinerary: [],
                    hotels: [],
                    activities: [],
                    flightIncluded: true,
                    airportTransfer: "Included",
                    localTransport: [],
                    emiAvailable: false,
                    featured: false,
                    maxBooking: "",
                    availability: "",
                  });
                  setCoverImage(null);
                  setCoverPreview(null);
                  setGalleryPreviews([]);
                  setGalleryFiles([]);
                }}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                + Create Another Package
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreatePackage;
