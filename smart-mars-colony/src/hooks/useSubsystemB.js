// what's going on right now?

import { useEffect, useState, createContext, createElement, useContext } from "react";
import {
    limits,
    pvPowerW,
    heatingPowerW,
    waterNetLph,
    energyBalance,
    hoursLeft,
    restrictValue,
    irrigationError,
    pv,
    heat,

} from '../models/SubsystemB';



// G: ηλιακή ακτινοβολία, f: συντελεστής απόδοσης
// Tout: εξωτερική θερμοκρασία
const weather = {

    normal: { G: 300, f: 0.8, Tout: 213, ghTemp: 22, ghHum: 65 }, // κανονικές καιρικές συνθήκες

    //  καιρικές συνθήκες σε καταιγίδα, 
    // μειωμένη ηλιακή ακτινοβολία, διαφορετικός συντελεστής απόδοσης
    storm: { G: 80, f: 0.5, Tout: 193, ghTemp: 19, ghHum: 60 },
};

// αρχική κατάσταση του συστήματος
const initialState = {
    minute: 0, // αρχικό λεπτο προσομοίωσης
    storm: false, // δεν υπαρχει καταιγίδα
    leak: false, //den iparxei diarroi
    sensorLost: false, // ο αισθητηρας λειτουργει
    dust: 0, // arxiko pososto skonis
    //paused: false, // το σύστημα δεν είναι σε παυση
    batteryKWh: 100, //αρχική ενέργεια μπαταρίας
    tankL: 1000, // αρχική ποσότητα νερού στη δεξαμενή
    zones: { A: 45, B: 40, C: 50 }, // αρχικά επίπεδα των δύο ζωνών άρδευσης (%)
    //schedule: null, // δεν υπάρχει προγραμματισμένη άρδευση
    loads: { lighting: true, recycling: true, rover: true },
    irrigation: null, //  δεν υπαρχει προγραμματισμένη άρδευση
    loadJob: null, // δεν υπαρχει προγραμματισμένη αλλαγή φορτίου
    message: '', // μηνυμα προς τον χρηστη
    waterMessage: '', //μηνυμα προς τον χρήστη οσον αφορά την αρδευση
    repairs: {},

};



// υπολογισμός των τρεχουσων τιμών του συστήματος
function derive(s, loads = s.loads) {

    // επιλογη των καιρικών συνθηκών
    const w = weather[s.storm ? 'storm' : 'normal'];


    // υπολογισμός της επίδρασης της σκόνης στην απόδοση των φωτοβολταϊκων
    const dustFactor = 1 - (s.dust / 100) * 0.3;

    // υπολογισμός της παραγόμενης φωτοβολταϊκής ισχύος
    const effectiveF = w.f * dustFactor;
    const pvKW = pvPowerW(pv.eta, pv.area, w.G, effectiveF) / 1000; // (μετατροπή σε kW)

    // υπολογισμός της ισχύος που απαιτειται για την θερμανση
    const heatingKW = heatingPowerW(heat.U, heat.area, heat.Tin, w.Tout) / 1000;

    // υπολογισμός του ενεργειακού ισοζυγιου, λαμβάνοντας υπόψη
    // τη φωτοβολταϊκή παραγωγή, τη θέρμανση, τα φορτία
    const balance = energyBalance(pvKW, heatingKW, loads);


    // water flows
    // καθορισμός των ροών νερού του συστήματος
    const flows = {
        inflow: 10, // εισερχόμενο νερό
        recycled: loads.recycling ? 15 : 0, // ανακυκλωμένο νερό
        consumption: 30, // κατανάλωση νερού
        leak: s.leak ? 8 : 1, // απωλειες λογω διαρροης
    };

    const waterNet = waterNetLph(flows);

    // χωρίς αισθητήρα G η πρόβλεψη υποθέτει συντηρητικά μηδενική παραγωγή
    const forecastNetKW = s.sensorLost ? -balance.loadKW : balance.netKW;

    return {
        ...w,
        pvKW,
        heatingKW,
        ...balance,
        flows,
        waterNet,
        forecastNetKW,
        dustFactor,
        effectiveF,
        autonomyH: hoursLeft(s.batteryKWh, forecastNetKW), // υπολογισμός των ωρών αυτονομίας της μπαταρίας
        waterH: hoursLeft(s.tankL - limits.tankReserveL, waterNet),
    };
}
// εφαρμογή αλλαγών στα deferrable loads
export const applyLoad = (loads, key, on) => {
    if (key === 'all') return { lighting: on, recycling: on, rover: on };
    return {...loads, [key]: on };
};

