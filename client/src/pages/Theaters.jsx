import BlurCircle from "../components/BlurCircle";

const Theaters = () => {
  return (
    <div className="relative my-40 px-6 md:px-16 lg:px-40 xl:px-44 min-h-[70vh] overflow-hidden">
      <BlurCircle top="100px" left="0" />
      <h1 className="text-3xl font-semibold">Theaters</h1>
      <p className="text-gray-400 mt-4 max-w-2xl">
        Theater listings are not available yet. Please check back soon.
      </p>
    </div>
  );
};

export default Theaters;
