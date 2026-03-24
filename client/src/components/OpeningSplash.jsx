import favicon from "../assets/favicon.svg";

const OpeningSplash = () => {
  return (
    <div className="opening-splash" role="status" aria-label="QuickShow loading animation">
      <div className="opening-splash__content">
        <div className="opening-splash__logo-wrap">
          <img src={favicon} alt="QuickShow" className="opening-splash__logo" />
        </div>
        <h1 className="opening-splash__title">QuickShow</h1>
      </div>
    </div>
  );
};

export default OpeningSplash;
