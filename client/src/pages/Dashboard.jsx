import { useAppContext } from "../context/AppContext";

const Dashboard = () => {
  const { user } = useAppContext();

  return (
    <div className="min-h-[80vh] pt-30 md:pt-40 px-6 md:px-16 lg:px-40">
      <h1 className="text-3xl font-semibold">Dashboard</h1>
      <p className="text-gray-400 mt-2">You are logged in successfully.</p>
      <div className="mt-6 bg-primary/10 border border-primary/20 rounded-xl p-5 max-w-xl">
        <p className="text-sm text-gray-400">Name</p>
        <p className="font-medium text-lg">
          {user?.firstname} {user?.lastname}
        </p>
        <p className="text-sm text-gray-400 mt-4">Email</p>
        <p className="font-medium">{user?.email}</p>
      </div>
    </div>
  );
};

export default Dashboard;
