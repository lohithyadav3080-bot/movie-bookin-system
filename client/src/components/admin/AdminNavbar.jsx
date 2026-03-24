import { Link } from "react-router-dom";
import { LogOutIcon } from "lucide-react";
import { assets } from "../../assets/assets";
import { useAppContext } from "../../context/AppContext";

const AdminNavbar = () => {
  const { logout } = useAppContext();

  return (
    <div className="flex items-center justify-between px-6 md:px-10 h-16 border-b border-gray-300/30">
      <Link to="/">
        <img src={assets.logo} alt="logo" className="w-36 h-auto" />
      </Link>
      <button
        onClick={() => logout("/login")}
        className="inline-flex items-center gap-2 text-sm border border-gray-500/40 px-3 py-1.5 rounded-md hover:border-primary hover:text-primary transition cursor-pointer"
      >
        <LogOutIcon className="w-4 h-4" />
        Logout
      </button>
    </div>
  );
};

export default AdminNavbar;
