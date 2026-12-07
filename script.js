const cities = {
  "san francisco": { temp: 18, feels: 17, condition: "Sunny", wind: "12 km/h", humidity: "64%", pressure: "1018 hPa" },
  "new york": { temp: 9, feels: 7, condition: "Cloudy", wind: "18 km/h", humidity: "71%", pressure: "1014 hPa" },
  "london": { temp: 12, feels: 10, condition: "Light rain", wind: "21 km/h", humidity: "82%", pressure: "1009 hPa" },
  "tokyo": { temp: 15, feels: 14, condition: "Clear", wind: "9 km/h", humidity: "58%", pressure: "1021 hPa" },
  "dubai": { temp: 29, feels: 31, condition: "Sunny", wind: "14 km/h", humidity: "43%", pressure: "1012 hPa" },
  "sydney": { temp: 24, feels: 23, condition: "Partly cloudy", wind: "16 km/h", humidity: "69%", pressure: "1016 hPa" }
};

const search = document.querySelector("#citySearch");
const unitToggle = document.querySelector("#unitToggle");
let isCelsius = true;

function renderCity(name) {
  const key = name.trim().toLowerCase();
  const data = cities[key];
  if (!data) return;
  document.querySelector("#cityName").textContent = name.trim().replace(/\b\w/g, c => c.toUpperCase());
  document.querySelector("#currentTemp").textContent = isCelsius ? data.temp : Math.round(data.temp * 9 / 5 + 32);
  document.querySelector("#feelsTemp").textContent = `${isCelsius ? data.feels : Math.round(data.feels * 9 / 5 + 32)}°`;
  document.querySelector("#condition").textContent = data.condition;
  document.querySelector("#wind").textContent = data.wind;
  document.querySelector("#humidity").textContent = data.humidity;
  document.querySelector("#pressure").textContent = data.pressure;
}

search.addEventListener("change", () => renderCity(search.value));
search.addEventListener("keydown", event => {
  if (event.key === "Enter") renderCity(search.value);
});

unitToggle.addEventListener("click", () => {
  isCelsius = !isCelsius;
  unitToggle.querySelectorAll("span").forEach(span => span.classList.remove("unit-active"));
  unitToggle.children[isCelsius ? 0 : 1].classList.add("unit-active");
  renderCity(document.querySelector("#cityName").textContent);
});

document.querySelector("#locateBtn").addEventListener("click", () => {
  const cityName = document.querySelector("#cityName");
  cityName.textContent = "San Francisco";
  search.value = "";
  renderCity("san francisco");
});
