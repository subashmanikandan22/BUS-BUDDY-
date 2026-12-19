(function () {
  "use strict";

  const STORAGE_KEY = "busbuddy-transport-data-v1";
  const sampleData = {
    version: 1,
    stops: ["Central Bus Stand", "Market", "Railway Station", "College", "Tech Park", "Airport"],
    buses: [
      { id: "bus-1", name: "Bus 1", type: "City bus", capacity: 40 },
      { id: "bus-2", name: "Bus 2", type: "City bus", capacity: 40 },
      { id: "bus-3", name: "Bus 3", type: "Express", capacity: 32 },
      { id: "bus-4", name: "Bus 4", type: "City bus", capacity: 40 },
      { id: "bus-5", name: "Bus 5", type: "Shuttle", capacity: 24 },
      { id: "bus-6", name: "Bus 6", type: "Express", capacity: 32 },
      { id: "bus-7", name: "Bus 7", type: "City bus", capacity: 40 },
      { id: "bus-8", name: "Bus 8", type: "City bus", capacity: 40 }
    ],
    routes: [
      { id: "route-1", busId: "bus-1", from: "Central Bus Stand", to: "Market", minutes: 12, fare: 20 },
      { id: "route-2", busId: "bus-1", from: "Market", to: "College", minutes: 18, fare: 15 },
      { id: "route-3", busId: "bus-2", from: "Central Bus Stand", to: "Railway Station", minutes: 15, fare: 20 },
      { id: "route-4", busId: "bus-2", from: "Railway Station", to: "College", minutes: 20, fare: 15 },
      { id: "route-5", busId: "bus-3", from: "Market", to: "Tech Park", minutes: 14, fare: 25 },
      { id: "route-6", busId: "bus-4", from: "College", to: "Tech Park", minutes: 10, fare: 15 },
      { id: "route-7", busId: "bus-5", from: "Railway Station", to: "Market", minutes: 9, fare: 15 },
      { id: "route-8", busId: "bus-6", from: "Tech Park", to: "Airport", minutes: 28, fare: 35 },
      { id: "route-9", busId: "bus-7", from: "College", to: "Airport", minutes: 35, fare: 40 },
      { id: "route-10", busId: "bus-8", from: "Central Bus Stand", to: "College", minutes: 32, fare: 30 }
    ],
    savedJourneys: {}
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  let state = clone(sampleData);
  let loadWarning = "";

  function isValidData(value) {
    return value &&
      value.version === 1 &&
      Array.isArray(value.stops) &&
      Array.isArray(value.buses) &&
      Array.isArray(value.routes) &&
      value.savedJourneys &&
      typeof value.savedJourneys === "object";
  }

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (isValidData(parsed)) state = parsed;
      else loadWarning = "Stored transport data had an unexpected format. Sample data is shown.";
    }
  } catch (error) {
    loadWarning = "Saved transport data could not be read. Sample data is shown for this session.";
    console.warn(loadWarning, error);
  }

  window.BusBuddyData = {
    get() {
      return clone(state);
    },
    replace(nextState) {
      if (!isValidData(nextState)) {
        return { ok: false, error: "The transport data was not valid, so the change was not saved." };
      }
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
        state = clone(nextState);
        return { ok: true };
      } catch (error) {
        console.error("Could not save the transport data to this browser.", error);
        return { ok: false, error: "Could not save in this browser. Check storage permissions and try again." };
      }
    },
    newId(prefix) {
      return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    },
    getLoadWarning() {
      return loadWarning;
    },
    getSampleData() {
      return clone(sampleData);
    }
  };
})();
