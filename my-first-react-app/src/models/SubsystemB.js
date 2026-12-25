// how is stuff being calculated?

// random numbers
// TODO: add citations?
export const limits = {
    batteryMaxKWh: 69, // usable capacity
    tankMaxL: 1000,
    tankReserveL: 250, // νερό που δεν χρησιμοποιείται για την αρδευση
    maxIrrigationL: 200, // μεγιστη ποσότητα ανα πρόγραμμα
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
export const WaterNetLph = ({ inflow, recycled, consumption, leak }) => inflow + recycled + consumption + leak;

// Ενεργειακό ισοζύγιο (kW)
// if the value is positive, there is a surplus, if negative, deficit
export function energyBalance(data) {
    // στα baseline load δουλεύουν πάντα τα κρίσιμα φορτία και η θέρμανση
    let loadKW = data.heatingKW + data.criticalKW;

    // deferrals only count if they are not on pause
    if (!data.paused) {
        loadKW = loadKW + data.deferrableKW;
    }

    const netKW = data.pvKW - loadKW; // ισοζύγιο = παραγωγή - κατανάλωση
    return { loadKW: loadKW, netKW: netKW };

}

// autonomy in hours, nullable
export const autonomyHours = (usableKWh, netKW) => {
    if (netKW < 0) {
        return usableKWh / Math.abs(netKW);
    } else {
        return null;
    }
};

// keep a value within bounds
export const restrictValue = (v, min, max) => {
    if (v < min) {
        return min;
    }
    if (v > max) {
        return max;
    }
    return v;
};


// ελεγχος για την άρδευση, επιστρέφει μήνυμα σφάλματος ή null
export function irrigationError(liters, delayMin, tankL) {
    if (!Number.isFinite(liters) || liters <= 0) return 'Give a value above 0';
    if (liters > limits.maxIrrigationL) return 'Surpassed max quantity';
    if (!Number.isInteger(delayMin) || delayMin < 0) return 'Value should be positive integer above 0'
    if (tankL - liters < limits.tankReserveL) return 'not enough water'
    return null;
}