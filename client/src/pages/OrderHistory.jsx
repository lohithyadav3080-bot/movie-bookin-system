import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const OrderHistory = () => {
  const currency = "₹";
  const { axios, getToken, logout } = useAppContext();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      const { data } = await axios.get("/api/payment/history", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      if (data.success) {
        setOrders(data.orders);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div className="min-h-[80vh] pt-30 md:pt-40 px-6 md:px-16 lg:px-40">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">Order History</h1>
          <button
            onClick={() => logout()}
            className="text-sm underline cursor-pointer"
          >
            Logout
          </button>
        </div>

        <p className="text-sm text-yellow-300 mt-2">Demo Payment Only</p>

        {loading ? (
          <div className="mt-6 inline-flex items-center gap-2">
            <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="mt-6 p-4 rounded-lg border border-gray-600/40 bg-black/20">
            No demo orders found yet.
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((order) => (
              <div
                key={order._id}
                className="p-4 rounded-lg border border-primary/20 bg-primary/10"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="font-medium">Transaction: {order.transactionId}</p>
                  <span className="text-xs px-2 py-1 rounded-full border border-green-500/30 text-green-300 bg-green-500/10">
                    {order.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-300">
                  Amount: {currency}
                  {order.amount}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderHistory;
