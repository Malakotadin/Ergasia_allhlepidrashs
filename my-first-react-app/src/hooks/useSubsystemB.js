// what's going on right now?

import { useEffect, useState } from "react";
import {
    limits,
    pvPowerW,
    heatingPowerW,
    WaterNetLph,
    energyBalance,
    autonomyHours,
    restrictValue,
    irrigationError
} from '../models/SubsystemB';



// G: ηλιακή ακτινοβολία, f: συντελεστής απόδοσης
// Tout: εξωτερική θερμοκρασία
const weather = {

    normal: { G: 300, f: 0.8, Tout: 200 }, // κανονικές καιρικές συνθήκες

    //  καιρικές συνθήκες σε καταιγίδα, 
    // μειωμένη ηλιακή ακτινοβολία, διαφορετικός συντελεστής απόδοσης
    storm: { G: 100, f: 0.5, Tout: 190 },
};


// water flows
// καθορισμός των ροών νερού του συστήματος
const flows = {
    inflow: 10, // εισερχόμενο νερό
    recycled: 15, // ανακυκλωμένο νερό
    consumption: 30, // κατανάλωση νερού
    leak: 1, // απωλειες λογω διαρροης
};

// αρχική κατάσταση του συστήματος
const initialState = {
    minute: 0, // αρχικό λεπτο προσομοίωσης
    storm: false, // δεν υπαρχει καταιγίδα
    paused: false, // το σύστημα δεν είναι σε παυση
    batteryKWh: 30, //αρχική ενέργεια μπαταρίας
    tankL: 700, // αρχική ποσότητα νερού στη δεξαμενή
    zones: { A: 45, B: 40 }, // αρχικά επίπεδα των δύο ζωνών άρδευσης (%)
    schedule: null, // δεν υπάρχει προγραμματισμένη άρδευση
    message: '', // μηνυμα προς τον χρηστη

};

// υπολογισμός των τρεχουσων τιμών του συστήματος
function derive(s) {

    // επιλογη των καιρικών συνθηκών
    const w = weather[s.storm ? 'storm' : 'normal'];

    // υπολογισμός της παραγόμενης φωτοβολταϊκής ισχύος
    const pvKW = pvPowerW(0.2, 199, w.G, w.f) / 1000; // (μετατροπή σε kW)

    // υπολογισμός της ισχύος που απαιτειται για την θερμανση
    const heatingKW = heatingPowerW(0.2, 500, 300, w.Tout);

    // υπολογισμός του ενεργειακού ισοζυγιου, λαμβάνοντας υπόψη
    // τη φωτοβολταϊκή παραγωγή, τη θέρμανση, τα κρίσιμα φορτία, τα defferable loads, αν το σύστημα είναι σε παυση
    const balance = energyBalance({ pvKW, heatingKW, criticalKW: 2, defferableKW: 4, paused: s.paused });

    return {
        ...w,
        pvKW,
        heatingKW,
        ...balance,
        autonomyH: autonomyHours(s.batteryKWh, balance.netKW), // υπολογισμός των ωρών αυτονομίας της μπαταρίας
        waterNet: WaterNetLph(flows) // υπολογισμός της καθαρής ροής του νερού ανα ώρα
    };
}


// εκτέλεση ενός βήματος της προσομοίωσης
function step(s) {
    const { netKW, waterNet } = derive(s); // ανακτηση των τρεχουσων τιμών
    // δημιουργία της επόμενης κατάστασης του συστήματος
    const next = {
        ...s,
        minute: s.minute + 1,
        batteryKWh: restrictValue(s.batteryKWh + netKW / 60, 0, limits.batteryKWh), //
        tankL: restrictValue(s.tank + waterNet / 60, 0, limits.tankMaxL), //
        zones: { A: restrictValue(s.zones.A - 0.01, 100), B: restrictValue(s.zones.B - 0.01, 0, 100) }, //
    };
    const job = s.schedule;
    if (job && next.minute > job.at) {
        next.schedule = null;

        if (irrigationError(job.liters, 0, next.tankL)) {
            next.message = 'h ardeufsi tis zones apetuxe, den ftanei to nero'
        } else {
            next.tankL -= job.liters;
            next.zones[job.zone] = restrictValue(next.zones[job.zone] + job.liters * 0.2, 0, 100);
            next.message = 'i ardefsi tis zones oloklirothike'
        }
    }
    return next;
}


// custom react hook για τη διαχείριση του υποσυστήματος
export function useSubsystemB() {
    const [state, setState] = useState(initialState);

    useEffect(() => {
        const id = setInterval(() => setState(step), 1000);
        return () => clearInterval(id);
    }, []);



    const actions = {
        toggleStorm: () => setState((s) => ({...s, storm: !s.storm })),
        togglePause: () => setState((s) => ({...s, paused: !s.paused })),

        // προγραμματισμος αρδευσης
        schedule: (zone, liters, delayMin) =>
            setState((s) => ({
                ...s,
                schedule: { zone, liters, at: s.minute + delayMin },
                message: `Προγραμματίστηκε άρδευση στη ζώνη ${zone}.`,
            })),
        cancel: () => setState((s) => ({...s, schedule: null, message: 'Η άρδευση ακυρώθηκε.' })),
    };

    return { state, values: derive(state), actions };

}