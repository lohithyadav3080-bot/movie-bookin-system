import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

export const AppContext = createContext();
const failedImageUrls = new Set();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [shows, setShows] = useState([]);
  const [favoriteMovies, setFavoriteMovies] = useState([]);

  const image_base_url = import.meta.env.VITE_IMAGE_BASE_URL || "";
  const fallbackImage = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="#1f2937"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-family="Arial, sans-serif" font-size="28">No Image</text></svg>'
  )}`;

  const getImageUrl = (path) => {
    if (!path) return fallbackImage;
    if (typeof path !== "string") return fallbackImage;

    const normalizedPath = path.trim();
    if (!normalizedPath || normalizedPath === "N/A") return fallbackImage;

    if (normalizedPath.startsWith("data:image/")) return normalizedPath;

    if (normalizedPath.startsWith("http")) {
      if (failedImageUrls.has(normalizedPath)) {
        return fallbackImage;
      }

      if (
        normalizedPath.includes("@@") ||
        normalizedPath.includes("%40%40")
      ) {
        return fallbackImage;
      }

      try {
        const parsedUrl = new URL(normalizedPath);
        if (!["http:", "https:"].includes(parsedUrl.protocol)) {
          return fallbackImage;
        }
        return normalizedPath;
      } catch {
        return fallbackImage;
      }
    }

    return `${image_base_url}${normalizedPath}`;
  };

  const handleImageError = (event) => {
    const currentSrc = event.currentTarget.currentSrc || event.currentTarget.src;
    if (currentSrc && currentSrc.startsWith("http")) {
      failedImageUrls.add(currentSrc);
    }
    event.currentTarget.onerror = null;
    event.currentTarget.src = fallbackImage;
  };

  const location = useLocation();
  const navigate = useNavigate();

  const getToken = () => localStorage.getItem("token") || "";

  const parseToken = (token) => {
    try {
      const payload = token.split(".")[1];
      if (!payload) return null;
      return JSON.parse(atob(payload));
    } catch {
      return null;
    }
  };

  const isTokenExpired = (token) => {
    const parsed = parseToken(token);
    if (!parsed?.exp) return true;
    return Date.now() >= parsed.exp * 1000;
  };

  const logout = (redirectPath = "/login") => {
    localStorage.removeItem("token");
    setUser(null);
    setIsAdmin(false);
    setFavoriteMovies([]);
    if (location.pathname !== redirectPath) {
      navigate(redirectPath);
    }
  };

  const fetchProfile = async () => {
    try {
      const token = getToken();

      if (!token) {
        setUser(null);
        return;
      }

      if (isTokenExpired(token)) {
        toast.error("Session expired. Please login again.");
        logout("/login");
        return;
      }

      const { data } = await axios.get("/api/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setUser(data.user);
        setIsAdmin(!!data.user?.isAdmin);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    } catch {
      setUser(null);
      setIsAdmin(false);
      logout("/login");
    } finally {
      setAuthLoading(false);
    }
  };

  const loginUser = (token, userData) => {
    localStorage.setItem("token", token);
    setUser(userData);
    setIsAdmin(!!userData?.isAdmin);
  };

  const fetchIsAdmin = async () => {
    setAdminLoading(true);
    try {
      const token = getToken();

      if (!token) {
        setIsAdmin(false);
        return;
      }

      const { data } = await axios.get("/api/admin/is-admin", {
        headers: { Authorization: `Bearer ${token}` },
      });

      setIsAdmin(data.isAdmin);

      if (!data.isAdmin && location.pathname.startsWith("/admin")) {
        navigate("/dashboard");
        toast.error("You are not authorized to access admin dashboard");
      }
    } catch (error) {
      if (error.code === "ERR_NETWORK") {
        toast.error("Backend server is not reachable on http://localhost:3000");
        return;
      } else if (error.response?.data?.message) {
        setIsAdmin(false);
        toast.error(error.response.data.message);
      } else {
        setIsAdmin(false);
      }
    } finally {
      setAdminLoading(false);
    }
  };

  const fetchShows = async () => {
    try {
      const { data } = await axios.get("/api/show/all");

      if (data.success) {
        setShows(data.shows);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error("Unable to load movies right now");
    }
  };

  const fetchFavoriteMovies = async () => {
    try {
      const token = getToken();
      if (!token) {
        setFavoriteMovies([]);
        return;
      }

      const { data } = await axios.get("/api/user/favorites", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success) {
        setFavoriteMovies(data.movies);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    fetchShows();
    fetchProfile();
  }, []);

  useEffect(() => {
    if (user) {
      fetchIsAdmin();
      fetchFavoriteMovies();
    } else {
      setAdminLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => {
      const token = getToken();
      if (token && isTokenExpired(token)) {
        toast.error("Session expired. Please login again.");
        logout("/login");
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [location.pathname]);

  const value = {
    axios,
    fetchIsAdmin,
    fetchShows,
    user,
    setUser,
    authLoading,
    adminLoading,
    getToken,
    navigate,
    isAdmin,
    loginUser,
    logout,
    shows,
    favoriteMovies,
    fetchFavoriteMovies,
    image_base_url,
    getImageUrl,
    fallbackImage,
    handleImageError,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => useContext(AppContext);
