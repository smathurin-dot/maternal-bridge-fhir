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

## Requirement 1: Working App & Clear Purpose

**Maternal Bridge** is a SMART on FHIR web application designed for **postpartum and fourth-trimester patients** (as well as patients in late pregnancy preparing for recovery).

* **Problem Addressed:** After delivery, patients often juggle blood pressure readings, medications, recovery instructions, and follow-up visits across scattered portal tabs and paper discharge packets. Maternal Bridge brings these core details together into a single, calm, readable dashboard.
* **What Users Can Do:**
  * View a **Patient Overview** (name, date of birth, gender).
  * Review a highlighted **Pregnancy & Postpartum Snapshot** that automatically surfaces maternity-, postpartum-, and blood-pressure-related observations, conditions, and medications/supplements returned by the sandbox.
  * Browse **Recent Health Measurements** (`Observation`), **Recorded Health Conditions** (`Condition`), **Active Medications & Supplements** (`MedicationRequest`), and **Care Plans & Upcoming Appointments** (`CarePlan`, `Appointment`).
  * Filter sections using the **All**, **Vitals & Labs**, and **Care & Meds** buttons to reduce scrolling and cognitive load.
* **Enhancements Beyond the Starter App:**
  * Custom warm, accessible maternal palette (cream background, muted rose/plum primary accents, calm sage-teal highlights, and rounded card layouts).
  * Dedicated **Pregnancy & Postpartum Snapshot** card scanning returned FHIR resources for obstetric, maternal, and blood-pressure terms.
  * Blood pressure `component` array parsing so systolic and diastolic values display clearly together.
  * `formatValue()` rounding helper to clean up long synthetic decimal values (e.g., rounding `80.4756707461659 mmHg` to `80 mmHg`).
  * Global runtime error handling (`window.addEventListener("error", ...)`) so unexpected script issues display clearly in the status card rather than freezing silently.
  * Explicit missing-data messages and a persistent clinical limitation notice.

---

## Requirement 2: FHIR data retrieval and use
- **Sandbox:** SMART Health IT R4 Sandbox (`https://launch.smarthealthit.org/`).
- **Resources Requested:** `Patient`, `Observation`, `Condition`, `MedicationRequest`, `CarePlan`, and `Appointment`.
- **Relationships & Requests:** All clinical requests are scoped to the authorized patient ID returned by `client.patient.id` (e.g., `Observation?patient={patientId}&_sort=-date&_count=6`).

## Requirement 3: SMART workflow and settings
- **SDK:** `fhirclient` (JavaScript).
- **Launch Flow:** `launch.html` invokes `FHIR.oauth2.authorize()` using the `iss` parameter to discover `.well-known/smart-configuration`, passes the public `clientId`, read-only `scope` values, and `redirectUri: "./index.html"`.
- **Token Exchange:** After redirect to `index.html`, `FHIR.oauth2.ready()` exchanges the authorization code for an access token and initializes the authorized FHIR client.

## Requirement 4: Accurate & Understandable Information

To keep clinical data readable and avoid misleading patients, Maternal Bridge handles formatting and missing records explicitly:

* **Readable Numeric Formatting (`formatValue`):** Synthetic FHIR sandboxes frequently return long floating-point numbers (such as `80.4756707461659 mmHg`). Maternal Bridge rounds whole-unit vitals (`mmHg`, `beats`, `bpm`, `/min`, `%`) to whole numbers and other numeric observations to one decimal place so patients can scan measurements quickly without visual clutter.
* **Transparent Missing-Data Messaging:** When a FHIR resource returns no entries—such as empty `CarePlan`, `Appointment`, `Condition`, or `MedicationRequest` results—the app displays an explicit empty-state note rather than a blank box. Specifically, it states that missing data does **not** confirm the absence of a condition, allergy, or medication.
* **Snapshot Card Fallback:** If the **Pregnancy & Postpartum Snapshot** finds no maternity-specific entries in the selected sandbox patient's record, it explains this clearly and prompts the reviewer to try a female sandbox patient with obstetric/maternity history or review the general vitals and care sections below.
* **Persistent Data Limitation Notice:** A highlighted warning banner at the bottom of the dashboard reminds users that records come from synthetic sandbox data and that all care decisions must be verified with a licensed clinician.

## Requirement 5: Responsible development
- **Synthetic Data:** Uses exclusively synthetic patient records from the SMART Health IT sandbox.
- **Secret Protection:** As a public browser-based SMART app, there is no client secret, API key, or password stored in this repository. Access tokens exist only in browser session memory during the active launch.
- **Limitations:** Read-only (cannot write new blood pressure or mood logs back to the EHR), relies on sandbox data availability, and does not perform clinical triage.

## Requirement 6: Not applicable
