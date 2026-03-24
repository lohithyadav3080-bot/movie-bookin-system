import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { assets } from "../assets/assets";
import Loading from "../components/Loading";
import { ArrowRightIcon, ClockIcon } from "lucide-react";
import isoTimeFormat from "../lib/isoTimeFormat";
import BlurCircle from "../components/BlurCircle";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const SeatLayout = () => {
  const groupRows = [
    ["A", "B"],
    ["C", "D"],
    ["E", "F"],
    ["G", "H"],
    ["I", "J"],
  ];

  const { id, date } = useParams();
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [selectedTheater, setSelectedTheater] = useState("");
  const [show, setShow] = useState(null);
  const [occupiedSeats, setOccupiedSeats] = useState([]);
  const latestShowIdRef = useRef("");

  const navigate = useNavigate();

  const { axios, getToken, user } = useAppContext();

  const getShow = async () => {
    try {
      const { data } = await axios.get(`/api/show/${id}`);
      if (data.success) {
        setShow(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleSeatClick = (seatId) => {
    if (!selectedTime) {
      return toast("Please select time first");
    }
    if (!selectedSeats.includes(seatId) && selectedSeats.length > 4) {
      return toast("You can only select 5 seats");
    }
    if (occupiedSeats.includes(seatId)) {
      return toast("This seat is already booked");
    }
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((seat) => seat !== seatId)
        : [...prev, seatId]
    );
  };

  const renderSeats = (row, count = 9) => (
    <div key={row} className="flex gap-2 mt-2">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {Array.from({ length: count }, (_, i) => {
          const seatId = `${row}${i + 1}`;
          return (
            <button
              key={seatId}
              onClick={() => handleSeatClick(seatId)}
              disabled={occupiedSeats.includes(seatId)}
              className={`h-8 w-8 rounded border border-primary/60 cursor-pointer ${
                selectedSeats.includes(seatId) && "bg-primary text-white"
              } ${occupiedSeats.includes(seatId) && "opacity-50 cursor-not-allowed"}`}
            >
              {seatId}
            </button>
          );
        })}
      </div>
    </div>
  );

  const getOccupiedSeats = async (showId) => {
    try {
      const { data } = await axios.get(`/api/booking/seats/${showId}`);
      if (data.success) {
        if (latestShowIdRef.current === showId) {
          setOccupiedSeats(data.occupiedSeats);
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const bookTickets = async () => {
    try {
      if (!user) return toast.error("Please login to proceed");

      if (!selectedTime || !selectedSeats.length)
        return toast.error("Please select a time and seats");

      const { data } = await axios.post(
        "/api/booking/create",
        { showId: selectedTime.showId, selectedSeats },
        { headers: { Authorization: `Bearer ${await getToken()}` } }
      );

      if (data.success) {
        navigate(data.paymentPath || `/payment/${data.bookingId}`);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to create booking");
    }
  };

  useEffect(() => {
    getShow();
  }, []);

  useEffect(() => {
    if (selectedTime?.showId) {
      latestShowIdRef.current = selectedTime.showId;
      getOccupiedSeats(selectedTime.showId);
    }
  }, [selectedTime]);

  const timingsForDate = show?.dateTime?.[date] || [];
  const theatersForDate = [...new Set(
    timingsForDate.map((item) => item.theater || "Main Theater")
  )];
  const filteredTimings = selectedTheater
    ? timingsForDate.filter(
        (item) => (item.theater || "Main Theater") === selectedTheater
      )
    : timingsForDate;

  useEffect(() => {
    if (!show?.dateTime?.[date]) {
      latestShowIdRef.current = "";
      setSelectedTheater("");
      return;
    }

    const firstTheater =
      show.dateTime[date][0]?.theater || "Main Theater";

    setSelectedTheater(firstTheater);
    latestShowIdRef.current = "";
    setSelectedTime(null);
    setSelectedSeats([]);
    setOccupiedSeats([]);
  }, [show, date]);

  return show ? (
    <div className="flex flex-col md:flex-row px-6 md:px-16 lg:px-40 py-30 md:pt-50">
      {/* Available Timings */}
      <div className="w-60 bg-primary/10 border border-primary/20 rounded-lg py-10 h-max md:sticky md:top-30">
        <p className="text-lg font-semibold px-6">Available Timings</p>
        {theatersForDate.length > 1 && (
          <div className="mt-4 px-4">
            <p className="text-xs text-gray-400 mb-2">Select Theater</p>
            <div className="flex flex-wrap gap-2">
              {theatersForDate.map((theater) => (
                <button
                  key={theater}
                  onClick={() => {
                    setSelectedTheater(theater);
                    latestShowIdRef.current = "";
                    setSelectedTime(null);
                    setSelectedSeats([]);
                    setOccupiedSeats([]);
                  }}
                  className={`text-xs px-3 py-1 rounded-full border transition cursor-pointer ${
                    selectedTheater === theater
                      ? "bg-primary text-white border-primary"
                      : "border-primary/40 text-gray-300 hover:bg-primary/20"
                  }`}
                >
                  {theater}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-5 space-y-1">
          {filteredTimings.map((item) => (
            <div
              key={item.showId}
              onClick={() => {
                latestShowIdRef.current = item.showId;
                setSelectedTime(item);
                setSelectedSeats([]);
                setOccupiedSeats([]);
              }}
              className={`px-6 py-2 rounded-r-md cursor-pointer transition ${
                selectedTime?.showId === item.showId
                  ? "bg-primary text-white"
                  : "hover:bg-primary/20"
              }`}
            >
              <div className="flex items-center gap-2">
                <ClockIcon className="w-4 h-4" />
                <p className="text-sm">{isoTimeFormat(item.time)}</p>
              </div>
              <p className="text-xs mt-1 text-gray-300">{item.theater || "Main Theater"}</p>
            </div>
          ))}
          {filteredTimings.length === 0 && (
            <p className="px-6 text-sm text-gray-400">No timings for selected theater.</p>
          )}
        </div>
      </div>

      {/* Seats Layout */}
      <div className="relative flex-1 flex flex-col items-center max-md:mt-16">
        <BlurCircle top="-100px" left="-100px" />
        <BlurCircle bottom="0" right="0" />
        <h1 className="text-2xl font-semibold mb-4">Select your seat</h1>
        {selectedTime?.theater && (
          <p className="text-sm text-gray-400 mb-3">Theater: {selectedTime.theater}</p>
        )}
        <img src={assets.screenImage} alt="screen" />
        <p className="text-gray-400 text-sm mb-6">SCREEN SIDE</p>
        <div className="flex flex-col items-center mt-10 text-xs text-gray-300">
          <div className="grid grid-cols-2 md:grid-cols-1 gap-8 md:gap-2 mb-6">
            {groupRows[0].map((row) => renderSeats(row))}
          </div>
          <div className="grid grid-cols-2 gap-11">
            {groupRows.slice(1).map((group, idx) => (
              <div key={idx}>{group.map((row) => renderSeats(row))}</div>
            ))}
          </div>
        </div>

        <button
          onClick={bookTickets}
          className="flex items-center gap-1 mt-20 px-10 py-3 text-sm bg-primary hover:bg-primary-dull transition rounded-full font-medium cursor-pointer active:scale-95"
        >
          Proceed to Checkout
          <ArrowRightIcon strokeWidth={3} className="w-4 h-4" />
        </button>
      </div>
    </div>
  ) : (
    <Loading />
  );
};

export default SeatLayout;
