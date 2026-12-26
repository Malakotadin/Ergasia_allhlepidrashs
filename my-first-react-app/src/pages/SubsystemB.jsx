import { useState } from 'react';
import { useSubsystem, applyLoad } from '../hooks/useSubsystemB';
import { limits, deferrable, criticalKW, irrigationError } from '../models/SubsystemB';

export default function SubsystemB() {
  const { state, values, actions, preview: previewLoads } = useSubsystem();
  const [form, setForm] = useState({ zone: 'A', liters: '50', delay: '5' });
  const [preview, setPreview] = useState(false); // false: form, true: epivevaiosi
  const [loadForm, setLoadForm] = useState({ key: 'all', on: 'off', delay: '0' });
  const [loadPreview, setLoadPreview] = useState(false);

  const liters = Number(form.liters);
  const delay = form.delay === '' ? NaN : Number(form.delay);
  const error = irrigationError(liters, delay, state.tankL, values.waterNet);

  // Εκτίμηση νερού αμέσως μετά την άρδευση
  const tankAfter = state.tankL + (values.waterNet * delay) / 60 - liters;

  const loadDelay = loadForm.delay === '' ? NaN : Number(loadForm.delay);
  const loadOk = Number.isInteger(loadDelay) && loadDelay >= 0;

  // τιμές όπως θα ήταν μετά την αλλαγή φορτίου
  const after = previewLoads(applyLoad(state.loads, loadForm.key, loadForm.on === 'on'));

  const change = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setPreview(false); // change, new preview
  };

  const changeLoad = (key) => (e) => {
    setLoadForm({ ...loadForm, [key]: e.target.value });
    setLoadPreview(false);
  };

  const hours = (h) => (h === null ? 'χωρίς έλλειμμα' : `περίπου ${h.toFixed(1)} ώρες`);
  const loadName = (key) => (key === 'all' ? 'όλα τα αναβλητά' : deferrable[key].name);

  return (
    <main>
      <h2>Υποσύστημα Β: θερμοκήπια, νερό και ηλιακή ενέργεια</h2>
      <p>Προσομοίωση, λεπτό {state.minute}</p>
      <button onClick={() => actions.toggle('storm')}>
        {state.storm ? 'Τέλος καταιγίδας' : 'Προσομοίωση καταιγίδας'}
      </button>
      <button onClick={() => actions.toggle('leak')}>
        {state.leak ? 'Επισκευή διαρροής' : 'Προσομοίωση διαρροής'}
      </button>
      <button onClick={() => actions.toggle('sensorLost')}>
        {state.sensorLost ? 'Επαναφορά αισθητήρα' : 'Αστοχία αισθητήρα ακτινοβολίας'}
      </button>
      {state.sensorLost && <p role="alert">Απώλεια του αισθητήρα. Η πρόβλεψη υποθέτει μηδενική παραγωγή.</p>}
      {state.leak && <p role="alert">Διαρροή νερού: {values.flows.leak} L/h.</p>}

      <section>
        <h3>Ενέργεια</h3>
        <p>Ακτινοβολία: {state.sensorLost ? 'μη διαθέσιμη' : `${values.G} W/m²`}</p>
        <p>Σκόνη στα πάνελ: {state.dust.toFixed(0)}%</p>
        <p>Παραγωγή από πάνελ: {state.sensorLost ? 'άγνωστη' : `${values.pvKW.toFixed(1)} kW`}</p>
        <p>Κατανάλωση: {values.loadKW.toFixed(1)} kW (θέρμανση {values.heatingKW.toFixed(1)} kW, κρίσιμα φορτία{criticalKW} kW)</p>
        <ul>
          {Object.entries(deferrable).map(([key, d]) => (
            <li key={key}>{d.name}: {state.loads[key] ? `${d.kW} kW` : 'σε παύση'}</li>
          ))}
        </ul>
        <p>Ισοζύγιο: {values.forecastNetKW.toFixed(1)} kW</p>
        <p>Μπαταρία: {state.batteryKWh.toFixed(1)} kWh</p>
        <p role="status">
          {state.batteryKWh === 0 && values.forecastNetKW < 0
            ? 'Η μπαταρία εξαντλήθηκε.'
            : values.autonomyH === null
              ? 'Δεν υπάρχει έλλειμμα.'
              : `Έλλειμμα. Αυτονομία για περίπου ${values.autonomyH.toFixed(1)} ώρες.`}
        </p>

        <label>Φορτίο
          <select value={loadForm.key} onChange={changeLoad('key')}>
            <option value="all">Deferrables</option>
            {Object.entries(deferrable).map(([key, d]) => <option key={key} value={key}>{d.name}</option>)}
          </select>
        </label>
        <label>Εντολή
          <select value={loadForm.on} onChange={changeLoad('on')}>
            <option value="off">Παύση</option>
            <option value="on">Επαναφορά</option>
          </select>
        </label>
        <label>Σε (λεπτά)
          <input type="number" min="0" step="1" value={loadForm.delay} onChange={changeLoad('delay')} />
        </label>

        {!loadOk && <p role="alert">Needs to be a positive integer.</p>}

        {!loadPreview ? (
          <button disabled={!loadOk || !!state.loadJob} onClick={() => setLoadPreview(true)}>
            Προεπισκόπηση φορτίου
          </button>
        ) : (
          <div>
            <p>Κατανάλωση: {values.loadKW.toFixed(1)} → {after.loadKW.toFixed(1)} kW.</p>
            <p>Αυτονομία: {hours(values.autonomyH)} → {hours(after.autonomyH)}.</p>
            <p>Ισοζύγιο νερού: {values.waterNet} → {after.waterNet} L/h.</p>
            <button
              disabled={!loadOk}
              onClick={() => { actions.scheduleLoad(loadForm.key, loadForm.on === 'on', loadDelay); setLoadPreview(false); }}
            >
              Επιβεβαίωση φορτίου
            </button>
            <button onClick={() => setLoadPreview(false)}>Πίσω</button>
          </div>
        )}

        {state.loadJob && (
          <p>
            Εκκρεμεί: {state.loadJob.on ? 'επαναφορά' : 'παύση'}, {loadName(state.loadJob.key)}, στο λεπτό {state.loadJob.at}.
            <button onClick={() => actions.cancel('loadJob')}>Ακύρωση εντολής</button>
          </p>
        )}
      </section>

      <section>
        <h3>Νερό και θερμοκήπιο</h3>
        <p>Θερμοκήπιο: {values.ghTemp} °C, υγρασία αέρα {values.ghHum}%</p>
        <p>Δεξαμενή: {Math.round(state.tankL)} L (reserve {limits.tankReserveL} L)</p>
        <p>Ροές (L/h): εισροή {values.flows.inflow}, ανακύκλωση {values.flows.recycled}, κατανάλωση {values.flows.consumption}, διαρροή {values.flows.leak}</p>
        <p>time until reserve level: {hours(values.waterH)}</p>
        <p>Growing Medium Moisture: ζώνη A {state.zones.A.toFixed(0)}%, ζώνη B {state.zones.B.toFixed(0)}%</p>

        <label>Ζώνη
          <select value={form.zone} onChange={change('zone')}>
            <option value="A">A</option>
            <option value="B">B</option>
          </select>
        </label>
        <label>Ποσότητα (L)
          <input type="number" min="1" max={limits.maxIrrigationL} value={form.liters} onChange={change('liters')} />
        </label>
        <label>Έναρξη σε (λεπτά)
          <input type="number" min="0" step="1" value={form.delay} onChange={change('delay')} />
        </label>

        {error && <p role="alert">{error}</p>}

        {!preview ? (
          <button disabled={!!error || !!state.irrigation} onClick={() => setPreview(true)}>
            Προεπισκόπηση
          </button>
        ) : (
          <div>
            <p>Ζώνη {form.zone}: {liters} L σε {delay} λεπτά. Η δεξαμενή θα έχει περίπου {Math.round(tankAfter)} L.</p>
            <button
              disabled={!!error}
              onClick={() => { actions.irrigate(form.zone, liters, delay); setPreview(false); }}
            >
              Επιβεβαίωση άρδευσης
            </button>
            <button onClick={() => setPreview(false)}>Πίσω</button>
          </div>
        )}

        {state.irrigation && (
          <p>
            Εκκρεμεί: ζώνη {state.irrigation.zone}, {state.irrigation.liters} L, στο λεπτό {state.irrigation.at}.
            <button onClick={() => actions.cancel('irrigation')}>Ακύρωση άρδευσης</button>
          </p>
        )}
        <p role="status">{state.message}</p>
      </section>

      <details>
        <summary>Βοήθεια</summary>
        <p>Every change requires a preview and confirmation, and can be cancelled while pending. 1 second = 1 minute of simulation</p>
      </details>
    </main>
  );
}