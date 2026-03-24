import { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { useAppContext } from "../../context/AppContext";

const ListUsers = () => {
  const { axios, getToken, user } = useAppContext();

  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAllUsers = async () => {
    try {
      const { data } = await axios.get("/api/admin/all-users", {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setUsers(data.users || []);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchAllUsers();
    }
  }, [user]);

  return !isLoading ? (
    <>
      <Title text1="List" text2="Users" />
      <div className="max-w-5xl mt-6 overflow-x-auto">
        <table className="w-full border-collapse rounded-md overflow-hidden text-nowrap">
          <thead>
            <tr className="bg-primary/20 text-left text-white">
              <th className="p-2 font-medium pl-5">Name</th>
              <th className="p-2 font-medium">Email</th>
              <th className="p-2 font-medium">Role</th>
              <th className="p-2 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody className="text-sm font-light">
            {users.map((item) => (
              <tr
                key={item._id}
                className="border-b border-primary/20 bg-primary/5 even:bg-primary/10"
              >
                <td className="p-2 pl-5 min-w-45">
                  {`${item.firstname || ""} ${item.lastname || ""}`.trim() || "N/A"}
                </td>
                <td className="p-2">{item.email}</td>
                <td className="p-2">{item.isAdmin ? "Admin" : "User"}</td>
                <td className="p-2">
                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <Loading />
  );
};

export default ListUsers;
