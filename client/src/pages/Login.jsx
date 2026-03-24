import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Login = () => {
  const navigate = useNavigate();
  const { axios, loginUser } = useAppContext();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const isDisabled = useMemo(
    () => !form.email.trim() || !form.password.trim() || loading,
    [form, loading]
  );

  const validate = () => {
    const nextErrors = {};

    if (!form.email.trim()) nextErrors.email = "Email is required";
    else if (!emailRegex.test(form.email.trim()))
      nextErrors.email = "Please enter a valid email";

    if (!form.password.trim()) nextErrors.password = "Password is required";
    else if (form.password.trim().length < 6)
      nextErrors.password = "Password must be at least 6 characters";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    try {
      setLoading(true);
      const payload = {
        email: form.email.trim().toLowerCase(),
        password: form.password.trim(),
      };

      const { data } = await axios.post("/api/auth/login", payload);

      if (data.success) {
        loginUser(data.token, data.user);
        toast.success("Login successful");
        navigate(data.user?.isAdmin ? "/admin" : "/dashboard");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-primary/10 border border-primary/20 rounded-xl p-6"
      >
        <h1 className="text-2xl font-semibold">Login</h1>
        <p className="text-sm text-gray-400 mt-1">Welcome back</p>

        <div className="mt-6">
          <label className="text-sm">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
            className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
            placeholder="you@example.com"
          />
          {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email}</p>}
        </div>

        <div className="mt-4">
          <label className="text-sm">Password</label>
          <input
            type="password"
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
            className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
            placeholder="******"
          />
          {errors.password && (
            <p className="text-red-400 text-sm mt-1">{errors.password}</p>
          )}
        </div>

        <button
          disabled={isDisabled}
          className="w-full mt-6 bg-primary text-white py-2 rounded-md cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Logging in...
            </span>
          ) : (
            "Login"
          )}
        </button>

        <p className="text-sm text-gray-400 mt-4">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-primary">
            Signup
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Login;
