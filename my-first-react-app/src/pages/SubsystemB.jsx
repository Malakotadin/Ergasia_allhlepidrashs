import { useState } from 'react';
import { useSubsystemB } from '../hooks/useSubsystemB';
import { limits, irrigationError } from '../models/SubsystemB';

export default function SubsystemB() {
  const { state, values, actions } = useSubsystemB();
  const [form, setForm] = useState({ zone: 'A', liters: '50', delay: '5' });
  const [preview, setPreview] = useState(false); // false: form, true: epivevaiosi

  const liters = Number(form.liters);
  const delay = form.delay === '' ? NaN : Number(form.delay);
  const error = irrigationError(liters, delay, state.tankL);
  // Εκτίμηση νερού αμέσως μετά την άρδευση
  const tankAfter = state.tankL + (values.waterNet * delay) / 60 - liters;

  const change = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    setPreview(false); // change, new preview
  };

  return (
    <main>
      <h2>Υποσύστημα Β: θερμοκήπια, νερό και ηλιακή ενέργεια</h2>
      <p>Προσομοίωση, λεπτό {state.minute}</p>
      <button onClick={actions.toggleStorm}>
        {state.storm ? 'Τέλος καταιγίδας' : 'Προσομοίωση καταιγίδας'}
      </button>

      <section>
        <h3>Ενέργεια</h3>
        <p>Ακτινοβολία: {values.G} W/m²</p>
        <p>Παραγωγή από πάνελ: {values.pvKW.toFixed(1)} kW</p>
        <p>Κατανάλωση: {values.loadKW.toFixed(1)} kW (θέρμανση {values.heatingKW.toFixed(1)} kW)</p>
        <p>Ισοζύγιο: {values.netKW.toFixed(1)} kW</p>
        <p>Μπαταρία: {state.batteryKWh.toFixed(1)} kWh</p>
        <p role="status">
          {state.batteryKWh === 0 && values.netKW < 0
            ? 'Η μπαταρία εξαντλήθηκε.'
            : values.autonomyH === null
              ? 'Δεν υπάρχει έλλειμμα.'
              :`Έλλειμμα. Αυτονομία περίπου ${values.autonomyH.toFixed(1)} ώρες.`}
        </p>
        <button onClick={actions.togglePause}>
          {state.paused ? 'Επαναφορά defferable loads (?) φορτίων' : 'Παύση defferable (?) φορτίων'}
        </button>
      </section>

      <section>
        <h3>Νερό και θερμοκήπιο</h3>
        <p>Δεξαμενή: {Math.round(state.tankL)} L (reserve {limits.tankReserveL} L)</p>
        <p>Υγρασία υποστρώματος: ζώνη A {state.zones.A.toFixed(0)}%, ζώνη B {state.zones.B.toFixed(0)}%</p>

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
          <button disabled={!!error || !!state.schedule} onClick={() => setPreview(true)}>
            Προεπισκόπηση
          </button>
        ) : (
          <div>
            <p>Ζώνη {form.zone}: {liters} L σε {delay} λεπτά. Η δεξαμενή θα έχει περίπου {Math.round(tankAfter)} L.</p>
            <button
              disabled={!!error}
              onClick={() => { actions.schedule(form.zone, liters, delay); setPreview(false); }}
            >
              Επιβεβαίωση άρδευσης
            </button>
            <button onClick={() => setPreview(false)}>Πίσω</button>
          </div>
        )}

        {state.schedule && (
          <p>
            Εκκρεμεί: ζώνη {state.schedule.zone}, {state.schedule.liters} L, στο λεπτό {state.schedule.at}.
            <button onClick={actions.cancel}>Ακύρωση άρδευσης</button>
          </p>
        )}
        <p role="status">{state.message}</p>
      </section>
    </main>
  );
}