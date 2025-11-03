import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
  Navigate,
} from "react-router-dom";

// === Fetch danh sách ảnh từ API ===
async function fetchPhotos(page = 1, limit = 20) {
  const res = await fetch(
    `https://picsum.photos/v2/list?page=${page}&limit=${limit}`
  );
  if (!res.ok) throw new Error("Không thể tải ảnh");
  return res.json();
}

// === Component chính: Danh sách ảnh + Infinite scroll ===
function PhotoList() {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const sentinelRef = useRef(null);

  // === Hàm fetch ảnh ===
  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const newPhotos = await fetchPhotos(page);
      if (newPhotos.length === 0) setHasMore(false);

      // Chờ tất cả ảnh trong batch load xong mới hiển thị
      await Promise.all(
        newPhotos.map(
          (p) =>
            new Promise((resolve) => {
              const img = new Image();
              img.src = `https://picsum.photos/id/${p.id}/400/300.webp`;
              img.onload = resolve;
              img.onerror = resolve;
            })
        )
      );

      // Gộp batch mới sau khi load xong toàn bộ ảnh
      setPhotos((prev) => [...prev, ...newPhotos]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  // === Fetch khi đổi trang ===
  useEffect(() => {
    loadPhotos();
  }, [page, loadPhotos]);

  // === Infinite scroll ===
  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) {
          setPage((p) => p + 1);
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [loading, hasMore]);

  // === Skeleton placeholder ===
  const renderSkeletons = () =>
    Array.from({ length: 10 }).map((_, i) => (
      <div
        key={`skeleton-${i}`}
        className="bg-gray-200 rounded-xl aspect-[4/3] min-h-[200px] animate-pulse"
      ></div>
    ));

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Header */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b shadow-sm p-4 flex justify-between items-center z-10">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">
          📸 Picsum Photo Gallery
        </h1>
        <Link
          to="/photos"
          className="text-sm text-blue-600 hover:text-blue-800 underline"
        >
          Trang chủ
        </Link>
      </header>

      {/* Grid ảnh */}
      <main className="p-4 sm:p-8 transition-opacity duration-500">
        <section className="grid gap-4 sm:gap-6 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {photos.length === 0 && loading ? renderSkeletons() : photos.map((photo) => (
            <PhotoCard key={photo.id} photo={photo} />
          ))}
        </section>

        {/* Loading / End */}
        <div
          ref={sentinelRef}
          className="flex items-center justify-center mt-8 text-gray-500"
        >
          {loading && photos.length > 0 && (
            <div className="flex items-center gap-2">
              <svg
                className="animate-spin h-6 w-6 text-blue-600"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                />
              </svg>
              <span>Đang tải thêm...</span>
            </div>
          )}
          {!loading && !hasMore && <span>Đã tải hết ảnh 📷</span>}
        </div>

        {error && (
          <div className="text-center mt-6 text-red-500">Lỗi: {error}</div>
        )}
      </main>
    </div>
  );
}


// === Component từng ảnh ===
function PhotoCard({ photo }) {
  const [loaded, setLoaded] = useState(false);
  const thumb = `https://picsum.photos/id/${photo.id}/400/300`;

  return (
    <Link
      to={`/photos/${photo.id}`}
      className="group block bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition duration-300 transform hover:-translate-y-1"
    >
      <div className="relative w-full aspect-[4/3] overflow-hidden min-h-[200px] bg-gray-200">
        {!loaded && (
          <div className="absolute inset-0 bg-gray-200 animate-pulse"></div>
        )}
        <img
          src={thumb}
          alt={photo.author}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`w-full h-full object-cover transition-transform duration-300 ${
            loaded ? "group-hover:scale-105" : "opacity-0"
          }`}
        />
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-gray-800 truncate">
          {photo.author}
        </p>
        <p className="text-xs text-gray-500">ID: {photo.id}</p>
      </div>
    </Link>
  );
}

// === Trang chi tiết ảnh ===
function PhotoDetail() {
  const { id } = useParams();
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`https://picsum.photos/id/${id}/info`)
      .then((res) => {
        if (!res.ok) throw new Error("Không thể tải ảnh chi tiết");
        return res.json();
      })
      .then((data) => setPhoto(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        <span>Đang tải chi tiết ảnh...</span>
      </div>
    );

  if (error)
    return (
      <div className="p-6 text-center">
        <p className="text-red-600 mb-4">{error}</p>
        <Link to="/photos" className="text-blue-600 underline">
          ← Quay lại thư viện
        </Link>
      </div>
    );

  if (!photo)
    return (
      <div className="p-6 text-center">
        <p>Không tìm thấy ảnh.</p>
        <Link to="/photos" className="text-blue-600 underline">
          ← Quay lại thư viện
        </Link>
      </div>
    );

  const fullImg = `https://picsum.photos/id/${photo.id}/1200/800`;

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <Link
        to="/photos"
        className="text-blue-600 underline hover:text-blue-800 text-sm"
      >
        ← Quay lại thư viện
      </Link>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Ảnh lớn */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-md overflow-hidden">
          <img
            src={fullImg}
            alt={photo.author}
            className="w-full h-auto object-cover"
          />
        </div>

        {/* Thông tin ảnh */}
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-semibold mb-2 text-gray-800">
            Ảnh của {photo.author}
          </h2>
          <p className="text-sm text-gray-600 mb-4">ID: {photo.id}</p>

          <div className="text-sm text-gray-700 space-y-2">
            <p>
              <span className="font-semibold">Kích thước:</span> {photo.width} ×{" "}
              {photo.height}
            </p>
            <p>
              <span className="font-semibold">Liên kết gốc:</span>{" "}
              <a
                href={photo.url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 underline hover:text-blue-800"
              >
                Mở ảnh gốc
              </a>
            </p>
            <p>
              <span className="font-semibold">Tải ảnh:</span>{" "}
              <a
                href={photo.download_url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 underline hover:text-blue-800"
              >
                {photo.download_url}
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// === App chính ===
export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/photos" replace />} />
        <Route path="/photos" element={<PhotoList />} />
        <Route path="/photos/:id" element={<PhotoDetail />} />
      </Routes>
    </Router>
  );
}
