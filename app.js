// Latvia cities sample (you can expand)
const latviaCities = [
  { name: 'Rīga', lat: 56.9496, lon: 24.1052 },
  { name: 'Daugavpils', lat: 55.8715, lon: 26.5360 },
  { name: 'Liepāja', lat: 56.5047, lon: 21.0111 },
  { name: 'Jelgava', lat: 56.6529, lon: 23.7123 },
  { name: 'Jūrmala', lat: 56.9680, lon: 23.7700 },
  { name: 'Ventspils', lat: 57.3896, lon: 21.5673 },
];

// Sample volunteer opportunities with coordinates near cities
const volunteerData = [
  {
    id: 1,
    interest: 'environment',
    name: 'Dabas Draugi',
    description: 'Help protect Latvia’s forests and wildlife.',
    link: 'https://dabasdraugi.lv/',
    lat: 56.9496,
    lon: 24.1052,
    city: 'Rīga',
  },
  {
    id: 2,
    interest: 'education',
    name: 'Jaunatnes Brīvprātīgais Dienests',
    description: 'Support youth education and activities.',
    link: 'https://www.jbd.lv/',
    lat: 56.6529,
    lon: 23.7123,
    city: 'Jelgava',
  },
  {
    id: 3,
    interest: 'elderly',
    name: 'Senioru Palīdzības Projekts',
    description: 'Assist elderly people with daily tasks and companionship.',
    link: '#',
    lat: 55.8715,
    lon: 26.5360,
    city: 'Daugavpils',
  },
  {
    id: 4,
    interest: 'animals',
    name: 'Dzīvnieku Patversme “Ulubele”',
    description: 'Care for homeless animals.',
    link: 'https://ulubele.org/',
    lat: 56.5047,
    lon: 21.0111,
    city: 'Liepāja',
  },
  {
    id: 5,
    interest: 'environment',
    name: 'Zaļā Brīvība',
    description: 'Participate in environmental cleanups and awareness campaigns.',
    link: '#',
    lat: 57.3896,
    lon: 21.5673,
    city: 'Ventspils',
  },
];

// Global variables
let map, markers = [], userLocation = null;
const resultsEl = document.getElementById('opportunityList');
const cityInput = document.getElementById('cityInput');
const interestSelect = document.getElementById('interestSelect');
const searchBtn = document.getElementById('searchBtn');
const locateBtn = document.getElementById('locateBtn');
const modal = document.getElementById('modal');
const modalTitle = document.getElementById('modalTitle');
const modalDescription = document.getElementById('modalDescription');
const modalLink = document.getElementById('modalLink');
const modalClose = document.getElementById('modalClose');
const favoriteBtn = document.getElementById('favoriteBtn');
const favoritesList = document.getElementById('favoritesList');

// Initialize Leaflet map centered on Latvia
function initMap() {
  map = L.map('map').setView([56.95, 24.1], 7);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution:
      '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
}

// Calculate distance between two lat/lon points (km)
function getDistance(lat1, lon1, lat2, lon2) {
  function toRad(x) {
    return (x * Math.PI) / 180;
  }
  const R = 6371; // km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Clear all markers from the map
function clearMarkers() {
  markers.forEach((marker) => map.removeLayer(marker));
  markers = [];
}

// Render volunteer opportunities on map and list
function renderResults(filteredData) {
  clearMarkers();
  resultsEl.innerHTML = '';

  if (filteredData.length === 0) {
    resultsEl.innerHTML = '<p>No opportunities found.</p>';
    return;
  }

  filteredData.forEach((opp) => {
    // Create marker on map
    const marker = L.marker([opp.lat, opp.lon])
      .addTo(map)
      .bindPopup(`<strong>${opp.name}</strong><br>${opp.city}`);

    marker.on('click', () => openModal(opp));
    markers.push(marker);

    // Create list item
    const div = document.createElement('div');
    div.classList.add('opportunity-item');
    div.tabIndex = 0;
    div.setAttribute('role', 'button');
    div.setAttribute('aria-pressed', 'false');

    let distanceStr = '';
    if (userLocation) {
      const dist = getDistance(userLocation.lat, userLocation.lon, opp.lat, opp.lon);
      distanceStr = `<div class="opportunity-distance">${dist.toFixed(1)} km away</div>`;
    }

    div.innerHTML = `
      <h3>${opp.name}</h3>
      <small>${opp.city} | Interest: ${opp.interest}</small>
      ${distanceStr}
    `;

    div.addEventListener('click', () => openModal(opp));
    div.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') openModal(opp);
    });

    resultsEl.appendChild(div);
  });
}

// Open modal with details
function openModal(opp) {
  modalTitle.textContent = opp.name;
  modalDescription.textContent = opp.description;
  modalLink.href = opp.link;
  favoriteBtn.dataset.id = opp.id;
  updateFavoriteButton(opp.id);
  modal.classList.remove('hidden');
  modal.focus();
}

