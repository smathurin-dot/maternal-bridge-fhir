const statusEl = document.getElementById("status");

window.addEventListener("error", (e) => {
  if (statusEl) {
    statusEl.innerHTML = `<strong>Script Error:</strong> ${e.message} (line ${e.lineno || "?"}).`;
  }
});

// Complete the SMART authorization-code -> access-token exchange
FHIR.oauth2.ready().then(async (client) => {
  const appEl = document.getElementById("app");

  try {
    // 1. Fetch Patient resource using the authorized patient context
    const patient = await client.patient.read();
    renderPatient(patient);

    // 2. Fetch related resources scoped to this patient ID
    const patientId = client.patient.id;
    const [obsBundle, condBundle, medBundle, cpBundle, apptBundle] = await Promise.all([
      client.request(`Observation?patient=${patientId}&_sort=-date&_count=10`).catch(() => null),
      client.request(`Condition?patient=${patientId}&_count=10`).catch(() => null),
      client.request(`MedicationRequest?patient=${patientId}&_count=10`).catch(() => null),
      client.request(`CarePlan?patient=${patientId}&_count=6`).catch(() => null),
      client.request(`Appointment?patient=${patientId}&_count=6`).catch(() => null)
    ]);

    renderMaternalSnapshot(obsBundle, condBundle, medBundle);
    renderObservations(obsBundle);
    renderConditions(condBundle);
    renderMedications(medBundle);
    renderCareAndAppointments(cpBundle, apptBundle);

    if (statusEl) statusEl.style.display = "none";
    if (appEl) appEl.style.display = "block";
    setupFilters();
  } catch (err) {
    if (statusEl) {
      statusEl.innerHTML = `<strong>Unable to load FHIR data:</strong> ${err.message}. Verify sandbox scopes and launch URL.`;
    }
  }
}).catch((err) => {
  if (statusEl) {
    statusEl.innerHTML = `<strong>SMART Authorization Error:</strong> ${err.message}. Launch this app from the SMART launcher using <code>launch.html</code>.`;
  }
});

function renderPatient(patient) {
  const nameObj = patient.name && patient.name[0];
  const fullName = nameObj
    ? `${(nameObj.given || []).join(" ")} ${nameObj.family || ""}`.trim()
    : "Name not recorded";
  const dob = patient.birthDate || "Birth date not recorded";
  const gender = patient.gender || "Not specified";

  document.getElementById("patient-info").innerHTML = `
    <strong>${fullName}</strong> &nbsp;|&nbsp; DOB: ${dob} &nbsp;|&nbsp; Gender: ${gender}
  `;
}

// Cleanly round long decimal numbers from synthetic FHIR records
function formatValue(val, unit = "") {
  if (val === undefined || val === null || val === "") return "?";
  const num = Number(val);
  if (Number.isNaN(num)) return `${val} ${unit}`.trim();
  const isWholeUnit = /mmhg|beats|bpm|\/min|%/i.test(unit);
  const rounded = isWholeUnit ? Math.round(num) : Math.round(num * 10) / 10;
  return `${rounded} ${unit}`.trim();
}

function renderMaternalSnapshot(obsBundle, condBundle, medBundle) {
  const el = document.getElementById("maternal-summary");
  const keywords = /pregnan|postpartum|perinatal|prenatal|maternal|gestation|birth|labor|delivery|obstetric|trimester|preeclamp|hypertens|iron|folic|folate|vitamin/i;
  const matches = [];

  (condBundle?.entry || []).forEach((e) => {
    const c = e.resource;
    const name = c.code?.text || c.code?.coding?.[0]?.display || "";
    if (keywords.test(name)) {
      const status = c.clinicalStatus?.coding?.[0]?.code || "status unknown";
      matches.push(`<li><strong>Condition:</strong> ${name} <span class="pill">${status}</span></li>`);
    }
  });

  (obsBundle?.entry || []).forEach((e) => {
    const o = e.resource;
    const label = o.code?.text || o.code?.coding?.[0]?.display || "";
    if (keywords.test(label) || /blood pressure/i.test(label)) {
      let valText = "Recorded";
      if (o.valueQuantity) {
        valText = formatValue(o.valueQuantity.value, o.valueQuantity.unit || "");
      } else if (o.component?.length) {
        valText = o.component
          .map((c) => `${c.code?.text || c.code?.coding?.[0]?.display}: ${formatValue(c.valueQuantity?.value, c.valueQuantity?.unit || "")}`)
          .join(" / ");
      }
      matches.push(`<li><strong>Observation:</strong> ${label} — ${valText}</li>`);
    }
  });

  (medBundle?.entry || []).forEach((e) => {
    const m = e.resource;
    const name = m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || "";
    if (keywords.test(name)) {
      matches.push(`<li><strong>Medication/Supplement:</strong> ${name} <span class="pill">${m.status || "unknown"}</span></li>`);
    }
  });

  if (matches.length === 0) {
    el.innerHTML = `<p class="missing">No pregnancy- or postpartum-specific entries were found in this sandbox patient's returned record. Try selecting a female patient with maternity/obstetric history in the SMART launcher, or review the general vitals and care sections below.</p>`;
  } else {
    el.innerHTML = `<ul>${matches.join("")}</ul>`;
  }
}

