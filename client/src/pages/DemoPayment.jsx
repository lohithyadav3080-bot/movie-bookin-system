import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";
import { useNavigate, useParams } from "react-router-dom";
import Loading from "../components/Loading";
import { CheckCircle2Icon } from "lucide-react";

const cardNumberRegex = /^\d{16}$/;
const cvvRegex = /^\d{3}$/;
const expiryRegex = /^(0[1-9]|1[0-2])\/\d{2}$/;
const upiRegex = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

const paymentMethods = [
  { id: "card", label: "Card" },
  { id: "upi", label: "UPI" },
  { id: "netbanking", label: "Net Banking" },
];

const bankOptions = ["HDFC", "ICICI", "SBI", "Axis", "Kotak"];

const DemoPayment = () => {
  const currency = "₹";
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const { axios, getToken } = useAppContext();

  const [booking, setBooking] = useState(null);
  const [isBookingLoading, setIsBookingLoading] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState("card");

  const [form, setForm] = useState({
    cardNumber: "",
    expiry: "",
    cvv: "",
    upiId: "",
    bankName: bankOptions[0],
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);

  const fetchBookingPaymentDetails = async () => {
    try {
      setIsBookingLoading(true);
      const { data } = await axios.get(`/api/payment/booking/${bookingId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      if (data.success) {
        setBooking(data.booking);
      } else {
        toast.error(data.message || "Unable to load booking details");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load booking");
      navigate("/my-bookings");
    } finally {
      setIsBookingLoading(false);
    }
  };

  useEffect(() => {
    fetchBookingPaymentDetails();
  }, [bookingId]);

  const seatsCount = booking?.seats?.length || 0;

  const isDisabled = useMemo(
    () => {
      if (!booking || booking.isPaid || isLoading) return true;

      if (paymentMethod === "card") {
        return (
          !form.cardNumber.trim() ||
          !form.expiry.trim() ||
          !form.cvv.trim()
        );
      }

      if (paymentMethod === "upi") {
        return !form.upiId.trim();
      }

      if (paymentMethod === "netbanking") {
        return !form.bankName;
      }

      return true;
    },
    [booking, form, isLoading, paymentMethod]
  );

  const validate = () => {
    const nextErrors = {};

    if (paymentMethod === "card") {
      if (!form.cardNumber.trim()) {
        nextErrors.cardNumber = "Card number is required";
      } else if (!cardNumberRegex.test(form.cardNumber.trim())) {
        nextErrors.cardNumber = "Card number must be 16 digits";
      }

      if (!form.expiry.trim()) {
        nextErrors.expiry = "Expiry is required";
      } else if (!expiryRegex.test(form.expiry.trim())) {
        nextErrors.expiry = "Use MM/YY format";
      }

      if (!form.cvv.trim()) {
        nextErrors.cvv = "CVV is required";
      } else if (!cvvRegex.test(form.cvv.trim())) {
        nextErrors.cvv = "CVV must be 3 digits";
      }
    }

    if (paymentMethod === "upi") {
      if (!form.upiId.trim()) {
        nextErrors.upiId = "UPI ID is required";
      } else if (!upiRegex.test(form.upiId.trim())) {
        nextErrors.upiId = "Enter a valid UPI ID";
      }
    }

    if (paymentMethod === "netbanking" && !form.bankName) {
      nextErrors.bankName = "Please select a bank";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePay = async (event) => {
    event.preventDefault();

    if (!validate()) return;

    try {
      setIsLoading(true);
      setResult(null);

      const { data } = await axios.post(
        `/api/payment/booking/${bookingId}`,
        {
          paymentMethod,
          cardNumber: form.cardNumber.trim(),
          expiry: form.expiry.trim(),
          cvv: form.cvv.trim(),
          upiId: form.upiId.trim(),
          bankName: form.bankName,
        },
        {
          headers: { Authorization: `Bearer ${getToken()}` },
        }
      );

      setResult({ type: "success", message: data.message, transactionId: data.transactionId });
      toast.success(data.message);
    } catch (error) {
      const message = error.response?.data?.message || "Payment failed";
      const transactionId = error.response?.data?.transactionId || "N/A";
      setResult({ type: "error", message, transactionId });
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isBookingLoading) {
    return <Loading />;
  }

  if (!booking) {
    return null;
  }

  if (result?.type === "success") {
    return (
      <div className="min-h-[80vh] pt-30 md:pt-40 px-6 md:px-16 lg:px-40">
        <div className="max-w-xl mx-auto bg-primary/10 border border-primary/20 rounded-xl p-6 text-center">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-green-500/20 border border-green-500/40">
            <CheckCircle2Icon className="h-9 w-9 text-green-400" />
          </div>

          <h1 className="text-2xl font-semibold mt-4">Payment Successful</h1>
          <p className="text-sm text-gray-300 mt-2">{result.message}</p>

          <div className="mt-6 p-4 rounded-lg bg-black/20 border border-gray-600/40 text-left space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Movie</span>
              <span>{booking.movieTitle}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Seats</span>
              <span>{booking.seats.join(", ") || "-"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Amount Paid</span>
              <span>
                {currency}
                {booking.amount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Transaction ID</span>
              <span>{result.transactionId}</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => navigate("/my-bookings")}
              className="flex-1 bg-primary py-2 rounded-md font-medium cursor-pointer"
            >
              View My Bookings
            </button>
            <button
              onClick={() => navigate("/")}
              className="flex-1 border border-gray-600 py-2 rounded-md font-medium cursor-pointer"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] pt-30 md:pt-40 px-6 md:px-16 lg:px-40">
      <div className="max-w-3xl mx-auto grid md:grid-cols-5 gap-5">
        <div className="md:col-span-3 bg-primary/10 border border-primary/20 rounded-xl p-6">
          <p className="text-xs px-3 py-1 inline-block rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-400/30">
            Demo Payment Only — No real money is charged
          </p>

          <h1 className="text-2xl font-semibold mt-4">Choose Payment Method</h1>
          <p className="text-sm text-gray-400 mt-1">{booking.movieTitle}</p>

          <div className="grid grid-cols-3 gap-2 mt-5">
            {paymentMethods.map((method) => (
              <button
                key={method.id}
                type="button"
                onClick={() => {
                  setPaymentMethod(method.id);
                  setErrors({});
                }}
                className={`px-3 py-2 rounded-md border text-sm transition cursor-pointer ${
                  paymentMethod === method.id
                    ? "bg-primary text-white border-primary"
                    : "border-gray-600 hover:border-primary/50"
                }`}
              >
                {method.label}
              </button>
            ))}
          </div>

          {booking.isPaid && (
            <div className="mt-4 p-3 rounded-md border bg-green-500/10 border-green-500/30 text-green-300">
              This booking is already paid.
            </div>
          )}

          <form onSubmit={handlePay} className="mt-6 space-y-4">
            {paymentMethod === "card" && (
              <>
                <div>
                  <label className="text-sm">Card Number</label>
                  <input
                    type="text"
                    maxLength={16}
                    value={form.cardNumber}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        cardNumber: e.target.value.replace(/\D/g, ""),
                      }))
                    }
                    placeholder="1234123412341234"
                    className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
                  />
                  {errors.cardNumber && (
                    <p className="text-red-400 text-sm mt-1">{errors.cardNumber}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      maxLength={5}
                      value={form.expiry}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, expiry: e.target.value }))
                      }
                      placeholder="12/30"
                      className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
                    />
                    {errors.expiry && (
                      <p className="text-red-400 text-sm mt-1">{errors.expiry}</p>
                    )}
                  </div>

                  <div>
                    <label className="text-sm">CVV</label>
                    <input
                      type="password"
                      maxLength={3}
                      value={form.cvv}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          cvv: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      placeholder="123"
                      className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
                    />
                    {errors.cvv && <p className="text-red-400 text-sm mt-1">{errors.cvv}</p>}
                  </div>
                </div>
              </>
            )}

            {paymentMethod === "upi" && (
              <div>
                <label className="text-sm">UPI ID</label>
                <input
                  type="text"
                  value={form.upiId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, upiId: e.target.value.toLowerCase() }))
                  }
                  placeholder="name@upi"
                  className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none"
                />
                {errors.upiId && <p className="text-red-400 text-sm mt-1">{errors.upiId}</p>}
              </div>
            )}

            {paymentMethod === "netbanking" && (
              <div>
                <label className="text-sm">Select Bank</label>
                <select
                  value={form.bankName}
                  onChange={(e) => setForm((prev) => ({ ...prev, bankName: e.target.value }))}
                  className="w-full mt-2 px-3 py-2 rounded-md border border-gray-600 outline-none bg-transparent"
                >
                  {bankOptions.map((bank) => (
                    <option className="bg-black text-white" key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
                {errors.bankName && (
                  <p className="text-red-400 text-sm mt-1">{errors.bankName}</p>
                )}
              </div>
            )}

            <button
              disabled={isDisabled}
              className="w-full bg-primary py-2 rounded-md font-medium cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Processing Payment...
                </span>
              ) : (
                `Pay ${currency}${booking.amount}`
              )}
            </button>
          </form>

          {result && (
            <div
              className={`mt-5 p-3 rounded-md border ${
                result.type === "success"
                  ? "bg-green-500/10 border-green-500/30 text-green-300"
                  : "bg-red-500/10 border-red-500/30 text-red-300"
              }`}
            >
              <p className="font-medium">{result.message}</p>
              <p className="text-sm mt-1">Transaction ID: {result.transactionId}</p>
            </div>
          )}

          <button
            onClick={() => navigate("/my-bookings")}
            className="mt-5 text-sm text-gray-300 underline cursor-pointer"
          >
            Back to My Bookings
          </button>
        </div>

        <div className="md:col-span-2 bg-primary/10 border border-primary/20 rounded-xl p-5 h-max">
          <h2 className="text-lg font-semibold">Booking Summary</h2>
          <p className="text-sm text-gray-400 mt-1">{booking.movieTitle}</p>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Seats</span>
              <span>{booking.seats.join(", ") || "-"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Tickets</span>
              <span>{seatsCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Sub Total</span>
              <span>
                {currency}
                {booking.amount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Internet Handling</span>
              <span>
                {currency}
                0
              </span>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-600/40 flex items-center justify-between font-semibold">
            <span>Total</span>
            <span>
              {currency}
              {booking.amount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DemoPayment;
