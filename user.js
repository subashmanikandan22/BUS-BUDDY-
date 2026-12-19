(function () {
  "use strict";

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const state = { origin: "Central Bus Stand", destination: "College", results: null };
  const icon = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="10" r="3"/><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4M4 7h16M8 21l-4-4 4-4m12 4H4"/></svg>'
  };

  function getSaved(data, profile) {
    return data.savedJourneys[profile.email] || [];
  }

  function stopOptions(stops, selected) {
    return stops.map((stop) => `<option value="${escapeHtml(stop)}"${stop === selected ? " selected" : ""}>${escapeHtml(stop)}</option>`).join("");
  }

  function findRoutes(from, to, data) {
    const results = [];
    function walk(currentStop, legs, visited) {
      if (currentStop === to) {
        results.push(legs);
        return;
      }
      if (legs.length >= 6) return;
      data.routes.filter((route) => route.from === currentStop && !visited.has(route.to)).forEach((route) => {
        const nextVisited = new Set(visited);
        nextVisited.add(route.to);
        walk(route.to, [...legs, route], nextVisited);
      });
    }
    walk(from, [], new Set([from]));

    return results.map((legs) => {
      const transfers = legs.reduce((count, leg, index) =>
        count + (index > 0 && legs[index - 1].busId !== leg.busId ? 1 : 0), 0);
      return {
        legs,
        transfers,
        minutes: legs.reduce((total, leg) => total + Number(leg.minutes), 0),
        fare: legs.reduce((total, leg) => total + Number(leg.fare || 0), 0)
      };
    }).sort((a, b) => a.transfers - b.transfers || a.minutes - b.minutes || a.legs.length - b.legs.length);
  }

  function busName(data, id) {
    const bus = data.buses.find((item) => item.id === id);
    return bus ? bus.name : "Service removed";
  }

  function routeCard(route, index, profile, data) {
    const origin = route.legs[0].from;
    const destination = route.legs[route.legs.length - 1].to;
    const saved = getSaved(data, profile).some((item) => item.from === origin && item.to === destination && item.minutes === route.minutes && item.legs.length === route.legs.length);
    const stops = route.legs.map((leg, legIndex) =>
      `${legIndex ? '<span class="route-connector">' : '<span>'}${escapeHtml(leg.from)}</span>`
    ).join("") + `<span class="route-connector destination">${escapeHtml(destination)}</span>`;
    const legs = route.legs.map((leg, legIndex) => `
      <div class="journey-step"><span class="step-index">0${legIndex + 1}</span><span class="step-copy"><strong>${escapeHtml(busName(data, leg.busId))}</strong><small>${escapeHtml(leg.from)} &rarr; ${escapeHtml(leg.to)}</small></span><span class="step-time">${Number(leg.minutes)} min</span></div>
    `).join("");
    return `
      <article class="journey-card ${index === 0 ? "recommended" : ""}" data-result-index="${index}">
        <div class="journey-number">0${index + 1}</div>
        <div class="journey-content">
          <div class="journey-card-title"><strong>${index === 0 ? "Easiest journey" : "Alternative journey"}</strong>${index === 0 ? '<span class="best-badge">BEST MATCH</span>' : ""}</div>
          <div class="journey-stops">${stops}</div>
          <div class="journey-meta"><span>${icon.clock}${route.minutes} min</span><span>${icon.swap}${route.transfers} ${route.transfers === 1 ? "change" : "changes"}</span><span>${icon.pin}${route.legs.length} legs</span>${route.fare ? `<span>Est. fare ${escapeHtml(route.fare)}</span>` : ""}</div>
          <div class="journey-steps" hidden>${legs}</div>
        </div>
        <div class="journey-actions">
          <button class="round-action save-action" type="button" data-user-action="save-journey" aria-pressed="${saved}" aria-label="${saved ? "Remove saved journey" : "Save journey"}">${icon.bookmark}</button>
          <button class="round-action expand-action" type="button" data-user-action="expand-journey" aria-expanded="false" aria-label="Show journey steps">${icon.arrow}</button>
        </div>
      </article>`;
  }

  function overview(data, profile) {
    const savedCount = getSaved(data, profile).length;
    return `
      <section class="view overview-view">
        <article class="welcome-card">
          <div class="welcome-copy">
            <span class="eyebrow"><i></i> YOUR CITY. YOUR WAY.</span>
            <h2>Make room for<br><em>the places ahead.</em></h2>
            <p>Pick your stops. We’ll find connected buses and lay out every step, so your next journey feels simple.</p>
            <button class="primary-button" type="button" data-view="user-plan">Plan a journey ${icon.arrow}</button>
          </div>
          <div class="welcome-map" aria-label="Route illustration from Central Bus Stand via Market to College">
            <div class="map-label">SAMPLE JOURNEY <span>01</span></div>
            <svg viewBox="0 0 390 250" aria-hidden="true"><path class="map-line" d="M45 195 C110 190 96 128 175 126 S272 65 344 52"/><circle class="map-point" cx="45" cy="195" r="5"/><circle class="map-point" cx="175" cy="126" r="5"/><circle class="map-point" cx="344" cy="52" r="5"/></svg>
            <span class="map-stop map-start"><small>START</small><strong>Central Bus Stand</strong></span>
            <span class="map-stop map-mid"><small>ON THE WAY</small><strong>Market</strong></span>
            <span class="map-stop map-end"><small>DESTINATION</small><strong>College</strong></span>
            <div class="map-foot"><span>${icon.clock} 30 MIN EST.</span><span>DIRECT SERVICE</span></div>
          </div>
        </article>
        <div class="user-summary-grid">
          <article class="summary-card"><span class="card-eyebrow">YOUR SAVED TRIPS</span><strong class="summary-number">${String(savedCount).padStart(2, "0")}</strong><p>Useful journeys, ready when you are.</p><button class="text-action" type="button" data-view="user-trips">View saved trips ${icon.arrow}</button></article>
          <article class="summary-card"><span class="card-eyebrow">SAMPLE NETWORK</span><strong class="summary-number">${String(data.stops.length).padStart(2, "0")} <small>stops</small></strong><p>Route connections are illustrative and not live service information.</p><span class="summary-foot">${String(data.routes.length).padStart(2, "0")} SAMPLE CONNECTIONS</span></article>
          <article class="summary-card reassurance-card"><span class="reassurance-icon">✓</span><span class="card-eyebrow">A LITTLE MORE CONFIDENCE</span><h3>Know what comes next.</h3><p>See each bus, boarding stop, exit stop, and estimated leg time before you go.</p></article>
        </div>
      </section>`;
  }

  function planner(data, profile) {
    const options = data.stops.length ? data.stops : [];
    const resultMarkup = state.results === null
      ? `<div class="empty-state">Choose two stops to compare the available sample journeys.</div>`
      : state.results.length
        ? state.results.slice(0, 3).map((route, index) => routeCard(route, index, profile, data)).join("")
        : `<div class="empty-state">No connected sample route for these stops. Try another pair.</div>`;
    return `
      <section class="view planner-view">
        <div class="view-heading"><div><span class="eyebrow">JOURNEY PLANNER</span><h2>Where would you like to go?</h2></div><p>One search. Clear options for the road ahead.</p></div>
        <form class="journey-form surface-card" id="journey-form">
          <label class="select-field"><span>STARTING STOP</span><span class="select-control">${icon.pin}<select name="origin" required>${stopOptions(options, state.origin)}</select></span></label>
          <button class="swap-button" type="button" data-user-action="swap-stops" aria-label="Swap stops">${icon.swap}</button>
          <label class="select-field"><span>DESTINATION</span><span class="select-control">${icon.pin}<select name="destination" required>${stopOptions(options, state.destination)}</select></span></label>
          <label class="select-field time-field"><span>WHEN</span><span class="select-control">${icon.clock}<select name="time"><option>Leaving now</option><option>Morning commute</option><option>Evening commute</option></select></span></label>
          <button class="primary-button search-button" type="submit">Find journeys ${icon.arrow}</button>
        </form>
        <div class="results-heading"><span>YOUR ROUTE OPTIONS</span><strong>${state.results === null ? "CHOOSE YOUR STOPS" : `${state.results.length} OPTION${state.results.length === 1 ? "" : "S"} / BEST MATCH FIRST`}</strong></div>
        <div class="journey-results" id="journey-results" aria-live="polite">${resultMarkup}</div>
        <p class="prototype-note">Estimated sample data only · No live arrivals, traffic, fares, or official schedules.</p>
      </section>`;
  }

  function trips(data, profile) {
    const saved = getSaved(data, profile);
    const list = saved.length ? saved.map((item, index) => `
      <article class="saved-trip"><span class="saved-icon">${icon.bookmark}</span><span class="saved-trip-copy"><strong>${escapeHtml(item.from)} <span>&rarr;</span> ${escapeHtml(item.to)}</strong><small>${item.minutes} min est. &middot; ${item.transfers} ${item.transfers === 1 ? "change" : "changes"}</small></span><button class="subtle-button" type="button" data-user-action="remove-journey" data-saved-index="${index}">Remove</button></article>
    `).join("") : `<div class="empty-state">No saved journeys yet. Find a route and use its bookmark to save it here.</div>`;
    return `
      <section class="view saved-view">
        <div class="view-heading"><div><span class="eyebrow">YOUR SHORTLIST</span><h2>Journeys worth keeping.</h2></div><p>Saved on this device for ${escapeHtml(profile.name)}.</p></div>
        <div class="saved-layout"><div class="saved-list">${list}</div><aside class="saved-tip"><span class="tip-mark">${icon.bookmark}</span><span class="card-eyebrow">YOUR ROUTES, YOUR ROUTINE</span><h3>Make tomorrow easier.</h3><p>Save a connection you use often and keep its stop-by-stop instructions close at hand.</p><button class="text-action" type="button" data-view="user-plan">Find a journey ${icon.arrow}</button></aside></div>
      </section>`;
  }

  function handleSubmit(form, data) {
    if (form.id !== "journey-form") return null;
    const formData = new FormData(form);
    state.origin = String(formData.get("origin") || "");
    state.destination = String(formData.get("destination") || "");
    if (state.origin === state.destination) {
      state.results = [];
      return { ok: false, message: "Choose two different stops to plan a trip." };
    }
    state.results = findRoutes(state.origin, state.destination, data);
    return { ok: true, message: "" };
  }

  function handleClick(button, profile, data) {
    const action = button.dataset.userAction;
    if (action === "swap-stops") {
      [state.origin, state.destination] = [state.destination, state.origin];
      return { rerender: true };
    }
    if (action === "expand-journey") {
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      button.setAttribute("aria-label", expanded ? "Show journey steps" : "Hide journey steps");
      button.closest(".journey-card").querySelector(".journey-steps").hidden = expanded;
      return { handled: true };
    }
    if (action === "save-journey") {
      const card = button.closest(".journey-card");
      const route = state.results && state.results[Number(card.dataset.resultIndex)];
      if (!route) return { ok: false, message: "That route is no longer available. Search again." };
      const origin = route.legs[0].from;
      const destination = route.legs[route.legs.length - 1].to;
      const next = window.BusBuddyData.get();
      next.savedJourneys[profile.email] = next.savedJourneys[profile.email] || [];
      const journeys = next.savedJourneys[profile.email];
      const existing = journeys.findIndex((item) => item.from === origin && item.to === destination && item.minutes === route.minutes && item.legs.length === route.legs.length);
      if (existing >= 0) journeys.splice(existing, 1);
      else journeys.push({
        from: origin,
        to: destination,
        minutes: route.minutes,
        transfers: route.transfers,
        fare: route.fare,
        legs: route.legs
      });
      return window.BusBuddyData.replace(next);
    }
    if (action === "remove-journey") {
      const next = window.BusBuddyData.get();
      const journeys = next.savedJourneys[profile.email] || [];
      journeys.splice(Number(button.dataset.savedIndex), 1);
      next.savedJourneys[profile.email] = journeys;
      return window.BusBuddyData.replace(next);
    }
    return null;
  }

  window.BusBuddyUser = {
    render(view, data, profile) {
      if (view === "user-plan") return planner(data, profile);
      if (view === "user-trips") return trips(data, profile);
      return overview(data, profile);
    },
    handleSubmit,
    handleClick
  };
})();
