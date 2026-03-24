import axios from "axios";
import Movie from "../models/Movie.js";
import Show from "../models/Show.js";
import { inngest } from "../inngest/index.js";

const OMDB_BASE_URL = "https://www.omdbapi.com/";
const FALLBACK_POSTER =
  "data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22400%22%20height%3D%22600%22%20viewBox%3D%220%200%20400%20600%22%3E%3Crect%20width%3D%22400%22%20height%3D%22600%22%20fill%3D%22%231f2937%22/%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%20fill%3D%22%239ca3af%22%20font-family%3D%22Arial%2C%20sans-serif%22%20font-size%3D%2228%22%3ENo%20Image%3C/text%3E%3C/svg%3E";

const sanitizePosterUrl = (poster) => {
  if (!poster || poster === "N/A") return FALLBACK_POSTER;
  if (typeof poster !== "string") return FALLBACK_POSTER;

  const trimmedPoster = poster.trim();
  if (!trimmedPoster) return FALLBACK_POSTER;

  if (trimmedPoster.includes("@@") || trimmedPoster.includes("%40%40")) {
    return FALLBACK_POSTER;
  }

  try {
    const parsedUrl = new URL(trimmedPoster);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return FALLBACK_POSTER;
    }
    return trimmedPoster;
  } catch {
    return FALLBACK_POSTER;
  }
};

const resolveOmdbApiKey = () => {
  const rawValue = process.env.OMDB_API_KEY?.trim() || "";
  if (!rawValue) return "";

  if (rawValue.startsWith("http://") || rawValue.startsWith("https://")) {
    try {
      const url = new URL(rawValue);
      return url.searchParams.get("apikey") || "";
    } catch {
      return "";
    }
  }

  return rawValue;
};

const parseRuntime = (runtime) => {
  if (!runtime || runtime === "N/A") return 0;
  const parsedRuntime = parseInt(runtime, 10);
  return Number.isNaN(parsedRuntime) ? 0 : parsedRuntime;
};

const parseReleaseDate = (released) => {
  if (!released || released === "N/A") return "1970-01-01";
  const parsedDate = new Date(released);
  if (Number.isNaN(parsedDate.getTime())) return "1970-01-01";
  return parsedDate.toISOString().split("T")[0];
};

