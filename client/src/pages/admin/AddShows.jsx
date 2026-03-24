import { useEffect, useState } from "react";
import Loading from "../../components/Loading";
import Title from "../../components/admin/Title";
import { CheckIcon, DeleteIcon, StarIcon } from "lucide-react";
import { kConverter } from "../../lib/kConverter";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const AddShows = () => {
  const { axios, getToken, user, getImageUrl, handleImageError, fetchShows } =
    useAppContext();

  const currency = "₹";
  const [nowPlayingMovies, setNowPlayingMovies] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [dateTimeSelection, setDateTimeSelection] = useState({});
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [batchDatesInput, setBatchDatesInput] = useState("");
  const [batchTimesInput, setBatchTimesInput] = useState("");
  const [theatersInput, setTheatersInput] = useState("");
  const [posterUrlInput, setPosterUrlInput] = useState("");
  const [movieNameInput, setMovieNameInput] = useState("");
  const [movieDescriptionInput, setMovieDescriptionInput] = useState("");
  const [showPrice, setShowPrice] = useState("");
  const [addingShow, setAddingShow] = useState(false);
  const [isFetchingMovies, setIsFetchingMovies] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [movieSearch, setMovieSearch] = useState("");

  const todayDate = new Date().toISOString().split("T")[0];

  const fetchNowPlayingMovies = async (search = "") => {
    try {
      setIsFetchingMovies(true);
      setFetchError("");
      const { data } = await axios.get("/api/show/now-playing", {
        params: search.trim() ? { search: search.trim() } : {},
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setNowPlayingMovies(data.movies);
      } else {
        setFetchError(data.message || "No movies available");
      }
    } catch (error) {
      console.error("Error fetching movies:", error);
      setFetchError(
        error.response?.data?.message || "Unable to fetch movies right now"
      );
    } finally {
      setIsFetchingMovies(false);
    }
  };

  const handleMovieSearch = async () => {
    await fetchNowPlayingMovies(movieSearch);
  };

  const clearMovieSearch = async () => {
    setMovieSearch("");
    await fetchNowPlayingMovies("");
  };

  const handleDateTimeAdd = () => {
    if (!selectedDate || !selectedTime) {
      return toast.error("Please select both date and time");
    }

    const date = selectedDate;
    const time = selectedTime;
    if (!date || !time) return;

    setDateTimeSelection((prev) => {
      const times = prev[date] || [];
      if (!times.includes(time)) {
        setSuccessMessage("");
        return { ...prev, [date]: [...times, time] };
      }

      toast.error("This time is already added for selected date");
      return prev;
    });
  };

  const parseDateList = (value) => {
    return value
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item));
  };

  const normalizeTimeTo24Hour = (value) => {
    const input = String(value || "").trim();
    if (!input) return "";

    const hhmmMatch = input.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
    if (hhmmMatch) {
      const hour = hhmmMatch[1].padStart(2, "0");
      const minute = hhmmMatch[2];
      return `${hour}:${minute}`;
    }

    const amPmMatch = input.match(/^([1-9]|1[0-2]):([0-5]\d)\s*(AM|PM)$/i);
    if (!amPmMatch) return "";

    let hour = Number(amPmMatch[1]);
    const minute = amPmMatch[2];
    const meridiem = amPmMatch[3].toUpperCase();

    if (meridiem === "AM") {
      if (hour === 12) hour = 0;
    } else if (hour !== 12) {
      hour += 12;
    }

    return `${String(hour).padStart(2, "0")}:${minute}`;
  };

  const formatTime12Hour = (time24) => {
    const [hourStr, minute] = String(time24 || "").split(":");
    const hour = Number(hourStr);

    if (Number.isNaN(hour) || !minute) return time24;

    const period = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minute} ${period}`;
  };

  const parseTimeList = (value) => {
    return [...new Set(
      value
        .split(/[\n,]+/)
        .map((item) => normalizeTimeTo24Hour(item))
        .filter(Boolean)
    )];
  };

  const parseTheaterList = (value) => {
    return [...new Set(
      value
        .split(/[\n,]+/)
        .map((item) => item.trim())
        .filter(Boolean)
    )];
  };

  const handleBatchAddSlots = () => {
    const dates = parseDateList(batchDatesInput);
    const times = parseTimeList(batchTimesInput);

    if (dates.length === 0) {
      return toast.error("Please enter valid dates (YYYY-MM-DD)");
    }

    if (times.length === 0) {
      return toast.error("Please enter valid times (HH:MM or HH:MM AM/PM)");
    }

    let addedCount = 0;

    setDateTimeSelection((prev) => {
      const next = { ...prev };

      dates.forEach((date) => {
        const existingTimes = next[date] || [];
        const mergedTimes = [...existingTimes];

        times.forEach((time) => {
          if (!mergedTimes.includes(time)) {
            mergedTimes.push(time);
            addedCount += 1;
          }
        });

        if (mergedTimes.length > 0) {
          next[date] = mergedTimes;
        }
      });

      return next;
    });

    setSuccessMessage("");

    if (addedCount === 0) {
      toast.error("All entered slots are already added");
      return;
    }

    toast.success(`${addedCount} slots added successfully`);
  };

  const handleRemoveTime = (date, time) => {
    setDateTimeSelection((prev) => {
      const filteredTimes = prev[date].filter((t) => t !== time);
      if (filteredTimes.length === 0) {
        const { [date]: _, ...rest } = prev;
        return rest;
      }

      return {
        ...prev,
        [date]: filteredTimes,
      };
    });
  };

  const handleSubmit = async () => {
    setSuccessMessage("");

    if (!selectedMovie) {
      return toast.error("Please select a movie");
    }

    if (Object.keys(dateTimeSelection).length === 0) {
      return toast.error("Please add at least one show time");
    }

    if (!showPrice || Number(showPrice) <= 0) {
      return toast.error("Please enter a valid show price");
    }

    try {
      setAddingShow(true);

      const showsInput = Object.entries(dateTimeSelection).map(
        ([date, time]) => ({ date, time })
      );

      const theaters = parseTheaterList(theatersInput);

      const payload = {
        movieId: selectedMovie,
        showsInput,
        showPrice: Number(showPrice),
        theaters,
        posterUrl: posterUrlInput.trim(),
        movieTitle: movieNameInput.trim(),
        movieDescription: movieDescriptionInput.trim(),
      };

      const { data } = await axios.post("/api/show/add", payload, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        const message = data.message || "Show added successfully.";

        await fetchShows();
        toast.success(message);
        setSuccessMessage(message);
        setSelectedMovie(null);
        setDateTimeSelection({});
        setSelectedDate("");
        setSelectedTime("");
        setBatchDatesInput("");
        setBatchTimesInput("");
        setTheatersInput("");
        setPosterUrlInput("");
        setMovieNameInput("");
        setMovieDescriptionInput("");
        setShowPrice("");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error("Submission error:", error);
      toast.error(error.response?.data?.message || "An error occurred. Please try again.");
    } finally {
      setAddingShow(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNowPlayingMovies();
    }
  }, [user]);

  return isFetchingMovies ? (
    <Loading />
  ) : (
    <>
      <Title text1="Add" text2="Shows" />
      <p className="mt-10 text-lg font-medium">Now Playing Movies</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 max-w-2xl">
        <input
          type="text"
          value={movieSearch}
          onChange={(e) => setMovieSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleMovieSearch();
            }
          }}
          placeholder="Search any movie from OMDb (e.g. Interstellar)"
          className="flex-1 min-w-[240px] border border-gray-600 rounded-md px-3 py-2 outline-none"
        />
        <button
          onClick={handleMovieSearch}
          className="bg-primary text-white px-4 py-2 text-sm rounded-md hover:bg-primary/90 cursor-pointer"
        >
          Search
        </button>
        {movieSearch.trim() && (
          <button
            onClick={clearMovieSearch}
            className="border border-gray-600 px-4 py-2 text-sm rounded-md hover:border-gray-500 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      {fetchError && (
        <p className="mt-2 text-sm text-red-400">{fetchError}</p>
      )}
      <div className="overflow-x-auto pb-4">
        <div className="group flex flex-wrap gap-4 mt-4 w-max">
          {nowPlayingMovies.map((movie) => (
            <div
              key={movie.id}
              className={`relative max-w-40 cursor-pointer group-hover:not-hover:opacity-40 hover:-translate-y-1 transition duration-300`}
              onClick={() => setSelectedMovie(movie.id)}
            >
              <div className="relative rounded-lg overflow-hidden">
                <img
                  src={getImageUrl(movie.poster_path)}
                  onError={handleImageError}
                  alt="movie_poster"
                  className="w-full object-cover brightness-90"
                />
                <div className="text-sm flex items-center justify-between p-2 bg-black/70 w-full absolute bottom-0 left-0">
                  <p className="flex items-center gap-1 text-gray-400">
                    <StarIcon className="w-4 h-4 text-primary fill-primary" />
                    {movie.vote_average.toFixed(1)}
                  </p>
                  <p className="text-gray-300">
                    {kConverter(movie.vote_count)} Votes
                  </p>
                </div>
              </div>
              {selectedMovie === movie.id && (
                <div className="absolute top-2 right-2 flex items-center justify-center bg-primary h-6 w-6 rounded">
                  <CheckIcon className="w-4 h-4 text-white" strokeWidth={2.5} />
                </div>
              )}
              <p className="font-medium truncate">{movie.title}</p>
              <p className="text-gray-400 text-sm">{movie.release_date}</p>
            </div>
          ))}
        </div>
      </div>

      {nowPlayingMovies.length === 0 && !fetchError && (
        <p className="text-sm text-gray-400 mt-2">No movies available right now.</p>
      )}

      {/* Show Price Input */}
      <div className="mt-8 flex flex-wrap gap-4 items-end">
        <label className="block text-sm font-medium mb-2">Show Price</label>
        <div className="inline-flex items-center gap-2 border border-gray-600 px-3 py-2 rounded-md">
          <p className="text-gray-400 text-sm">{currency}</p>
          <input
            min={0}
            type="number"
            value={showPrice}
            onChange={(e) => setShowPrice(e.target.value)}
            placeholder="Enter show price"
            className="outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Theater Name(s) (Optional)</label>
          <input
            type="text"
            value={theatersInput}
            onChange={(e) => setTheatersInput(e.target.value)}
            placeholder="e.g. PVR Screen 1, INOX Audi 2"
            className="outline-none rounded-md border border-gray-600 px-3 py-2 min-w-[220px]"
          />
          <p className="text-xs text-gray-400 mt-1">Leave empty to use Main Theater</p>
        </div>

        <div className="min-w-[260px]">
          <label className="block text-sm font-medium mb-2">Movie Poster URL (Optional)</label>
          <input
            type="text"
            value={posterUrlInput}
            onChange={(e) => setPosterUrlInput(e.target.value)}
            placeholder="https://example.com/poster.jpg"
            className="outline-none rounded-md border border-gray-600 px-3 py-2 w-full"
          />
          <p className="text-xs text-gray-400 mt-1">Use when selected movie has no image</p>
        </div>
      </div>

      <div className="mt-4 grid sm:grid-cols-2 gap-4 max-w-4xl">
        <div>
          <label className="block text-sm font-medium mb-2">Movie Name (Optional)</label>
          <input
            type="text"
            value={movieNameInput}
            onChange={(e) => setMovieNameInput(e.target.value)}
            placeholder="Enter custom movie name"
            className="outline-none rounded-md border border-gray-600 px-3 py-2 w-full"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">Movie Description (Optional)</label>
          <input
            type="text"
            value={movieDescriptionInput}
            onChange={(e) => setMovieDescriptionInput(e.target.value)}
            placeholder="Enter movie description"
            className="outline-none rounded-md border border-gray-600 px-3 py-2 w-full"
          />
        </div>
      </div>

      {/* Date & Time Selection */}
      <div className="mt-6">
        <label className="block text-sm font-medium mb-2">
          Select Date and Time (Add Multiple)
        </label>
        <div className="flex flex-wrap items-center gap-3 border border-gray-600 p-3 rounded-lg max-w-2xl">
          <input
            type="date"
            min={todayDate}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="outline-none rounded-md border border-gray-700 px-2 py-1"
          />
          <input
            type="time"
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="outline-none rounded-md border border-gray-700 px-2 py-1"
          />
          {selectedTime && (
            <p className="text-xs text-gray-400">{formatTime12Hour(selectedTime)}</p>
          )}
          <button
            onClick={handleDateTimeAdd}
            className="bg-primary/80 text-white px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer"
          >
            Add Slot
          </button>
        </div>
      </div>

      <div className="mt-4 border border-gray-600 rounded-lg p-3 max-w-2xl">
        <p className="text-sm font-medium mb-2">Quick Bulk Add (Multiple Dates & Times)</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={batchDatesInput}
            onChange={(e) => setBatchDatesInput(e.target.value)}
            placeholder="Dates: 2026-03-28, 2026-03-29"
            className="outline-none rounded-md border border-gray-700 px-2 py-2"
          />
          <input
            type="text"
            value={batchTimesInput}
            onChange={(e) => setBatchTimesInput(e.target.value)}
            placeholder="Times: 10:00 AM, 1:30 PM, 18:45"
            className="outline-none rounded-md border border-gray-700 px-2 py-2"
          />
        </div>
        <button
          onClick={handleBatchAddSlots}
          className="mt-3 bg-primary/80 text-white px-3 py-2 text-sm rounded-lg hover:bg-primary cursor-pointer"
        >
          Add All Slots
        </button>
      </div>

      {/* Display Selected Times */}
      {Object.keys(dateTimeSelection).length > 0 && (
        <div className="mt-6">
          <h2 className="mb-2">Selected Date-Time</h2>
          <ul className="space-y-3">
            {Object.entries(dateTimeSelection).map(([date, times]) => (
              <li key={date}>
                <div className="font-medium">{date}</div>
                <div className="flex flex-wrap gap-2 mt-1 text-sm">
                  {times.map((time) => (
                    <div
                      key={time}
                      className="border border-primary px-2 py-1 flex items-center rounded"
                    >
                      <span>{formatTime12Hour(time)}</span>
                      <DeleteIcon
                        onClick={() => handleRemoveTime(date, time)}
                        width={15}
                        className="ml-2 text-red-500 hover:text-red-700 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={handleSubmit}
        disabled={addingShow}
        className="bg-primary text-white px-8 py-2 mt-6 rounded hover:bg-primary/90 transition-all cursor-pointer"
      >
        Add Show
      </button>

      {successMessage && (
        <p className="mt-3 text-sm text-green-400">{successMessage}</p>
      )}
    </>
  );
};

export default AddShows;