// Close modal
modalClose.addEventListener('click', () => {
  modal.classList.add('hidden');
});

// Click outside modal closes it
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    modal.classList.add('hidden');
  }
});

// Handle favorite toggle
favoriteBtn.addEventListener('click', () => {
  const id = Number(favoriteBtn.dataset.id);
  toggleFavorite(id);
});

// Manage favorites in localStorage
function getFavorites() {
  return JSON.parse(localStorage.getItem('favorites')) || [];
}

function saveFavorites(favorites) {
  localStorage.setItem('favorites', JSON.stringify(favorites));
}

function toggleFavorite(id) {
  let favorites = getFavorites();
  if (favorites.includes(id)) {
    favorites = favorites.filter((favId) => favId !== id);
  } else {
    favorites.push(id);
  }
  saveFavorites(favorites);
  updateFavoriteButton(id);
  renderFavorites();
}

function updateFavoriteButton(id) {
  const favorites = getFavorites();
  if (favorites.includes(id)) {
    favoriteBtn.textContent = 'Remove from Favorites';
    favoriteBtn.style.backgroundColor = '#cc4444';
  } else {
    favoriteBtn.textContent = 'Add to Favorites';
    favoriteBtn.style.backgroundColor = '#007a5a';
  }
}

// Render favorites list
function renderFavorites() {
  const favorites = getFavorites();
  if (favorites.length === 0) {
    favoritesList.textContent = 'No favorites yet.';
    return;
  }

  favoritesList.innerHTML = '';

  favorites.forEach((id) => {
    const opp = volunteerData.find((v) => v.id === id);
    if (!opp) return;

    const div = document.createElement('div');
    div.classList.add('opportunity-item');
    div.tabIndex = 0;
    div.setAttribute('role', 'button');
    div.setAttribute('aria-pressed', 'false');
    div.innerHTML = `
      <h3>${opp.name}</h3>
      <small>${opp.city} | Interest: ${opp.interest}</small>
    `;

    div.addEventListener('click', () => openModal(opp));
    div.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') openModal(opp);
    });

    favoritesList.appendChild(div);
  });
}

// Filter data by city and interest, sort by distance if possible
function filterData() {
  const cityQuery = cityInput.value.trim().toLowerCase();
  const interestQuery = interestSelect.value;

  // Find city coords if typed city matches latviaCities
  const matchedCity = latviaCities.find(
    (c) => c.name.toLowerCase() === cityQuery
  );

  let filtered = volunteerData;

  if (cityQuery && matchedCity) {
    filtered = filtered.filter(
      (opp) => opp.city.toLowerCase() === matchedCity.name.toLowerCase()
    );
  }

  if (interestQuery) {
    filtered = filtered.filter((opp) => opp.interest === interestQuery);
  }

  if (userLocation) {
    filtered.sort((a, b) => {
      const distA = getDistance(userLocation.lat, userLocation.lon, a.lat, a.lon);
      const distB = getDistance(userLocation.lat, userLocation.lon, b.lat, b.lon);
      return distA - distB;
    });
  }

  return filtered;
}

// Center map on city or user location or Latvia default
function centerMap() {
  const cityQuery = cityInput.value.trim().toLowerCase();
  const matchedCity = latviaCities.find(
    (c) => c.name.toLowerCase() === cityQuery
  );

  if (matchedCity) {
    map.setView([matchedCity.lat, matchedCity.lon], 11);
  } else if (userLocation) {
    map.setView([userLocation.lat, userLocation.lon], 11);
  } else {
    map.setView([56.95, 24.1], 7);
  }
}

// Search button click handler
searchBtn.addEventListener('click', () => {
  centerMap();
  const filtered = filterData();
  renderResults(filtered);
});

// Geolocation button click handler
locateBtn.addEventListener('click', () => {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }
  locateBtn.textContent = 'Locating...';
  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation = {
        lat: position.coords.latitude,
        lon: position.coords.longitude,
      };
      centerMap();
      const filtered = filterData();
      renderResults(filtered);
      locateBtn.textContent = '📍 Use My Location';
    },
    () => {
      alert('Unable to retrieve your location.');
      locateBtn.textContent = '📍 Use My Location';
    }
  );
});

// Populate city datalist
function populateCityDatalist() {
  const datalist = document.getElementById('latviaCities');
  latviaCities.forEach((city) => {
    const option = document.createElement('option');
    option.value = city.name;
    datalist.appendChild(option);
  });
}

// Initialization
function init() {
  initMap();
  populateCityDatalist();
  renderFavorites();
  // Show all opportunities by default
  renderResults(volunteerData);
}

init();