const parseVoteAverage = (imdbRating) => {
  const parsed = Number(imdbRating);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const parseVoteCount = (imdbVotes) => {
  if (!imdbVotes || imdbVotes === "N/A") return 0;
  const parsed = Number(imdbVotes.replace(/,/g, ""));
  return Number.isNaN(parsed) ? 0 : parsed;
};

const resolveTheaterList = (theaters, theater) => {
  if (Array.isArray(theaters)) {
    const normalized = theaters
      .map((name) => String(name || "").trim())
      .filter(Boolean);

    if (normalized.length > 0) {
      return [...new Set(normalized)];
    }
  }

  const stringSource = [theater, theaters]
    .find((value) => typeof value === "string" && value.trim()) || "";

  const parsed = stringSource
    .split(/[\n,]+/)
    .map((name) => name.trim())
    .filter(Boolean);

  if (parsed.length > 0) {
    return [...new Set(parsed)];
  }

  return ["Main Theater"];
};

const buildOmdbMovieForUI = (movie) => ({
  id: movie.imdbID,
  title: movie.Title,
  poster_path: sanitizePosterUrl(movie.Poster),
  release_date: movie.Year,
  vote_average: 0,
  vote_count: 0,
});

const buildStoredMovieForUI = (movie) => ({
  id: movie._id,
  title: movie.title,
  poster_path: sanitizePosterUrl(movie.poster_path),
  release_date: movie.release_date,
  vote_average: Number(movie.vote_average) || 0,
  vote_count: 0,
});

const fetchOmdbById = async (movieId) => {
  const omdbApiKey = resolveOmdbApiKey();

  const { data } = await axios.get(OMDB_BASE_URL, {
    params: {
      apikey: omdbApiKey,
      i: movieId,
      plot: "full",
    },
  });

  if (data.Response === "False") {
    throw new Error(data.Error || "Failed to fetch movie details from OMDb");
  }

  return data;
};

// API to get movies from OMDb API (used in admin add-show flow)
export const getNowPlayingMovies = async (req, res) => {
  try {
    const omdbApiKey = resolveOmdbApiKey();
    const searchQuery = (req.query?.search || "").trim();

    if (!omdbApiKey) {
      const storedMovies = await Movie.find({}).sort({ createdAt: -1 }).limit(30);

      const filteredStoredMovies = searchQuery
        ? storedMovies.filter((movie) =>
            movie.title.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : storedMovies;

      if (filteredStoredMovies.length > 0) {
        return res.status(200).json({
          success: true,
          movies: filteredStoredMovies.map(buildStoredMovieForUI),
          message: "Using saved movies because OMDB_API_KEY is missing",
        });
      }

      return res.status(200).json({
        success: true,
        movies: [],
        message: "OMDB_API_KEY is missing and no saved movies available",
      });
    }

    const searchTerms = searchQuery
      ? [searchQuery]
      : ["Avengers", "Batman", "Spider", "Mission", "Fast"];

    const responses = await Promise.allSettled(
      searchTerms.map((searchTerm) =>
        axios.get(OMDB_BASE_URL, {
          params: {
            apikey: omdbApiKey,
            s: searchTerm,
            type: "movie",
            page: 1,
          },
        })
      )
    );

    const hasInvalidKeyResponse = responses.some(
      (response) =>
        response.status === "fulfilled" &&
        response.value?.data?.Response === "False" &&
        /invalid api key/i.test(response.value?.data?.Error || "")
    );

    if (hasInvalidKeyResponse) {
      return res.status(400).json({
        success: false,
        message: "Invalid OMDb API key. Please update OMDB_API_KEY in server/.env",
      });
    }

    const mergedMovies = responses
      .filter((response) => response.status === "fulfilled")
      .map((response) => response.value.data?.Search || [])
      .flat();

    const uniqueMoviesMap = new Map();
    mergedMovies.forEach((movie) => {
      if (movie?.imdbID && !uniqueMoviesMap.has(movie.imdbID)) {
        uniqueMoviesMap.set(movie.imdbID, buildOmdbMovieForUI(movie));
      }
    });

    const movies = Array.from(uniqueMoviesMap.values()).slice(0, 30);

    if (movies.length === 0) {
      const storedMovies = await Movie.find({}).sort({ createdAt: -1 }).limit(30);

      if (storedMovies.length > 0) {
        return res.status(200).json({
          success: true,
          movies: storedMovies.map(buildStoredMovieForUI),
          message: "Using saved movies because OMDb returned no results",
        });
      }

      return res.status(200).json({
        success: true,
        movies: [],
        message: "No movies found from OMDb and no saved movies available",
      });
    }

    return res.status(200).json({ success: true, movies });
  } catch (error) {
    console.error(error);
    const storedMovies = await Movie.find({}).sort({ createdAt: -1 }).limit(30);

    if (storedMovies.length > 0) {
      return res.status(200).json({
        success: true,
        movies: storedMovies.map(buildStoredMovieForUI),
        message: "Using saved movies because OMDb request failed",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Server error",
    });
  }
};

// API to add a new show to the database
export const addShow = async (req, res) => {
  try {
    const {
      movieId,
      showsInput,
      showPrice,
      theater,
      theaters,
      posterUrl,
      movieTitle,
      movieDescription,
    } = req.body;
    const omdbApiKey = resolveOmdbApiKey();
    const theaterNames = resolveTheaterList(theaters, theater);
    const trimmedPosterUrl = typeof posterUrl === "string" ? posterUrl.trim() : "";
    const trimmedMovieTitle = typeof movieTitle === "string" ? movieTitle.trim() : "";
    const trimmedMovieDescription =
      typeof movieDescription === "string" ? movieDescription.trim() : "";
    const hasCustomPoster = Boolean(trimmedPosterUrl);
    const normalizedCustomPoster = hasCustomPoster
      ? sanitizePosterUrl(trimmedPosterUrl)
      : "";

    if (hasCustomPoster && normalizedCustomPoster === FALLBACK_POSTER) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid http/https poster URL",
      });
    }

    if (!Array.isArray(showsInput) || showsInput.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one show date and time",
      });
    }

    if (!showPrice || Number(showPrice) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid show price",
      });
    }

    let movie = await Movie.findById(movieId);

    if (movie) {
      let hasMovieUpdates = false;

      if (hasCustomPoster) {
        movie.poster_path = normalizedCustomPoster;
        movie.backdrop_path = normalizedCustomPoster;
        hasMovieUpdates = true;
      }

      if (trimmedMovieTitle) {
        movie.title = trimmedMovieTitle;
        hasMovieUpdates = true;
      }

      if (trimmedMovieDescription) {
        movie.overview = trimmedMovieDescription;
        hasMovieUpdates = true;
      }

      if (hasMovieUpdates) {
        await movie.save();
      }
    }

    if (!movie) {
      if (!omdbApiKey) {
        return res.status(400).json({
          success: false,
          message:
            "OMDB_API_KEY is missing. Configure it or select a movie that already exists in the database.",
        });
      }

      const movieApiData = await fetchOmdbById(movieId);

      const resolvedPosterUrl =
        normalizedCustomPoster || sanitizePosterUrl(movieApiData.Poster);

      const genres =
        movieApiData.Genre && movieApiData.Genre !== "N/A"
          ? movieApiData.Genre.split(",").map((genre) => ({ name: genre.trim() }))
          : [{ name: "Unknown" }];

      const casts =
        movieApiData.Actors && movieApiData.Actors !== "N/A"
          ? movieApiData.Actors.split(",").map((actor) => ({
              name: actor.trim(),
              profile_path: resolvedPosterUrl,
            }))
          : [];

      const movieDetails = {
        _id: movieId,
        title: trimmedMovieTitle || movieApiData.Title || "Untitled",
        overview: trimmedMovieDescription ||
          (movieApiData.Plot && movieApiData.Plot !== "N/A"
            ? movieApiData.Plot
            : "No overview available."),
        poster_path: resolvedPosterUrl,
        backdrop_path: resolvedPosterUrl,
        genres,
        casts,
        release_date: parseReleaseDate(movieApiData.Released),
        original_language:
          movieApiData.Language && movieApiData.Language !== "N/A"
            ? movieApiData.Language.split(",")[0].trim().toLowerCase()
            : "unknown",
        tagline: "",
        vote_average: parseVoteAverage(movieApiData.imdbRating),
        runtime: parseRuntime(movieApiData.Runtime),
      };

      //   Add movie to the database
      movie = await Movie.create(movieDetails);
    }

    const now = new Date();
    const showsToCreate = [];

    showsInput.forEach((show) => {
      const showDate = show?.date;
      const showTimes = Array.isArray(show?.time) ? show.time : [];

      showTimes.forEach((time) => {
        const dateTimeString = `${showDate}T${time}`;
        const parsedDateTime = new Date(dateTimeString);

        if (Number.isNaN(parsedDateTime.getTime())) return;
        if (parsedDateTime <= now) return;

        theaterNames.forEach((theaterName) => {
          showsToCreate.push({
            movie: movieId,
            theater: theaterName,
            showDateTime: parsedDateTime,
            showPrice: Number(showPrice),
            occupiedSeats: {},
          });
        });
      });
    });

    if (showsToCreate.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid future show times found. Please select upcoming date/time.",
      });
    }

    const createdShows = await Show.insertMany(showsToCreate);

    // Trigger Inngest event
    // await inngest.send({
    //   name: "app/show.added",
    //   data: { movieTitle: movie.title },
    // });

    return res.status(200).json({
      success: true,
      createdCount: createdShows.length,
      message: `${createdShows.length} show(s) added successfully.`,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// API to get all shows from the database
export const getShows = async (req, res) => {
  try {
    const shows = await Show.find({ showDateTime: { $gte: new Date() } })
      .populate("movie")
      .sort({ showDateTime: 1 });

    // filter unique shows
    const uniqueShows = new Set(shows.map((show) => show.movie));

    return res.status(200).json({ success: true, shows: Array.from(uniqueShows) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// API to get a single show from the database
export const getShow = async (req, res) => {
  try {
    const { movieId } = req.params;
    // get all upcoming shows for the movie
    const shows = await Show.find({
      movie: movieId,
      showDateTime: { $gte: new Date() },
    });

    const movie = await Movie.findById(movieId);
    const dateTime = {};

    shows.forEach((show) => {
      const date = show.showDateTime.toISOString().split("T")[0];
      if (!dateTime[date]) {
        dateTime[date] = [];
      }

      dateTime[date].push({
        time: show.showDateTime,
        showId: show._id,
        theater: show.theater || "Main Theater",
      });
    });

    return res.status(200).json({ success: true, movie, dateTime });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
