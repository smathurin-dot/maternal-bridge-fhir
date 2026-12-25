# Maternal Bridge — Postpartum & Fourth-Trimester Companion

## Launch Instructions
1. Open the SMART Health IT Launcher: https://launch.smarthealthit.org/
2. Select **FHIR Version**: R4.
3. Select **Launch Type**: Provider EHR Launch (or Patient Standalone Launch).
4. Choose a synthetic patient (e.g., any female patient record).
5. In **App Launch URL**, enter:
   `https://smathurin-dot.github.io/maternal-bridge-fhir/launch.html`
6. Click **Launch**.
7. **Expected Result:** After SMART authorization completes, `index.html` displays the selected patient's overview, recent Observations, Conditions, MedicationRequests, CarePlans, and Appointments with working category filters (`All`, `Vitals & Labs`, `Care & Meds`).

## Requirement 1: Working app and clear purpose
- **Intended User:** Postpartum patients (and late-pregnancy patients preparing for the fourth trimester).
- **Problem Addressed:** Postpartum patients juggle vitals, care instructions, medications, and follow-up visits across scattered portals and paper discharge packets.
- **What the User Can Do:** View their core recovery data in one unified, calm layout and filter between Vitals & Labs vs. Care & Meds.
- **Changes Beyond Starter App:** Added patient-friendly postpartum UI styling, interactive category filtering, blood-pressure component parsing (`valueQuantity` + `component`), multi-resource fetching (`CarePlan`, `Appointment`, `MedicationRequest`), and explicit missing-data safety messaging.

## Requirement 2: FHIR data retrieval and use
- **Sandbox:** SMART Health IT R4 Sandbox (`https://launch.smarthealthit.org/`).
- **Resources Requested:** `Patient`, `Observation`, `Condition`, `MedicationRequest`, `CarePlan`, and `Appointment`.
- **Relationships & Requests:** All clinical requests are scoped to the authorized patient ID returned by `client.patient.id` (e.g., `Observation?patient={patientId}&_sort=-date&_count=6`).

## Requirement 3: SMART workflow and settings
- **SDK:** `fhirclient` (JavaScript).
- **Launch Flow:** `launch.html` invokes `FHIR.oauth2.authorize()` using the `iss` parameter to discover `.well-known/smart-configuration`, passes the public `clientId`, read-only `scope` values, and `redirectUri: "./index.html"`.
- **Token Exchange:** After redirect to `index.html`, `FHIR.oauth2.ready()` exchanges the authorization code for an access token and initializes the authorized FHIR client.

## Requirement 4: Accurate and understandable information
- Every empty or unavailable FHIR resource displays a clear message stating that no data was returned—and explicitly warns that missing data does **not** confirm the absence of a condition, allergy, or medication.
- A persistent limitation banner reminds users that the data is synthetic and not medical advice.

## Requirement 5: Responsible development
- **Synthetic Data:** Uses exclusively synthetic patient records from the SMART Health IT sandbox.
- **Secret Protection:** As a public browser-based SMART app, there is no client secret, API key, or password stored in this repository. Access tokens exist only in browser session memory during the active launch.
- **Limitations:** Read-only (cannot write new blood pressure or mood logs back to the EHR), relies on sandbox data availability, and does not perform clinical triage.

## Requirement 6: Not applicable
