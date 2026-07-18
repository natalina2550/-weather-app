import { useState, useEffect } from "react";

const weatherCodes = {
  0: { desc: "Ясно", icon: "☀️" },
  1: { desc: "Преимущественно ясно", icon: "🌤️" },
  2: { desc: "Переменная облачность", icon: "⛅" },
  3: { desc: "Пасмурно", icon: "☁️" },
  45: { desc: "Туман", icon: "🌫️" },
  48: { desc: "Туман", icon: "🌫️" },
  51: { desc: "Морось", icon: "🌦️" },
  53: { desc: "Морось", icon: "🌦️" },
  55: { desc: "Морось", icon: "🌦️" },
  61: { desc: "Дождь", icon: "🌧️" },
  63: { desc: "Дождь", icon: "🌧️" },
  65: { desc: "Сильный дождь", icon: "🌧️" },
  71: { desc: "Снег", icon: "❄️" },
  73: { desc: "Снег", icon: "❄️" },
  75: { desc: "Сильный снег", icon: "❄️" },
  80: { desc: "Ливень", icon: "🌧️" },
  81: { desc: "Ливень", icon: "🌧️" },
  82: { desc: "Сильный ливень", icon: "🌧️" },
  95: { desc: "Гроза", icon: "⛈️" },
};

function getWeatherInfo(code) {
  return weatherCodes[code] || { desc: "Неизвестно", icon: "❓" };
}

function formatDay(dateStr, index) {
  if (index === 0) return "Сегодня";
  const date = new Date(dateStr);
  return date.toLocaleDateString("ru-RU", { weekday: "short" });
}

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isNight, setIsNight] = useState(false);
  const [history, setHistory] = useState(() => {
    const saved = localStorage.getItem("weatherHistory");
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem("weatherHistory", JSON.stringify(history));
  }, [history]);

  async function fetchWeatherForCity(cityName) {
    setLoading(true);
    setError("");

    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${cityName}&count=1&language=ru`;
      const geoResponse = await fetch(geoUrl);

      if (!geoResponse.ok) {
        throw new Error("network");
      }

      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        setError(`Город «${cityName}» не найден`);
        setWeather(null);
        setForecast([]);
        return;
      }

      const place = geoData.results[0];
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
      const weatherResponse = await fetch(weatherUrl);

      if (!weatherResponse.ok) {
        throw new Error("network");
      }

      const weatherData = await weatherResponse.json();

      setWeather({
        name: place.name,
        country: place.country,
        temperature: weatherData.current.temperature_2m,
        feelsLike: weatherData.current.apparent_temperature,
        humidity: weatherData.current.relative_humidity_2m,
        wind: weatherData.current.wind_speed_10m,
        pressure: weatherData.current.surface_pressure,
        weatherCode: weatherData.current.weather_code,
      });

      const days = weatherData.daily.time.map((date, i) => ({
        date,
        max: weatherData.daily.temperature_2m_max[i],
        min: weatherData.daily.temperature_2m_min[i],
        code: weatherData.daily.weather_code[i],
      }));
      setForecast(days);

      setHistory((prev) => {
        const withoutDuplicate = prev.filter(
          (h) => h.toLowerCase() !== place.name.toLowerCase(),
        );
        const updated = [place.name, ...withoutDuplicate];
        return updated.slice(0, 5);
      });
    } catch (err) {
      setError("Проблема с сетью. Проверьте подключение к интернету.");
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    const trimmedCity = city.trim();

    if (!trimmedCity) {
      setError("Введите название города");
      setWeather(null);
      setForecast([]);
      return;
    }

    fetchWeatherForCity(trimmedCity);
  }

  return (
    <div className="app">
      <div className="sky" onClick={() => setIsNight(!isNight)}>
        <div className={isNight ? "sun moon" : "sun"}>
          {isNight ? "🌙" : "☀️"}
        </div>
      </div>

      <h1 className="title">Погода</h1>

      <div className="search-row">
        <input
          className="search-input"
          type="text"
          placeholder="Введите город"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleSearch();
            }
          }}
        />
        <button className="search-btn" onClick={handleSearch}>
          Найти
        </button>
      </div>

      {history.length > 0 && (
        <div className="history">
          {history.map((h) => (
            <button
              key={h}
              className="history-btn"
              onClick={() => fetchWeatherForCity(h)}
            >
              {h}
            </button>
          ))}
        </div>
      )}

      {loading && <p className="status">Загрузка...</p>}
      {error && <p className="status error">{error}</p>}

      {!loading && !error && !weather && (
        <p className="status">Введите город, чтобы увидеть погоду</p>
      )}

      {weather && (
        <div className="weather-card">
          <div className="weather-icon">
            {getWeatherInfo(weather.weatherCode).icon}
          </div>
          <h2>
            {weather.name}, {weather.country}
          </h2>
          <p className="weather-desc">
            {getWeatherInfo(weather.weatherCode).desc}
          </p>
          <p className="temp">{Math.round(weather.temperature)}°C</p>
          <p className="feels-like">
            Ощущается как {Math.round(weather.feelsLike)}°C
          </p>

          <div className="metrics">
            <div className="metric">
              <span className="metric-label">Влажность</span>
              <span className="metric-value">{weather.humidity}%</span>
            </div>
            <div className="metric">
              <span className="metric-label">Ветер</span>
              <span className="metric-value">
                {Math.round(weather.wind)} км/ч
              </span>
            </div>
            <div className="metric">
              <span className="metric-label">Давление</span>
              <span className="metric-value">
                {Math.round(weather.pressure)} гПа
              </span>
            </div>
          </div>
        </div>
      )}

      {forecast.length > 0 && (
        <div className="forecast">
          {forecast.map((day, index) => (
            <div className="day-card" key={day.date}>
              <div className="day-name">{formatDay(day.date, index)}</div>
              <div className="day-icon">{getWeatherInfo(day.code).icon}</div>
              <div className="day-temps">
                <span className="day-max">{Math.round(day.max)}°</span>
                <span className="day-min">{Math.round(day.min)}°</span>
              </div>
              <div className="day-desc">{getWeatherInfo(day.code).desc}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;
