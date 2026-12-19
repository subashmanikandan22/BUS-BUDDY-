(function () {
  "use strict";

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  function dashboard(data, profile) {
    const activeRoutes = data.routes.length;
    return `
      <section class="view admin-home-view">
        <article class="admin-welcome">
          <div><span class="eyebrow">TRANSPORT OPERATIONS</span><h2>Good to see you, ${escapeHtml(profile.name.split(" ")[0])}.</h2><p>${escapeHtml(profile.organization)} · ${escapeHtml(profile.team)}. Keep bus information clear and easy for passengers to follow.</p></div>
          <button class="primary-button" type="button" data-action="export-data">Export network data <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M5 17v4h14v-4"/></svg></button>
        </article>
        <div class="admin-stats">
          <article class="stat-tile"><span class="card-eyebrow">FLEET</span><strong>${String(data.buses.length).padStart(2, "0")}</strong><small>bus services listed</small></article>
          <article class="stat-tile"><span class="card-eyebrow">NETWORK</span><strong>${String(data.routes.length).padStart(2, "0")}</strong><small>stop-to-stop links</small></article>
          <article class="stat-tile"><span class="card-eyebrow">STOPS</span><strong>${String(data.stops.length).padStart(2, "0")}</strong><small>available locations</small></article>
        </div>
        <div class="admin-shortcuts">
          <button class="admin-shortcut" type="button" data-view="admin-buses"><span class="shortcut-icon">01</span><span><strong>Manage buses</strong><small>Service name, type, and passenger capacity</small></span><b>↗</b></button>
          <button class="admin-shortcut" type="button" data-view="admin-routes"><span class="shortcut-icon">02</span><span><strong>Manage bus routes</strong><small>Stops, estimated time, and sample fare</small></span><b>↗</b></button>
          <button class="admin-shortcut" type="button" data-view="admin-stops"><span class="shortcut-icon">03</span><span><strong>Manage stop data</strong><small>Add or remove stops in the network</small></span><b>↗</b></button>
        </div>
        <p class="prototype-note">Changes are stored in this browser only. This demo has no secured admin accounts or shared database.</p>
      </section>`;
  }

  function busOptions(buses, selected) {
    return buses.map((bus) => `<option value="${escapeHtml(bus.id)}"${selected === bus.id ? " selected" : ""}>${escapeHtml(bus.name)}</option>`).join("");
  }

  function stopOptions(stops, selected) {
    return stops.map((stop) => `<option value="${escapeHtml(stop)}"${selected === stop ? " selected" : ""}>${escapeHtml(stop)}</option>`).join("");
  }

  function busesView(data) {
    const rows = data.buses.length ? data.buses.map((bus) => `
      <tr>
        <td><strong>${escapeHtml(bus.name)}</strong></td><td>${escapeHtml(bus.type)}</td><td>${Number(bus.capacity)}</td>
        <td><span class="status-chip">ACTIVE</span></td>
        <td class="table-actions"><button type="button" class="subtle-button" data-admin-action="edit-bus" data-bus-id="${escapeHtml(bus.id)}">Edit</button><button type="button" class="subtle-button danger" data-admin-action="delete-bus" data-bus-id="${escapeHtml(bus.id)}">Remove</button></td>
      </tr>`).join("") : `<tr><td class="table-empty" colspan="5">No buses added yet. Add the first bus service.</td></tr>`;
    return `
      <section class="view admin-data-view">
        <div class="view-heading"><div><span class="eyebrow">FLEET DIRECTORY</span><h2>Manage buses.</h2></div><p>Maintain the services passengers can travel on.</p></div>
        <div class="admin-workspace">
          <div class="table-panel"><div class="panel-topline"><span class="card-eyebrow">BUS SERVICES</span><strong>${data.buses.length} TOTAL</strong></div><div class="table-scroll"><table class="data-table"><thead><tr><th>SERVICE</th><th>VEHICLE TYPE</th><th>CAPACITY</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${rows}</tbody></table></div></div>
          <form class="editor-card" id="bus-form"><span class="card-eyebrow">SERVICE DETAILS</span><h3 id="bus-form-title">Add a bus</h3><input type="hidden" name="busId" value=""><label class="form-field"><span>BUS / SERVICE NAME</span><input name="name" type="text" maxlength="32" placeholder="e.g. Route 12" required></label><label class="form-field"><span>VEHICLE TYPE</span><select name="type"><option>City bus</option><option>Express</option><option>Shuttle</option><option>Mini bus</option><option>Accessible bus</option></select></label><label class="form-field"><span>PASSENGER CAPACITY</span><input name="capacity" type="number" min="1" max="300" value="40" required></label><div class="form-actions"><button class="primary-button" type="submit" id="bus-submit">Add bus</button><button class="text-action" type="button" data-admin-action="cancel-edit" hidden>Cancel edit</button></div><p class="form-message" id="bus-message" role="status"></p></form>
        </div>
      </section>`;
  }

  function routesView(data) {
    const rows = data.routes.length ? data.routes.map((route) => {
      const bus = data.buses.find((item) => item.id === route.busId);
      return `<tr><td><strong>${escapeHtml(bus ? bus.name : "Service removed")}</strong></td><td>${escapeHtml(route.from)}</td><td>${escapeHtml(route.to)}</td><td>${Number(route.minutes)} min</td><td>${route.fare ? escapeHtml(route.fare) : "—"}</td><td class="table-actions"><button class="subtle-button" type="button" data-admin-action="edit-route" data-route-id="${escapeHtml(route.id)}">Edit</button><button class="subtle-button danger" type="button" data-admin-action="delete-route" data-route-id="${escapeHtml(route.id)}">Remove</button></td></tr>`;
    }).join("") : `<tr><td class="table-empty" colspan="6">No route links yet. Add the first stop-to-stop connection.</td></tr>`;
    const formDisabled = !data.buses.length || data.stops.length < 2;
    return `
      <section class="view admin-data-view">
        <div class="view-heading"><div><span class="eyebrow">CONNECTION DIRECTORY</span><h2>Manage bus routes.</h2></div><p>Each row is a verified stop-to-stop segment.</p></div>
        <div class="admin-workspace">
          <div class="table-panel"><div class="panel-topline"><span class="card-eyebrow">ROUTE CONNECTIONS</span><strong>${data.routes.length} TOTAL</strong></div><div class="table-scroll"><table class="data-table"><thead><tr><th>SERVICE</th><th>FROM STOP</th><th>TO STOP</th><th>EST. TIME</th><th>SAMPLE FARE</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>
          <form class="editor-card" id="route-form"><span class="card-eyebrow">CONNECTION DETAILS</span><h3 id="route-form-title">Add a route link</h3><input type="hidden" name="routeId" value="">${formDisabled ? '<p class="form-message error">Add at least one bus and two stops before creating a route.</p>' : ""}
            <label class="form-field"><span>BUS SERVICE</span><select name="busId" required>${busOptions(data.buses)}</select></label>
            <label class="form-field"><span>FROM STOP</span><select name="from" required>${stopOptions(data.stops)}</select></label>
            <label class="form-field"><span>TO STOP</span><select name="to" required>${stopOptions(data.stops, data.stops[1])}</select></label>
            <div class="paired-fields"><label class="form-field"><span>MINUTES</span><input name="minutes" type="number" min="1" max="240" value="15" required></label><label class="form-field"><span>FARE (DEMO)</span><input name="fare" type="number" min="0" max="9999" value="20"></label></div>
            <div class="form-actions"><button class="primary-button" type="submit" id="route-submit"${formDisabled ? " disabled" : ""}>Add connection</button><button class="text-action" type="button" data-admin-action="cancel-route-edit" hidden>Cancel edit</button></div><p class="form-message" id="route-message" role="status"></p>
          </form>
        </div>
      </section>`;
  }

  function stopsView(data) {
    const rows = data.stops.length ? data.stops.map((stop, index) => {
      const linked = data.routes.filter((route) => route.from === stop || route.to === stop).length;
      return `<tr><td><strong>${escapeHtml(stop)}</strong></td><td>${String(linked).padStart(2, "0")} links</td><td><button type="button" class="subtle-button danger" data-admin-action="delete-stop" data-stop-index="${index}"${linked ? ' title="Remove associated route links first"' : ""}>Remove</button></td></tr>`;
    }).join("") : `<tr><td class="table-empty" colspan="3">No stops are available. Add a stop to begin.</td></tr>`;
    return `
      <section class="view admin-data-view">
        <div class="view-heading"><div><span class="eyebrow">LOCATION DIRECTORY</span><h2>Manage stop data.</h2></div><p>Stops are shared by the planner and route manager.</p></div>
        <div class="admin-workspace stop-workspace">
          <div class="table-panel"><div class="panel-topline"><span class="card-eyebrow">NETWORK STOPS</span><strong>${data.stops.length} TOTAL</strong></div><div class="table-scroll"><table class="data-table"><thead><tr><th>STOP NAME</th><th>CONNECTED ROUTES</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></div>
          <form class="editor-card" id="stop-form"><span class="card-eyebrow">LOCATION DATA</span><h3>Add a stop</h3><label class="form-field"><span>STOP NAME</span><input name="name" type="text" maxlength="48" placeholder="e.g. City Library" required></label><button class="primary-button" type="submit">Add stop</button><p class="form-message" id="stop-message" role="status"></p><div class="editor-hint">A stop linked to a route cannot be removed until those links are deleted.</div></form>
        </div>
      </section>`;
  }

  function handleSubmit(form, data) {
    const formData = new FormData(form);
    if (form.id === "bus-form") {
      const id = String(formData.get("busId") || "");
      const name = String(formData.get("name") || "").trim();
      const type = String(formData.get("type") || "").trim();
      const capacity = Number(formData.get("capacity"));
      if (!name || !type || !Number.isInteger(capacity) || capacity < 1 || capacity > 300) return { ok: false, message: "Enter a service name, vehicle type, and capacity from 1 to 300." };
      const duplicate = data.buses.some((bus) => bus.name.toLowerCase() === name.toLowerCase() && bus.id !== id);
      if (duplicate) return { ok: false, message: "A bus with that service name already exists." };
      if (id) {
        const bus = data.buses.find((item) => item.id === id);
        if (!bus) return { ok: false, message: "That bus no longer exists. Refresh the list and try again." };
        Object.assign(bus, { name, type, capacity });
      } else {
        data.buses.push({ id: window.BusBuddyData.newId("bus"), name, type, capacity });
      }
      const saved = window.BusBuddyData.replace(data);
      return saved.ok ? { ok: true, message: id ? "Bus details updated." : "Bus added.", view: "admin-buses" } : saved;
    }

    if (form.id === "route-form") {
      const id = String(formData.get("routeId") || "");
      const busId = String(formData.get("busId") || "");
      const from = String(formData.get("from") || "");
      const to = String(formData.get("to") || "");
      const minutes = Number(formData.get("minutes"));
      const fare = Number(formData.get("fare") || 0);
      if (!data.buses.some((bus) => bus.id === busId)) return { ok: false, message: "Choose an existing bus service." };
      if (!data.stops.includes(from) || !data.stops.includes(to) || from === to) return { ok: false, message: "Choose two different stops in the network." };
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 240 || !Number.isFinite(fare) || fare < 0 || fare > 9999) return { ok: false, message: "Enter a valid time and non-negative sample fare." };
      if (data.routes.some((route) => route.busId === busId && route.from === from && route.to === to && route.id !== id)) return { ok: false, message: "That connection already exists for this bus." };
      if (id) {
        const route = data.routes.find((item) => item.id === id);
        if (!route) return { ok: false, message: "That route no longer exists. Refresh the list and try again." };
        Object.assign(route, { busId, from, to, minutes, fare });
      } else {
        data.routes.push({ id: window.BusBuddyData.newId("route"), busId, from, to, minutes, fare });
      }
      const saved = window.BusBuddyData.replace(data);
      return saved.ok ? { ok: true, message: id ? "Route connection updated." : "Route connection added.", view: "admin-routes" } : saved;
    }

    if (form.id === "stop-form") {
      const name = String(formData.get("name") || "").trim();
      if (name.length < 2) return { ok: false, message: "Enter a stop name with at least two characters." };
      if (data.stops.some((stop) => stop.toLowerCase() === name.toLowerCase())) return { ok: false, message: "A stop with that name already exists." };
      data.stops.push(name);
      const saved = window.BusBuddyData.replace(data);
      return saved.ok ? { ok: true, message: "Stop added to the network.", view: "admin-stops" } : saved;
    }
    return null;
  }

  function handleClick(button, data) {
    const action = button.dataset.adminAction;
    if (action === "edit-bus") {
      const bus = data.buses.find((item) => item.id === button.dataset.busId);
      if (!bus) return { ok: false, message: "That bus is no longer available. Refresh the list and try again." };
      const form = document.getElementById("bus-form");
      form.elements.busId.value = bus.id;
      form.elements.name.value = bus.name;
      form.elements.type.value = bus.type;
      form.elements.capacity.value = bus.capacity;
      document.getElementById("bus-form-title").textContent = "Edit bus details";
      document.getElementById("bus-submit").textContent = "Save changes";
      form.querySelector('[data-admin-action="cancel-edit"]').hidden = false;
      form.elements.name.focus();
      return { handled: true };
    }
    if (action === "cancel-edit") {
      const form = document.getElementById("bus-form");
      form.reset();
      form.elements.busId.value = "";
      form.elements.capacity.value = "40";
      document.getElementById("bus-form-title").textContent = "Add a bus";
      document.getElementById("bus-submit").textContent = "Add bus";
      button.hidden = true;
      return { handled: true };
    }
    if (action === "edit-route") {
      const route = data.routes.find((item) => item.id === button.dataset.routeId);
      if (!route) return { ok: false, message: "That route is no longer available. Refresh the list and try again." };
      const form = document.getElementById("route-form");
      form.elements.routeId.value = route.id;
      form.elements.busId.value = route.busId;
      form.elements.from.value = route.from;
      form.elements.to.value = route.to;
      form.elements.minutes.value = route.minutes;
      form.elements.fare.value = route.fare;
      document.getElementById("route-form-title").textContent = "Edit route link";
      document.getElementById("route-submit").textContent = "Save changes";
      form.querySelector('[data-admin-action="cancel-route-edit"]').hidden = false;
      form.elements.busId.focus();
      return { handled: true };
    }
    if (action === "cancel-route-edit") {
      const form = document.getElementById("route-form");
      form.reset();
      form.elements.routeId.value = "";
      document.getElementById("route-form-title").textContent = "Add a route link";
      document.getElementById("route-submit").textContent = "Add connection";
      button.hidden = true;
      return { handled: true };
    }
    if (action === "delete-bus") {
      const busId = button.dataset.busId;
      if (data.routes.some((route) => route.busId === busId)) return { ok: false, message: "Remove this bus’s route connections before deleting the service." };
      const next = data.buses.filter((bus) => bus.id !== busId);
      const saved = window.BusBuddyData.replace({ ...data, buses: next });
      return saved.ok ? { ok: true, message: "Bus service removed.", view: "admin-buses" } : saved;
    }
    if (action === "delete-route") {
      const next = data.routes.filter((route) => route.id !== button.dataset.routeId);
      const saved = window.BusBuddyData.replace({ ...data, routes: next });
      return saved.ok ? { ok: true, message: "Route connection removed.", view: "admin-routes" } : saved;
    }
    if (action === "delete-stop") {
      const stop = data.stops[Number(button.dataset.stopIndex)];
      if (!stop) return { ok: false, message: "That stop is no longer available. Refresh the list and try again." };
      if (data.routes.some((route) => route.from === stop || route.to === stop)) return { ok: false, message: "Remove route connections to this stop before deleting it." };
      const next = data.stops.filter((item) => item !== stop);
      const saved = window.BusBuddyData.replace({ ...data, stops: next });
      return saved.ok ? { ok: true, message: "Stop removed from the network.", view: "admin-stops" } : saved;
    }
    return null;
  }

  window.BusBuddyAdmin = {
    render(view, data, profile) {
      if (view === "admin-buses") return busesView(data);
      if (view === "admin-routes") return routesView(data);
      if (view === "admin-stops") return stopsView(data);
      return dashboard(data, profile);
    },
    handleSubmit,
    handleClick
  };
})();
