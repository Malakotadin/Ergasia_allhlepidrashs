// how is stuff being calculated?

// random numbers
// TODO: add citations?
export const limits = {
    batteryMaxKWh: 100, // usable capacity
    tankMaxL: 1000,
    tankReserveL: 250, // νερό που δεν χρησιμοποιείται για την αρδευση
    maxIrrigationL: 200, // μεγιστη ποσότητα ανα πρόγραμμα
};

// παράμετροι φωτοβολταϊκού συστήματος
export const pv = {
    eta: 0.2,
    area: 100, //m^2
};

// παράμετροι του συστήματος της θέρμανσης
export const heat = {
    U: 0.2,
    area: 500,
    Tin: 293, //εσωτερική θερμοκρασία (K)
};

// ισχύς των κρίσιμων φορτίων
export const criticalKW = 2;

// deferrable loads
export const deferrable = {
    lighting: { name: 'Τεχνητός φωτισμός', kW: 2 },
    recycling: { name: 'Ανακύκλωση του νερού', kW: 1 },
    rover: { name: 'Φορτιση του rover', kW: 1 },
};


// Φωτοβολταϊκή ισχύης, P = η * A * G * f (W)
// η, Αποδοση,
// Α: m^2, G: W/m^2
// f: διορθωση

export const pvPowerW = (eta, area, G, f) => eta * area * Math.max(G, 0) * f;


// θερμικές απωλειες
// Q = U * A * (Tin- Tout) (W)
export const heatingPowerW = (U, area, Tin, Tout) => Math.max(U * area * (Tin - Tout), 0);

//Υδατικό ισοζύγιο (L/h)
export const waterNetLph = ({ inflow, recycled, consumption, leak }) => inflow + recycled - consumption - leak;

// Ενεργειακό ισοζύγιο (kW)
// if the value is positive, there is a surplus, if negative, deficit
export function energyBalance(pvKW, heatingKW, loads) {

    // στα baseline load δουλεύουν πάντα τα κρίσιμα φορτία και η θέρμανση
    let loadKW = heatingKW + criticalKW;

    // deferrable loads only count if they are active
    if (loads.lighting) {
        loadKW += deferrable.lighting.kW;
    }

    if (loads.recycling) {
        loadKW += deferrable.recycling.kW;
    }

    if (loads.rover) {
        loadKW += deferrable.rover.kW;
    }

    const netKW = pvKW - loadKW; // ισοζύγιο = παραγωγή - κατανάλωση

    return { loadKW: loadKW, netKW: netKW };
}


// autonomy in hours, nullable
export const hoursLeft = (usable, netRate) => {
    if (netRate < 0) {
        return Math.max(usable, 0) / Math.abs(netRate);
    } else {
        return null;
    }
}

// keep a value within bounds
export const restrictValue = (v, min, max) => {
    if (v < min) return min;
    if (v > max) return max;
    return v;
};


// ελεγχος για την άρδευση, επιστρέφει μήνυμα σφάλματος ή null
export function irrigationError(liters, delayMin, tankL, netLph = 0) {
    if (!Number.isFinite(liters) || liters <= 0) return 'Give a value above 0';
    if (liters > limits.maxIrrigationL) return 'Surpassed max quantity';
    if (!Number.isInteger(delayMin) || delayMin < 0) return 'Value should be positive integer above 0';

    // έλεγχος της διαθέσιμης ποσότητας νερού μετά την καθυστέρηση
    if (tankL + (netLph * delayMin) / 60 - liters < limits.tankReserveL) return 'Δεν υπάρχει αρκετό νερό';

    return null;
}