// εκτέλεση ενός βήματος της προσομοίωσης
function step(s) {
    const { netKW, waterNet } = derive(s); // ανακτηση των τρεχουσων τιμών
    // δημιουργία της επόμενης κατάστασης του συστήματος
    const next = {
        ...s,
        minute: s.minute + 1,
        dust: s.storm ? Math.min(s.dust + 0.2, 100) : s.dust, // αυξηση της σκόνης στην καταιγίδα
        batteryKWh: restrictValue(s.batteryKWh + netKW / 60, 0, limits.batteryMaxKWh), //
        tankL: restrictValue(s.tankL + waterNet / 60, 0, limits.tankMaxL), //
        zones: { A: restrictValue(s.zones.A - 0.01, 0, 100), B: restrictValue(s.zones.B - 0.01, 0, 100), C: restrictValue(s.zones.C - 0.01, 0, 100) }, //
    };
    const load = s.loadJob;
    if (load && next.minute >= load.at) {
        next.loads = applyLoad(next.loads, load.key, load.on);
        next.loadJob = null;
        next.message = `Η προγραμματισμένη αλλαγή στο φορτίο ${load.key} εφαρμόστηκε με επιτυχία.`;
    }

    const job = s.irrigation;

    if (job && next.minute >= job.at) {
        next.irrigation = null;
        if (irrigationError(job.liters, 0, next.tankL)) {
            next.waterMessage = 'Η άρδευση της ζώνης απέτυχε, δεν υπάρχει αρκετό νερό'
        } else {
            next.tankL -= job.liters;
            next.zones[job.zone] = restrictValue(next.zones[job.zone] + job.liters * 0.2, 0, 100);
            next.waterMessage = 'Η άρδευση της ζώνης ολοκληρώθηκε'
        }
    }

    if (next.batteryKWh === 0 && netKW < 0 && Object.values(next.loads).some(Boolean)) {
        next.loads = applyLoad(next.loads, 'all', false);
        //next.message = 'αδεια μπαταρία';
    }
    next.repairs = {...s.repairs };
    Object.entries(s.repairs).forEach(([key, at]) => {
        if (!s[key] || next.minute >= at) {
            next[key] = false;
            delete next.repairs[key];
        }
    });
    return next;
}

const Context = createContext(null);

// custom react hook για τη διαχείριση του υποσυστήματος
export function SubsystemProvider({ children }) {
    const [state, setState] = useState(initialState);

    useEffect(() => {
        const id = setInterval(() => setState(step), 1000);
        return () => clearInterval(id);
    }, []);

    const set = (patch) => setState((s) => ({...s, ...patch }));
    const actions = {
        toggle: (key) => setState((s) => ({...s, [key]: !s[key], batteryKWh: key === 'storm' && !s.storm ? 30 : s.batteryKWh, })),
        irrigate: (zone, liters, delay) =>
            set({ irrigation: { zone, liters, at: state.minute + delay }, waterMessage: `Προγραμματίστηκε άρδευση στη ζώνη ${zone}.` }),
        scheduleLoad: (key, on, delay) =>
            set({ loadJob: { key, on, at: state.minute + delay }, message: 'προγραμματίστηκε.' }),
        fix: (key) => setState((s) => ({...s, repairs: {...s.repairs, [key]: s.minute + 5 } })),
        refillTank: () => set({ tankL: limits.tankMaxL }),
        chargeBattery: () => set({ batteryKWh: 30 }),
        cancel: (job) => set({
            [job]: null,
            [job === 'irrigation' ? 'waterMessage' : 'message']: 'Ο προγραμματισμός ακυρώθηκε.'

        }),
    };
    const value = { state, values: derive(state), preview: (loads) => derive(state, loads), actions };
    return createElement(Context.Provider, { value }, children);
}

export const useSubsystem = () => useContext(Context);