function renderObservations(bundle) {
  const el = document.getElementById("observations-list");
  const entries = bundle && bundle.entry ? bundle.entry : [];
  if (entries.length === 0) {
    el.innerHTML = `<p class="missing">No recent observations available in this patient's sandbox record.</p>`;
    return;
  }
  const items = entries.map((e) => {
    const o = e.resource;
    const label = o.code?.text || o.code?.coding?.[0]?.display || "Unnamed observation";
    let value = "Value not recorded";
    if (o.valueQuantity) {
      value = formatValue(o.valueQuantity.value, o.valueQuantity.unit || "");
    } else if (o.component && o.component.length > 0) {
      value = o.component
        .map((c) => `${c.code?.text || c.code?.coding?.[0]?.display}: ${formatValue(c.valueQuantity?.value, c.valueQuantity?.unit || "")}`)
        .join(" / ");
    } else if (o.valueString) {
      value = o.valueString;
    }
    const date = o.effectiveDateTime ? o.effectiveDateTime.slice(0, 10) : "Date not recorded";
    return `<li><strong>${label}:</strong> ${value} <em>(${date})</em></li>`;
  });
  el.innerHTML = `<ul>${items.join("")}</ul>`;
}

function renderConditions(bundle) {
  const el = document.getElementById("conditions-list");
  const entries = bundle && bundle.entry ? bundle.entry : [];
  if (entries.length === 0) {
    el.innerHTML = `<p class="missing">No recorded conditions returned. This does not confirm the patient has no conditions.</p>`;
    return;
  }
  const items = entries.map((e) => {
    const c = e.resource;
    const name = c.code?.text || c.code?.coding?.[0]?.display || "Unnamed condition";
    const status = c.clinicalStatus?.coding?.[0]?.code || "Status unknown";
    return `<li><strong>${name}</strong> — Status: ${status}</li>`;
  });
  el.innerHTML = `<ul>${items.join("")}</ul>`;
}

function renderMedications(bundle) {
  const el = document.getElementById("medications-list");
  const entries = bundle && bundle.entry ? bundle.entry : [];
  if (entries.length === 0) {
    el.innerHTML = `<p class="missing">No medication requests returned. This does not confirm the patient takes no medications.</p>`;
    return;
  }
  const items = entries.map((e) => {
    const m = e.resource;
    const name = m.medicationCodeableConcept?.text || m.medicationCodeableConcept?.coding?.[0]?.display || "Unnamed medication";
    const status = m.status || "unknown";
    return `<li><strong>${name}</strong> — Status: ${status}</li>`;
  });
  el.innerHTML = `<ul>${items.join("")}</ul>`;
}

function renderCareAndAppointments(cpBundle, apptBundle) {
  const el = document.getElementById("careplan-list");
  const cpEntries = cpBundle && cpBundle.entry ? cpBundle.entry : [];
  const apptEntries = apptBundle && apptBundle.entry ? apptBundle.entry : [];
  const parts = [];

  if (cpEntries.length > 0) {
    cpEntries.forEach((e) => {
      const cp = e.resource;
      const title = cp.title || cp.description || "Care Plan";
      parts.push(`<li><strong>Care Plan:</strong> ${title} (${cp.status || "unknown"})</li>`);
    });
  } else {
    parts.push(`<li class="missing">No CarePlan records available in this sandbox record.</li>`);
  }

  if (apptEntries.length > 0) {
    apptEntries.forEach((e) => {
      const a = e.resource;
      const start = a.start ? a.start.slice(0, 10) : "Date TBD";
      parts.push(`<li><strong>Appointment:</strong> ${a.description || "Follow-up visit"} — ${start} (${a.status || "unknown"})</li>`);
    });
  } else {
    parts.push(`<li class="missing">No upcoming Appointment records available in this sandbox record.</li>`);
  }

  el.innerHTML = `<ul>${parts.join("")}</ul>`;
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filters button");
  const cards = document.querySelectorAll("#app section.card");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      cards.forEach((card) => {
        const group = card.dataset.group;
        card.style.display = filter === "all" || group === "all" || group === filter ? "block" : "none";
      });
    });
  });
}
