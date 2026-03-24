import Navbar from "./components/Navbar";
import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Home from "./pages/Home";
import Movies from "./pages/Movies";
import Theaters from "./pages/Theaters";
import Releases from "./pages/Releases";
import MovieDetails from "./pages/MovieDetails";
import SeatLayout from "./pages/SeatLayout";
import MyBookings from "./pages/MyBookings";
import Favorite from "./pages/Favorite";
import { Toaster } from "react-hot-toast";
import Footer from "./components/Footer";
import Layout from "./pages/admin/Layout";
import Dashboard from "./pages/admin/Dashboard";
import AddShows from "./pages/admin/AddShows";
import ListShows from "./pages/admin/ListShows";
import ListBookings from "./pages/admin/ListBookings";
import ListUsers from "./pages/admin/ListUsers";
import { useAppContext } from "./context/AppContext";
import Loading from "./components/Loading";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import DashboardHome from "./pages/Dashboard";
import { Navigate } from "react-router-dom";
import DemoPayment from "./pages/DemoPayment";
import OrderHistory from "./pages/OrderHistory";
import OpeningSplash from "./components/OpeningSplash";

const ProtectedRoute = ({ children, requireAdmin = false }) => {
  const { user, isAdmin, authLoading, adminLoading } = useAppContext();

  if (authLoading) return <Loading />;

  if (!user) return <Navigate to="/login" replace />;

  if (requireAdmin) {
    if (adminLoading) return <Loading />;
    if (!isAdmin) return <Navigate to="/dashboard" replace />;
  }

  return children;
};

const App = () => {
  const [showOpeningSplash, setShowOpeningSplash] = useState(true);
  const pathname = useLocation().pathname;
  const isAdminRoute = pathname.startsWith("/admin");
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    const splashTimeout = setTimeout(() => {
      setShowOpeningSplash(false);
    }, 2200);

    return () => clearTimeout(splashTimeout);
  }, []);

  return (
    <>
      {showOpeningSplash && <OpeningSplash />}
      <Toaster />
      {!isAdminRoute && !isAuthPage && <Navbar />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/movies"
          element={
            <ProtectedRoute>
              <Movies />
            </ProtectedRoute>
          }
        />
        <Route
          path="/theaters"
          element={
            <ProtectedRoute>
              <Theaters />
            </ProtectedRoute>
          }
        />
        <Route
          path="/releases"
          element={
            <ProtectedRoute>
              <Releases />
            </ProtectedRoute>
          }
        />
        <Route
          path="/movies/:id"
          element={
            <ProtectedRoute>
              <MovieDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/movies/:id/:date"
          element={
            <ProtectedRoute>
              <SeatLayout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute>
              <MyBookings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment/:bookingId"
          element={
            <ProtectedRoute>
              <DemoPayment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedRoute>
              <OrderHistory />
            </ProtectedRoute>
          }
        />
        <Route path="/loading/:nextUrl" element={<Loading />} />
        <Route
          path="/favorite"
          element={
            <ProtectedRoute>
              <Favorite />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute requireAdmin>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="add-shows" element={<AddShows />} />
          <Route path="list-shows" element={<ListShows />} />
          <Route path="list-bookings" element={<ListBookings />} />
          <Route path="users" element={<ListUsers />} />
        </Route>
      </Routes>
      {!isAdminRoute && !isAuthPage && <Footer />}
    </>
  );
};

export default App;
